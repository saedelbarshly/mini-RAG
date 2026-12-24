from .conftest import EMAIL

SENT = {"message": "If an account exists for this email, a code has been sent."}


def test_existing_user_gets_a_code(api, mailbox):
    api.verified_user()
    response = api.post("forgot-password", email="SARA@example.com")
    assert (response.status_code, response.json()) == (200, SENT)
    assert mailbox.messages[-1]["Subject"] == "Reset your password"
    assert mailbox.messages[-1]["To"] == EMAIL


def test_unknown_email_and_too_soon_send_nothing(api, mailbox):
    api.verified_user()
    api.post("forgot-password", email=EMAIL)
    count = len(mailbox.messages)
    for email in (EMAIL, "nobody@example.com"):
        response = api.post("forgot-password", email=email)
        assert (response.status_code, response.json()) == (200, SENT)
    assert len(mailbox.messages) == count
