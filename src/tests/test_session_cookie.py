"""The website signs in with a cookie, scripts with a bearer header."""
from http.cookies import SimpleCookie

import pytest

from .conftest import EMAIL, PASSWORD_2, bearer, wrong

PROFILE = "/api/v1/user/profile"
LOGOUT = "/api/v1/user/logout"


def session_cookie(response):
    """The session cookie a response sets, or None."""
    return SimpleCookie(response.headers.get("set-cookie", "")).get("session")


def cookie(token):
    return {"Cookie": f"session={token}"}


def assert_safe(morsel, max_age):
    assert morsel["httponly"] is True
    assert morsel["secure"] is True
    assert morsel["samesite"].lower() == "lax"
    assert morsel["path"] == "/"
    assert morsel["max-age"] == max_age


def test_login_sets_the_cookie(api):
    api.verified_user()
    response = api.login()
    morsel = session_cookie(response)
    assert morsel.value == response.json()["access_token"]
    assert_safe(morsel, max_age="3600")


def test_verify_email_sets_the_cookie(api, mailbox):
    api.register()
    response = api.post("verify-email", email=EMAIL, code=mailbox.code())
    morsel = session_cookie(response)
    assert morsel.value == response.json()["access_token"]
    assert_safe(morsel, max_age="3600")


def test_cookie_is_not_secure_when_the_setting_says_so(api, monkeypatch):
    api.verified_user()
    monkeypatch.setenv("COOKIE_SECURE", "false")
    assert not session_cookie(api.login())["secure"]


def test_no_cookie_without_a_sign_in(api, mailbox):
    registered = api.register()
    not_verified = api.login()
    wrong_code = api.post("verify-email", email=EMAIL, code=wrong(mailbox.code()))
    wrong_password = api.login(PASSWORD_2)
    responses = [registered, not_verified, wrong_code, wrong_password]
    assert [response.status_code for response in responses] == [201, 403, 400, 401]
    assert [session_cookie(response) for response in responses] == [None] * 4


def test_cookie_works_without_a_header(api):
    headers = cookie(api.verified_user())
    assert api.client.get(PROFILE, headers=headers).json()["email"] == EMAIL
    file = {"file": ("note.txt", b"The rent is due on Monday.", "text/plain")}
    upload = api.client.post("/api/v1/data/upload/1", headers=headers, files=file)
    assert upload.status_code == 200, upload.text


@pytest.mark.parametrize("value", ["", "not-a-token"])
def test_bad_cookie(client, value):
    assert client.get(PROFILE, headers=cookie(value)).status_code == 401


def test_header_is_used_before_the_cookie(api):
    token = api.verified_user()
    bad_header = {**cookie(token), **bearer("not-a-token")}
    assert api.client.get(PROFILE, headers=bad_header).status_code == 401
    bad_cookie = {**cookie("not-a-token"), **bearer(token)}
    assert api.client.get(PROFILE, headers=bad_cookie).status_code == 200


def test_cookie_stops_working_after_a_password_reset(api, mailbox):
    token = api.verified_user()
    api.post("forgot-password", email=EMAIL)
    body = {"email": EMAIL, "code": mailbox.code(), "new_password": PASSWORD_2}
    assert api.post("reset-password", **body).status_code == 200
    assert api.client.get(PROFILE, headers=cookie(token)).status_code == 401


def test_logout_clears_the_cookie(api):
    token = api.verified_user()
    response = api.client.post(LOGOUT, headers=cookie(token))
    assert response.status_code == 200
    # Same path and flags as when it was set, or the browser keeps the old one.
    assert_safe(session_cookie(response), max_age="0")
    assert api.client.get(PROFILE, headers=cookie(token)).status_code == 401
