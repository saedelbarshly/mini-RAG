from .conftest import EMAIL, PASSWORD_1, PASSWORD_2, wrong

INVALID = {"detail": "Invalid or expired code."}


def reset(api, code, email=EMAIL, new_password=PASSWORD_2):
    return api.post("reset-password", email=email, code=code, new_password=new_password)


def test_new_password_replaces_the_old_one(api, mailbox):
    old_token = api.verified_user()
    api.post("forgot-password", email=EMAIL)
    assert reset(api, mailbox.code()).status_code == 200
    assert api.profile(old_token).status_code == 401
    assert api.login(PASSWORD_1).status_code == 401
    assert api.login(PASSWORD_2).status_code == 200


def test_every_failure_looks_the_same(api, mailbox):
    api.verified_user()
    api.post("forgot-password", email=EMAIL)
    code = mailbox.code()
    responses = [reset(api, wrong(code)), reset(api, code, email="nobody@example.com")]
    assert reset(api, code).status_code == 200
    responses.append(reset(api, code))
    api.pass_resend_wait()
    api.post("forgot-password", email=EMAIL)
    api.expire_codes()
    responses.append(reset(api, mailbox.code()))
    assert [(r.status_code, r.json()) for r in responses] == [(400, INVALID)] * 4


def test_short_password_does_not_use_up_the_code(api, mailbox):
    api.verified_user()
    api.post("forgot-password", email=EMAIL)
    assert reset(api, mailbox.code(), new_password="short").status_code == 422
    assert reset(api, mailbox.code()).status_code == 200


def test_reset_verifies_the_email(api, mailbox):
    api.register()
    assert api.login().status_code == 403
    api.post("forgot-password", email=EMAIL)
    assert reset(api, mailbox.code()).status_code == 200
    assert api.login(PASSWORD_2).status_code == 200


def test_verify_code_does_not_reset(api, mailbox):
    api.register()
    assert reset(api, mailbox.code()).status_code == 400
    assert api.login(PASSWORD_2).status_code == 401
