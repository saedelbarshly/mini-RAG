from .BaseDataModel import BaseDataModel
from .db_schemes import Project, User
from .enums.DataBaseEnum import DataBaseEnum
from sqlalchemy.future import select
from sqlalchemy import func
from sqlalchemy.dialects.postgresql import insert



class ProjectModel(BaseDataModel):
    def __init__(self, db_client: object):
        super().__init__(db_client=db_client)
        self.collection = db_client

    @classmethod
    async def create_instance(cls, db_client: object):
        instance = cls(db_client)
        return instance



    async def create_project(self, project: Project) -> Project:

        async with self.db_client() as session:
            async with session.begin():
                session.add(project)

            await session.refresh(project)

        return project



    async def get_project(self, project_id: int, owner_id: int) -> Project | None:
        """
        Retrieve a user's project from the database by its id.

        Args:
            project_id (int): The ID of the project to retrieve.
            owner_id (int): The ID of the user who must own it.

        Returns:
            Project: The retrieved project object, or None if it does not exist
            or belongs to someone else.
        """
        async with self.db_client() as session:
            query = select(Project).where(
                Project.id == project_id,
                Project.owner_id == owner_id
            )
            result = await session.execute(query)
            return result.scalar_one_or_none()


    async def get_project_or_create_one(self, project_id: int, owner_id: int) -> Project | None:
        """
        Retrieve a user's project, creating it if the id is free.

        Args:
            project_id (int): The ID of the project.
            owner_id (int): The ID of the user who owns it, or will own it.

        Returns:
            Project: The project, or None if it belongs to someone else.
        """
        # Does nothing if the id is taken, also when two requests arrive together.
        query = insert(Project).values(
            id=project_id,
            owner_id=owner_id
        ).on_conflict_do_nothing(index_elements=[Project.id])

        async with self.db_client() as session:
            async with session.begin():
                await session.execute(query)

        return await self.get_project(project_id=project_id, owner_id=owner_id)


    async def get_or_create_own_project(self, owner_id: int) -> Project:
        """
        Retrieve the user's oldest project, creating one the first time.

        The website uses it, so it never has to choose a project id.

        Args:
            owner_id (int): The ID of the user who owns it, or will own it.

        Returns:
            Project: The project.
        """
        oldest = select(Project).where(
            Project.owner_id == owner_id
        ).order_by(Project.created_at, Project.id).limit(1)

        create = insert(Project).values(
            owner_id=owner_id
        ).on_conflict_do_nothing(index_elements=[Project.id]).returning(Project)

        async with self.db_client() as session:
            async with session.begin():
                project = (await session.execute(oldest)).scalar_one_or_none()

                if project is None:
                    # Wait for another request of this user that may be creating it right now.
                    await session.execute(select(User.id).where(User.id == owner_id).with_for_update())
                    project = (await session.execute(oldest)).scalar_one_or_none()

                # Upload can create a project with any id, so the next one may be taken. Try the one after.
                while project is None:
                    project = (await session.execute(create)).scalar_one_or_none()

        return project



    async def get_all_projects(self, page: int=1, page_size: int=10) -> tuple[list[Project], int]:

        async with self.db_client() as session:
            total_documents = (await session.execute(
                select(func.count(Project.id))
            )).scalar_one()

            total_pages = total_documents // page_size
            if total_documents % page_size > 0:
                total_pages += 1

            query = select(Project).order_by(Project.id).offset((page - 1) * page_size).limit(page_size)

            projects = (await session.execute(query)).scalars().all()
            return projects, total_pages
