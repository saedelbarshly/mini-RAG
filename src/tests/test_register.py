from .conftest import EMAIL


def test_register_sends_a_code_and_no_token(api, mailbox):
    response = api.register(email="Sara@Example.com")
    assert response.status_code == 201
    body = response.json()
    assert "access_token" not in body
    assert body["user"]["email"] == EMAIL
    assert body["user"]["is_verified"] is False
    assert len(mailbox.messages) == 1
    assert mailbox.code() not in response.text


def test_same_email_is_refused(api, mailbox):
    api.register()
    assert api.register().status_code == 409
    assert len(mailbox.messages) == 1


def test_account_is_created_when_mail_is_down(api, mailbox, db):
    mailbox.is_down = True
    assert api.register().status_code == 201
    assert len(db("SELECT id FROM users")) == 1
