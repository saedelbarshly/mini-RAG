from datetime import UTC, datetime, timedelta

import jwt

from helpers.config import get_settings


def test_token_stops_working(api):
    token = api.verified_user()
    other_device = api.login().json()["access_token"]
    assert api.logout(token).status_code == 200
    assert api.profile(token).status_code == 401
    assert api.profile(other_device).status_code == 401
    assert api.logout(token).status_code == 401


def test_new_login_works(api):
    api.logout(api.verified_user())
    assert api.profile(api.login().json()["access_token"]).status_code == 200


def test_needs_a_token(client):
    assert client.post("/api/v1/user/logout").status_code == 401


def test_token_without_a_version_is_refused(api, db):
    api.verified_user()
    user_uuid = str(db("SELECT user_uuid FROM users")[0]["user_uuid"])
    claims = {"sub": user_uuid, "exp": datetime.now(UTC) + timedelta(minutes=5)}
    key = get_settings().SECRET_KEY
    assert api.profile(jwt.encode(claims, key, "HS256")).status_code == 401
    assert api.profile(jwt.encode({**claims, "ver": 0}, key, "HS256")).status_code == 200
