from .conftest import EMAIL, PASSWORD_2


def test_verified_user(api):
    api.verified_user()
    response = api.login(email="Sara@Example.com")
    assert response.status_code == 200
    assert response.json()["user"]["email"] == EMAIL
    assert api.profile(response.json()["access_token"]).status_code == 200


def test_unverified_user_with_the_correct_password(api):
    api.register()
    response = api.login()
    assert response.status_code == 403
    assert response.json() == {"detail": "Verify your email before signing in."}


def test_wrong_password_and_unknown_email_look_the_same(api):
    api.register()
    responses = [api.login(PASSWORD_2), api.login(email="nobody@example.com")]
    expected = (401, {"detail": "Invalid email or password."})
    assert [(r.status_code, r.json()) for r in responses] == [expected] * 2
