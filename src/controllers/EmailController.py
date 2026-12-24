import logging
import smtplib
import ssl
from email.message import EmailMessage

from models import CodePurpose

from .BaseController import BaseController

logger = logging.getLogger("uvicorn.error")

SMTP_TIMEOUT_SECONDS = 10

_SUBJECTS = {
    CodePurpose.VERIFY_EMAIL: "Verify your email",
    CodePurpose.PASSWORD_RESET: "Reset your password",
}

_BODY = """Hello {name},

{action}: {code}

It works for {minutes} minutes. If you did not ask for it, you can ignore this email.

{app_name}
"""

_ACTIONS = {
    CodePurpose.VERIFY_EMAIL: "Your code to verify your email is",
    CodePurpose.PASSWORD_RESET: "Your code to reset your password is",
}


class EmailController(BaseController):

    def send_code(self, to_email: str, name: str, code: str, purpose: CodePurpose) -> None:
        """Send a code by email. Blocking, so call it from a thread.

        A failure is logged and not raised: the user can ask for another code.
        """
        settings = self.app_settings

        message = EmailMessage()
        message["Subject"] = _SUBJECTS[purpose]
        message["From"] = settings.MAIL_FROM
        message["To"] = to_email
        message.set_content(
            _BODY.format(
                name=name,
                action=_ACTIONS[purpose],
                code=code,
                minutes=settings.OTP_EXPIRE_MINUTES,
                app_name=settings.APP_NAME,
            )
        )

        try:
            with smtplib.SMTP(
                settings.SMTP_HOST, settings.SMTP_PORT, timeout=SMTP_TIMEOUT_SECONDS
            ) as server:
                if settings.SMTP_STARTTLS:
                    server.starttls(context=ssl.create_default_context())
                if settings.SMTP_USERNAME:
                    server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
                server.send_message(message)
        except (OSError, smtplib.SMTPException) as exc:
            # Never log the message itself: it contains the code.
            logger.error("Could not send the %s email: %s", purpose.value, type(exc).__name__)
