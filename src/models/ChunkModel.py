from .BaseDataModel import BaseDataModel
from .db_schemes import DataChunk
from .enums.DataBaseEnum import DataBaseEnum
from sqlalchemy.future import select
from sqlalchemy import delete, func

class ChunkModel(BaseDataModel):
    def __init__(self, db_client: object):
        super().__init__(db_client=db_client)
        self.collection = db_client


    @classmethod
    async def create_instance(cls, db_client):
        instance = cls(db_client)
        return instance


    @staticmethod
    def _belongs_to(project_id: int, asset_id: int | None) -> list:
        conditions = [DataChunk.chunk_project_id == project_id]
        if asset_id is not None:
            conditions.append(DataChunk.chunk_asset_id == asset_id)
        return conditions


    async def create_chunk(self, chunk: DataChunk) -> DataChunk:
        async with self.db_client() as session:
            async with session.begin():
                session.add(chunk)

            await session.refresh(chunk)

        return chunk


    async def get_chunk(self, chunk_id: int) -> DataChunk:
        async with self.db_client() as session:
            query = select(DataChunk).where(DataChunk.id == chunk_id)
            result = await session.execute(query)
            return result.scalar_one_or_none()


    async def insert_chunks(self, chunks: list, batch_size: int = 100):
        async with self.db_client() as session:
            async with session.begin():
                for i in range(0, len(chunks), batch_size):
                    batch = chunks[i:i + batch_size]
                    session.add_all(batch)
                    await session.flush()

        return len(chunks)


    async def delete_chunks_by_project_id(self, project_id: int):
        async with self.db_client() as session:
            async with session.begin():
                query = delete(DataChunk).where(DataChunk.chunk_project_id == project_id)
                result = await session.execute(query)

        return result.rowcount

    async def get_project_chunk(self, project_id: int, page_no: int=1, page_size: int=50, asset_id: int | None=None) -> list[DataChunk]:
        """One page of the project's chunks, or of one file's if asset_id is given."""
        async with self.db_client() as session:
            query = select(DataChunk).where(
                *self._belongs_to(project_id, asset_id)
            ).order_by(DataChunk.id).offset(
                (page_no-1) * page_size
            ).limit(page_size)

            result = await session.execute(query)
            return result.scalars().all()


    async def get_total_chunk_count(self, project_id: int, asset_id: int | None=None):
        async with self.db_client() as session:
            count_sql = select(func.count(DataChunk.id)).where(*self._belongs_to(project_id, asset_id))
            records_count = await session.execute(count_sql)

            return records_count.scalar()
        
