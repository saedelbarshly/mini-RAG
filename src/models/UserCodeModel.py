from datetime import UTC, datetime, timedelta
from typing import Optional

from sqlalchemy import delete, update
from sqlalchemy.dialects.postgresql import insert

from .BaseDataModel import BaseDataModel
from .db_schemes import UserCode


class UserCodeModel(BaseDataModel):

    @classmethod
    async def create_instance(cls, db_client: object):
        """Create a user code model instance.

        Args:
            db_client (object): The asynchronous database session factory.

        Returns:
            UserCodeModel: The initialized user code model.
        """
        return cls(db_client)

    async def save_code(
        self,
        user_id: int,
        purpose: str,
        code_hash: str,
        expires_at: datetime,
        resend_seconds: int,
    ) -> bool:
        """Store a new code in place of the old one.

        Args:
            user_id (int): The ID of the user the code is for.
            purpose (str): What the code can be used for.
            code_hash (str): The hash of the code.
            expires_at (datetime): When the code stops working.
            resend_seconds (int): How old the last code must be.

        Returns:
            bool: False if the last code is too recent. Nothing changes then.
        """
        now = datetime.now(UTC)
        query = insert(UserCode).values(
            user_id=user_id,
            purpose=purpose,
            code_hash=code_hash,
            attempts=0,
            expires_at=expires_at,
            sent_at=now,
        )
        query = query.on_conflict_do_update(
            index_elements=[UserCode.user_id, UserCode.purpose],
            set_={
                "code_hash": query.excluded.code_hash,
                "attempts": query.excluded.attempts,
                "expires_at": query.excluded.expires_at,
                "sent_at": query.excluded.sent_at,
            },
            where=UserCode.sent_at <= now - timedelta(seconds=resend_seconds),
        ).returning(UserCode.id)

        async with self.db_client() as session:
            async with session.begin():
                result = await session.execute(query)
                return result.scalar_one_or_none() is not None

    async def take_attempt(self, user_id: int, purpose: str, max_attempts: int) -> Optional[str]:
        """Count one try and return the hash to compare with.

        Both happen in one statement, so requests sent at the same moment
        cannot get more tries than allowed.

        Args:
            user_id (int): The ID of the user.
            purpose (str): What the code is being used for.
            max_attempts (int): How many tries a code allows.

        Returns:
            Optional[str]: The hash, or None if there is no code, it expired,
            or it has no tries left.
        """
        query = (
            update(UserCode)
            .where(
                UserCode.user_id == user_id,
                UserCode.purpose == purpose,
                UserCode.expires_at > datetime.now(UTC),
                UserCode.attempts < max_attempts,
            )
            .values(attempts=UserCode.attempts + 1)
            .returning(UserCode.code_hash)
        )
        async with self.db_client() as session:
            async with session.begin():
                result = await session.execute(query)
                return result.scalar_one_or_none()

    async def delete_code(self, user_id: int, purpose: str, code_hash: str) -> bool:
        """Delete a code that was used.

        Args:
            user_id (int): The ID of the user.
            purpose (str): What the code was used for.
            code_hash (str): The hash of the used code, so a newer one is kept.

        Returns:
            bool: True only for the request that deleted it.
        """
        query = (
            delete(UserCode)
            .where(
                UserCode.user_id == user_id,
                UserCode.purpose == purpose,
                UserCode.code_hash == code_hash,
            )
            .returning(UserCode.id)
        )
        async with self.db_client() as session:
            async with session.begin():
                result = await session.execute(query)
                return result.scalar_one_or_none() is not None
