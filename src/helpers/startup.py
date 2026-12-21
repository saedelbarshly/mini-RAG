"""Builders for the shared clients the app creates on startup."""

from sqlalchemy.engine import URL
from sqlalchemy.ext.asyncio import AsyncEngine, async_sessionmaker, create_async_engine

from helpers.config import Setting
from stores.llm.LLMFactory import LLMFactory
from stores.llm.templates.template_parser import TemplateParser
from stores.vector.VectorDBFactory import VectorDBFactory


def create_db(settings: Setting) -> tuple[AsyncEngine, async_sessionmaker]:
    postgres_url = URL.create(
        "postgresql+psycopg",
        username=settings.POSTGRES_USERNAME,
        password=settings.POSTGRES_PASSWORD,
        host=settings.POSTGRES_HOST,
        port=int(settings.POSTGRES_PORT),
        database=settings.POSTGRES_MAIN_DATABASE,
    )
    engine = create_async_engine(postgres_url)
    session_maker = async_sessionmaker(engine, expire_on_commit=False)
    return engine, session_maker


def create_llm_clients(settings: Setting):
    factory = LLMFactory(settings)

    generation_client = factory.create(provider=settings.GENERATION_BACKEND)
    generation_client.set_generation_model(model_id=settings.GENERATION_MODEL_ID)

    embedding_client = factory.create(provider=settings.EMBEDDING_BACKEND)
    embedding_client.set_embedding_model(
        model_id=settings.EMBEDDING_MODEL_ID,
        embedding_size=settings.EMBEDDING_MODEL_SIZE,
    )

    return generation_client, embedding_client


async def create_vector_db(settings: Setting, db_client: async_sessionmaker):
    factory = VectorDBFactory(config=settings, db_client=db_client)
    vector_db_client = factory.create(provider=settings.VECTOR_DB_BACKEND)
    await vector_db_client.connect()
    return vector_db_client


def create_template_parser(settings: Setting) -> TemplateParser:
    return TemplateParser(
        language=settings.PRIMARY_LANG,
        default_language=settings.DEFAULT_LANG,
    )
