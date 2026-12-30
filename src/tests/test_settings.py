import pytest
from pydantic import ValidationError

from helpers.config import Setting


def test_defaults():
    defaults = {key: field.default for key, field in Setting.model_fields.items()}
    assert defaults["OTP_EXPIRE_MINUTES"] == 5
    assert defaults["OTP_LENGTH"] == 6
    assert defaults["OTP_MAX_ATTEMPTS"] == 5
    assert defaults["OTP_RESEND_SECONDS"] == 60
    assert defaults["COOKIE_SECURE"] is True


def test_environment_changes_the_expiry(monkeypatch):
    monkeypatch.setenv("OTP_EXPIRE_MINUTES", "10")
    assert Setting().OTP_EXPIRE_MINUTES == 10


def test_cookie_can_be_sent_over_http(monkeypatch):
    monkeypatch.setenv("COOKIE_SECURE", "false")
    assert Setting().COOKIE_SECURE is False


@pytest.mark.parametrize("key, value", [
    ("OTP_EXPIRE_MINUTES", "0"),
    ("OTP_EXPIRE_MINUTES", "-1"),
    ("OTP_MAX_ATTEMPTS", "0"),
    ("OTP_RESEND_SECONDS", "0"),
    ("OTP_LENGTH", "3"),
    ("OTP_LENGTH", "11"),
])
def test_bad_values_are_refused(monkeypatch, key, value):
    monkeypatch.setenv(key, value)
    with pytest.raises(ValidationError):
        Setting()
