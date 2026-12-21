from .VectorDBEnums import VectorDBEnums
from .providers import QdrantDBProvider, PGVectorProvider
from controllers.BaseController import BaseController
from sqlalchemy.ext.asyncio import async_sessionmaker

class VectorDBFactory:
    def __init__(self, config, db_client: async_sessionmaker=None):
        self.config = config
        self.base_controller = BaseController()
        self.db_client = db_client
        
    def create(self, provider: str):
        if provider == VectorDBEnums.QDRANT.value:
            if not self.config.VECTOR_DB_NAME:
                raise ValueError("VECTOR_DB_NAME must be set")

            qdrant_db__client = self.base_controller.get_database_path(db_name=self.config.VECTOR_DB_NAME)

            return QdrantDBProvider(
                db_client=qdrant_db__client,
                db_url=self.config.VECTOR_DB_URL,
                distance_method=self.config.VECTOR_DB_DISTANCE_METHOD,
                default_vector_size=self.config.EMBEDDING_MODEL_SIZE,
                index_threshold=self.config.VECTOR_DB_PGVECTOR_INDEX_THRESHOLD
            )
        
        if provider == VectorDBEnums.PGVECTOR.value:
           return PGVectorProvider(
               db_client=self.db_client,
               distance_method=self.config.VECTOR_DB_DISTANCE_METHOD,
               default_vector_size=self.config.EMBEDDING_MODEL_SIZE,
               index_threshold=self.config.VECTOR_DB_PGVECTOR_INDEX_THRESHOLD
           )

        raise ValueError(f"Unsupported VECTOR_DB_BACKEND: {provider!r}")
    