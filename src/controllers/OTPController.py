import hashlib
import hmac
import secrets
import string
from datetime import UTC, datetime, timedelta

from starlette.concurrency import run_in_threadpool

from models import CodePurpose
from models.db_schemes import User
from models.UserCodeModel import UserCodeModel

from .BaseController import BaseController
from .EmailController import EmailController


class OTPController(BaseController):

    def __init__(self, user_code_model: UserCodeModel):
        super().__init__()
        self.user_code_model = user_code_model

    def generate_code(self) -> str:
        # secrets, not generate_random_string: that one uses random, which can be predicted.
        return "".join(secrets.choice(string.digits) for _ in range(self.app_settings.OTP_LENGTH))

    def hash_code(self, user_id: int, purpose: CodePurpose, code: str) -> str:
        # Keyed with SECRET_KEY: a plain hash of a few digits is found by trying them all.
        return hmac.new(
            self.app_settings.SECRET_KEY.encode(),
            f"{user_id}:{purpose.value}:{code}".encode(),
            hashlib.sha256,
        ).hexdigest()

    async def issue(self, user_id: int, purpose: CodePurpose) -> str | None:
        """Create and store a code. Returns None if the last one is too recent."""
        code = self.generate_code()
        is_saved = await self.user_code_model.save_code(
            user_id=user_id,
            purpose=purpose.value,
            code_hash=self.hash_code(user_id, purpose, code),
            expires_at=datetime.now(UTC) + timedelta(minutes=self.app_settings.OTP_EXPIRE_MINUTES),
            resend_seconds=self.app_settings.OTP_RESEND_SECONDS,
        )
        return code if is_saved else None

    async def check(self, user_id: int, purpose: CodePurpose, code: str) -> bool:
        """Check a code. A correct code is deleted, so it works once."""
        stored_hash = await self.user_code_model.take_attempt(
            user_id=user_id,
            purpose=purpose.value,
            max_attempts=self.app_settings.OTP_MAX_ATTEMPTS,
        )
        if stored_hash is None:
            return False
        if not hmac.compare_digest(stored_hash, self.hash_code(user_id, purpose, code)):
            return False
        return await self.user_code_model.delete_code(
            user_id=user_id,
            purpose=purpose.value,
            code_hash=stored_hash,
        )

    async def send_code(self, user: User, purpose: CodePurpose) -> None:
        """Create a code and email it. Does nothing if the last one is too recent.

        Run it as a background task, so the reply takes the same time whether
        or not a code is sent.
        """
        code = await self.issue(user_id=user.id, purpose=purpose)
        if code is None:
            return
        await run_in_threadpool(
            EmailController().send_code,
            to_email=user.email,
            name=user.name,
            code=code,
            purpose=purpose,
        )
