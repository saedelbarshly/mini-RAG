"""The website's types are generated from this schema, so it must name every response."""
import pytest


@pytest.mark.parametrize("path, method, status, schema", [
    ("register", "post", "201", "RegisterResponse"),
    ("verify-email", "post", "200", "TokenResponse"),
    ("resend-code", "post", "200", "MessageResponse"),
    ("login", "post", "200", "TokenResponse"),
    ("logout", "post", "200", "MessageResponse"),
    ("forgot-password", "post", "200", "MessageResponse"),
    ("reset-password", "post", "200", "MessageResponse"),
    ("profile", "get", "200", "UserResponse"),
])
def test_response_is_described(client, path, method, status, schema):
    operation = client.get("/openapi.json").json()["paths"][f"/api/v1/user/{path}"][method]
    content = operation["responses"][status]["content"]["application/json"]
    assert content["schema"] == {"$ref": f"#/components/schemas/{schema}"}


def test_user_has_every_field(client):
    user = client.get("/openapi.json").json()["components"]["schemas"]["UserResponse"]
    assert set(user["required"]) == {"id", "user_uuid", "name", "email", "is_verified"}
