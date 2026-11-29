from contextlib import asynccontextmanager

from fastapi import FastAPI
from routes import base, data, nlp, user
from helpers.config import get_settings
from stores.llm.LLMFactory import LLMFactory
from stores.vector.VectorDBFactory import VectorDBFactory
from stores.llm.templates.template_parser import TemplateParser
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker
from sqlalchemy.engine import URL
from utils.metrics import setup_metrics


@asynccontextmanager
async def lifespan(app: FastAPI):
    # --- startup ---
    settings = get_settings()
    
    postgres_url = URL.create(
        "postgresql+psycopg",
        username=settings.POSTGRES_USERNAME,
        password=settings.POSTGRES_PASSWORD,
        host=settings.POSTGRES_HOST,
        port=int(settings.POSTGRES_PORT),
        database=settings.POSTGRES_MAIN_DATABASE,
    )
    app.db_engine = create_async_engine(postgres_url)


    app.db_client = async_sessionmaker(
        app.db_engine,
        expire_on_commit=False
    )

    llm_provider_factory = LLMFactory(settings)
    app.generation_client = llm_provider_factory.create(provider=settings.GENERATION_BACKEND)
    app.generation_client.set_generation_model(model_id=settings.GENERATION_MODLE_ID)
    
    app.embedding_client = llm_provider_factory.create(provider=settings.EMBEDDING_BACKEND)
    app.embedding_client.set_embedding_model(model_id=settings.EMBEDDING_MODEL_ID, embedding_size=settings.EMBEDDING_MODEL_SIZE)
    
    
    vector_db_provider_factory = VectorDBFactory(config=settings, db_client=app.db_client)
    app.vector_db_client = vector_db_provider_factory.create(provider=settings.VECTOR_DB_BACKEND)
    if app.vector_db_client is None:
        raise ValueError(f"Unsupported VECTOR_DB_BACKEND: {settings.VECTOR_DB_BACKEND!r}")
    await app.vector_db_client.connect()
    
    app.template_parser = TemplateParser(
        language=settings.PRIMARY_LANG,
        default_language=settings.DEFAULT_LANG
    )

    try:
        yield
    finally:
        # --- shutdown ---
        await app.vector_db_client.disconnect()
        await app.db_engine.dispose()


app = FastAPI(lifespan=lifespan)

setup_metrics(app=app)


app.include_router(base.base_router)
app.include_router(data.data_router)
app.include_router(nlp.nlp_router)
app.include_router(user.user_router)


