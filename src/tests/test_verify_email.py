from .conftest import EMAIL, wrong

INVALID = {"detail": "Invalid or expired code."}


def test_correct_code_signs_the_user_in(api, mailbox):
    api.register()
    response = api.post("verify-email", email="SARA@example.com", code=mailbox.code())
    assert response.status_code == 200
    assert response.json()["user"]["is_verified"] is True
    profile = api.profile(response.json()["access_token"])
    assert profile.status_code == 200
    assert profile.json()["is_verified"] is True


def test_every_failure_looks_the_same(api, mailbox):
    api.register()
    code = mailbox.code()
    responses = [
        api.post("verify-email", email=EMAIL, code=wrong(code)),
        api.post("verify-email", email="nobody@example.com", code=code),
    ]
    assert api.post("verify-email", email=EMAIL, code=code).status_code == 200
    responses.append(api.post("verify-email", email=EMAIL, code=code))
    assert [(r.status_code, r.json()) for r in responses] == [(400, INVALID)] * 3


def test_expired_code(api, mailbox):
    api.register()
    api.expire_codes()
    response = api.post("verify-email", email=EMAIL, code=mailbox.code())
    assert (response.status_code, response.json()) == (400, INVALID)


def test_reset_code_does_not_verify(api, mailbox):
    api.register()
    api.post("forgot-password", email=EMAIL)
    verify_code, reset_code = mailbox.code(0), mailbox.code(1)
    if verify_code != reset_code:
        assert api.post("verify-email", email=EMAIL, code=reset_code).status_code == 400
