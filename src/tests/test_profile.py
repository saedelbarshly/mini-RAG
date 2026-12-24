def test_needs_a_token(client):
    assert client.get("/api/v1/user/profile").status_code == 401


def test_bad_token(api):
    assert api.profile("not-a-token").status_code == 401
