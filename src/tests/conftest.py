"""Shared test setup.

Uses a real Postgres, in a separate database called minirag_test. The host, user
and password come from src/.env, or from environment variables if they are set.
Every test empties the tables, so two runs at the same time need different
databases: set TEST_DATABASE for each one.
The LLM and vector database are replaced by small fakes, and no email leaves the process.
"""
import os
import re
import smtplib
from contextlib import asynccontextmanager
from types import SimpleNamespace

TEST_DATABASE = os.environ.get("TEST_DATABASE", "minirag_test")

# Set before the app is imported, so a developer's own .env cannot change the results.
os.environ.update({
    "APP_NAME": "mini-RAG",
    "APP_VERSION": "test",
    "APP_ENV": "test",
    "FILE_ALLOWED_TYPES": '["text/plain", "application/pdf"]',
    "FILE_MAX_SIZE": "50",
    "FILE_DEFAULT_CHUNK_SIZE": "512000",
    "MONGODB_URL": "",
    "MONGODB_DATABASE": "",
    "GENERATION_BACKEND": "COHERE",
    "EMBEDDING_BACKEND": "COHERE",
    "EMBEDDING_MODEL_SIZE": "512",
    "VECTOR_DB_BACKEND": "QDRANT",
    "VECTOR_DB_NAME": "test",
    "VECTOR_DB_PGVECTOR_INDEX_THRESHOLD": "100",
    "POSTGRES_MAIN_DATABASE": TEST_DATABASE,
    "SECRET_KEY": "0" * 64,
    "ALGORITHM": "HS256",
    "ACCESS_TOKEN_EXPIRE_MINUTES": "60",
    # The test client uses http, so it never sends the session cookie by itself.
    "COOKIE_SECURE": "true",
    "OTP_EXPIRE_MINUTES": "5",
    "OTP_LENGTH": "6",
    "OTP_MAX_ATTEMPTS": "5",
    "OTP_RESEND_SECONDS": "60",
    "SMTP_USERNAME": "",
    "SMTP_STARTTLS": "false",
    "MAIL_FROM": "no-reply@minirag.local",
})

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.engine import URL

from controllers import ProjectController
from helpers.config import get_settings
from helpers.startup import create_db, create_template_parser
from models.db_schemes import Asset, DataChunk, Project, RetrievedDocument, User, UserCode
from routes.data import data_router
from routes.nlp import nlp_router
from routes.user import user_router

EMAIL = "sara@example.com"
PASSWORD_1 = "first-pass-123"
PASSWORD_2 = "second-pass-456"


def database_url(database: str) -> URL:
    settings = get_settings()
    return URL.create(
        "postgresql+psycopg",
        username=settings.POSTGRES_USERNAME,
        password=settings.POSTGRES_PASSWORD,
        host=settings.POSTGRES_HOST,
        port=settings.POSTGRES_PORT,
        database=database,
    )


@pytest.fixture(scope="session")
def engine():
    admin = create_engine(database_url("postgres"), isolation_level="AUTOCOMMIT")
    with admin.connect() as connection:
        exists = connection.scalar(
            text("SELECT 1 FROM pg_database WHERE datname = :name"),
            {"name": TEST_DATABASE},
        )
        if not exists:
            connection.execute(text(f'CREATE DATABASE "{TEST_DATABASE}"'))
    admin.dispose()

    engine = create_engine(database_url(TEST_DATABASE))
    tables = [model.__table__ for model in (User, UserCode, Project, Asset, DataChunk)]
    User.metadata.drop_all(engine, tables=tables)
    User.metadata.create_all(engine, tables=tables)
    yield engine
    engine.dispose()


@pytest.fixture
def db(engine):
    """Run SQL directly: db("SELECT ...") returns the rows."""
    def run(query: str, **values):
        with engine.begin() as connection:
            result = connection.execute(text(query), values)
            return result.mappings().all() if result.returns_rows else None

    run("TRUNCATE users, user_codes, projects, assets, chunks RESTART IDENTITY CASCADE")
    return run


class Mailbox:
    def __init__(self):
        self.messages = []
        self.is_down = False

    def code(self, index: int = -1) -> str:
        return re.search(r": (\d+)$", self.messages[index].get_content(), re.M).group(1)


