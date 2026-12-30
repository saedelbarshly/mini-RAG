from .BaseDataModel import BaseDataModel
from .db_schemes import Asset
from .enums.DataBaseEnum import DataBaseEnum
from sqlalchemy.future import select

MAX_ID = 2_147_483_647  # the largest value of a Postgres integer


class AssetModel(BaseDataModel):

    def __init__(self, db_client: object):
        super().__init__(db_client)
        self.collection = db_client


    @classmethod
    async def creat_instance(cls, db_client: object):
        instance = cls(db_client)
        return instance



    async def create_asset(self, asset: Asset) -> Asset:

        async with self.db_client() as session:
            async with session.begin():
                session.add(asset)

            await session.refresh(asset)

        return asset


    async def get_all_project_assets(self, asset_project_id: int, asset_type: str) -> list[Asset]:

        async with self.db_client() as session:
            query = select(Asset).where(
                Asset.asset_project_id == asset_project_id,
                Asset.asset_type == asset_type
            ).order_by(Asset.id)
            result = await session.execute(query)
            return result.scalars().all()

    async def get_asset_record(self, asset_project_id: int, asset_name: str) -> Asset:

        async with self.db_client() as session:
            query = select(Asset).where(
                Asset.asset_project_id == asset_project_id,
                Asset.asset_name == asset_name
            )
            result = await session.execute(query)
            return result.scalar_one_or_none()


    async def get_project_file(self, asset_project_id: int, file_id: str) -> Asset | None:
        """
        Find a file by the id that upload returns, or by its stored name.

        A stored name always has an underscore, so it is never only digits.
        """
        if not (file_id.isascii() and file_id.isdigit()):
            return await self.get_asset_record(
                asset_project_id=asset_project_id,
                asset_name=file_id
            )

        # Postgres refuses a larger number, and Python a very long one.
        if len(file_id) > len(str(MAX_ID)) or int(file_id) > MAX_ID:
            return None

        async with self.db_client() as session:
            query = select(Asset).where(
                Asset.asset_project_id == asset_project_id,
                Asset.id == int(file_id)
            )
            result = await session.execute(query)
            return result.scalar_one_or_none()


    async def update_config(self, asset_ids: list[int], **values) -> None:
        """Set these values in asset_config, and keep the others."""
        async with self.db_client() as session:
            async with session.begin():
                query = select(Asset).where(Asset.id.in_(asset_ids)).with_for_update()
                for asset in (await session.execute(query)).scalars():
                    # A new dict, because SQLAlchemy does not notice a change inside the old one.
                    asset.asset_config = {**(asset.asset_config or {}), **values}
