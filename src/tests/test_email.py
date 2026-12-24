import logging

import pytest

from controllers import EmailController
from models import CodePurpose


@pytest.mark.parametrize("purpose, subject", [
    (CodePurpose.VERIFY_EMAIL, "Verify your email"),
    (CodePurpose.PASSWORD_RESET, "Reset your password"),
])
def test_message(mailbox, monkeypatch, purpose, subject):
    monkeypatch.setenv("OTP_EXPIRE_MINUTES", "7")
    EmailController().send_code("sara@example.com", "Sara", "012345", purpose)
    message = mailbox.messages[0]
    assert message["To"] == "sara@example.com"
    assert message["Subject"] == subject
    assert "012345" in message.get_content()
    assert "7 minutes" in message.get_content()


def test_mail_server_down_is_logged_without_the_code(mailbox, caplog):
    mailbox.is_down = True
    with caplog.at_level(logging.DEBUG, logger="uvicorn.error"):
        EmailController().send_code(
            "sara@example.com", "Sara", "012345", CodePurpose.VERIFY_EMAIL
        )
    assert "ConnectionRefusedError" in caplog.text
    assert "012345" not in caplog.text
