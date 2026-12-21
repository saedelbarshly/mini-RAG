from contextlib import asynccontextmanager

from fastapi import FastAPI

from helpers.config import get_settings
from helpers.startup import (
    create_db,
    create_llm_clients,
    create_template_parser,
    create_vector_db,
)
from routes import base, data, nlp, user
from utils.metrics import setup_metrics


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    state = app.state

    state.db_engine, state.db_client = create_db(settings)
    state.generation_client, state.embedding_client = create_llm_clients(settings)
    state.vector_db_client = await create_vector_db(settings, state.db_client)
    state.template_parser = create_template_parser(settings)

    try:
        yield
    finally:
        await state.vector_db_client.disconnect()
        await state.db_engine.dispose()


app = FastAPI(lifespan=lifespan)
setup_metrics(app=app)

for router in (base.base_router, data.data_router, nlp.nlp_router, user.user_router):
    app.include_router(router)
