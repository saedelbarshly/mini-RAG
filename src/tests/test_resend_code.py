from .conftest import EMAIL

SENT = {"message": "If this account needs verification, a code has been sent."}


def test_new_code_replaces_the_old_one(api, mailbox):
    api.register()
    api.pass_resend_wait()
    response = api.post("resend-code", email=EMAIL)
    assert (response.status_code, response.json()) == (200, SENT)
    assert len(mailbox.messages) == 2
    old, new = mailbox.code(0), mailbox.code(1)
    if old != new:
        assert api.post("verify-email", email=EMAIL, code=old).status_code == 400
    assert api.post("verify-email", email=EMAIL, code=new).status_code == 200


def test_too_soon_sends_nothing(api, mailbox):
    api.register()
    response = api.post("resend-code", email=EMAIL)
    assert (response.status_code, response.json()) == (200, SENT)
    assert len(mailbox.messages) == 1


def test_unknown_and_verified_users_get_the_same_reply(api, mailbox):
    api.verified_user()
    for email in (EMAIL, "nobody@example.com"):
        response = api.post("resend-code", email=email)
        assert (response.status_code, response.json()) == (200, SENT)
    assert len(mailbox.messages) == 1