@pytest.fixture
def mailbox(monkeypatch):
    """Collects emails instead of sending them."""
    mailbox = Mailbox()

    class FakeSMTP:
        def __init__(self, host, port, timeout):
            if mailbox.is_down:
                raise ConnectionRefusedError("mail server is down")

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def send_message(self, message):
            mailbox.messages.append(message)

    monkeypatch.setattr(smtplib, "SMTP", FakeSMTP)
    return mailbox


class FakeVectorDB:
    """Keeps texts in memory. A search returns everything in the collection."""

    default_vector_size = 2

    def __init__(self):
        self.collections = {}

    async def create_collection(self, collection_name, embedding_size, do_reset=False):
        self.collections.setdefault(collection_name, [])

    async def delete_collection(self, collection_name):
        self.collections.pop(collection_name, None)

    async def get_collection_info(self, collection_name):
        return {"count": len(self.collections[collection_name])}

    async def insert_many(self, collection_name, texts, vectors, metadata, record_ids):
        self.collections[collection_name] += texts

    async def search_by_vector(self, collection_name, vector, limit):
        texts = self.collections.get(collection_name, [])
        return [RetrievedDocument(text=text, score=1.0) for text in texts[:limit]]


FAKE_EMBEDDING = SimpleNamespace(
    embedding_size=2,
    embed_text=lambda text, document_type: [[0.0, 1.0] for _ in text],
)
FAKE_GENERATION = SimpleNamespace(
    enums=SimpleNamespace(SYSTEM=SimpleNamespace(value="system")),
    process_text=lambda text: text,
    construct_prompt=lambda prompt, role: {"role": role, "content": prompt},
    generate_text=lambda prompt, chat_history: "an answer",
)


@pytest.fixture
def files_dir(monkeypatch, tmp_path):
    """Uploads go to a temporary folder, not to src/assets."""
    original = ProjectController.__init__

    def init(self):
        original(self)
        self.files_dir = str(tmp_path)

    monkeypatch.setattr(ProjectController, "__init__", init)
    return tmp_path


@pytest.fixture
def client(db, mailbox, files_dir):
    @asynccontextmanager
    async def lifespan(app: FastAPI):
        app.state.db_engine, app.state.db_client = create_db(get_settings())
        app.state.vector_db_client = FakeVectorDB()
        app.state.embedding_client = FAKE_EMBEDDING
        app.state.generation_client = FAKE_GENERATION
        app.state.template_parser = create_template_parser(get_settings())
        yield
        await app.state.db_engine.dispose()

    app = FastAPI(lifespan=lifespan)
    for router in (user_router, data_router, nlp_router):
        app.include_router(router)
    with TestClient(app) as client:
        yield client


class Api:
    """The calls most tests need."""

    def __init__(self, client, db, mailbox):
        self.client, self.db, self.mailbox = client, db, mailbox

    def post(self, path, **body):
        return self.client.post(f"/api/v1/user/{path}", json=body)

    def register(self, email=EMAIL):
        return self.post("register", name="Sara", email=email, password=PASSWORD_1)

    def login(self, password=PASSWORD_1, email=EMAIL):
        form = {"username": email, "password": password}
        return self.client.post("/api/v1/user/login", data=form)

    def profile(self, token):
        return self.client.get("/api/v1/user/profile", headers=bearer(token))

    def logout(self, token):
        return self.client.post("/api/v1/user/logout", headers=bearer(token))

    def verified_user(self, email=EMAIL) -> str:
        """Register, verify, and return a token."""
        assert self.register(email).status_code == 201
        response = self.post("verify-email", email=email, code=self.mailbox.code())
        assert response.status_code == 200, response.text
        return response.json()["access_token"]

    def expire_codes(self):
        self.db("UPDATE user_codes SET expires_at = now() - interval '1 second'")

    def pass_resend_wait(self):
        self.db("UPDATE user_codes SET sent_at = sent_at - interval '61 seconds'")


def bearer(token):
    return {"Authorization": f"Bearer {token}"}


def wrong(code: str) -> str:
    """A code of the same length that is not this one."""
    return code[:-1] + str((int(code[-1]) + 1) % 10)


@pytest.fixture
def api(client, db, mailbox):
    return Api(client, db, mailbox)
