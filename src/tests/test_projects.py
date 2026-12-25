"""Who can use the project endpoints."""
import asyncio

import pytest

from helpers.config import get_settings
from helpers.startup import create_db
from models.ProjectModel import ProjectModel
from routes.data import data_router
from routes.nlp import nlp_router

from .conftest import bearer

UPLOAD = "/api/v1/data/upload/{project_id}"
REQUESTS = {
    UPLOAD: ("POST", {"files": {"file": ("note.txt", b"The rent is due on Monday.", "text/plain")}}),
    "/api/v1/data/process/{project_id}": ("POST", {"json": {}}),
    "/api/v1/nlp/index/push/{project_id}": ("POST", {"json": {}}),
    "/api/v1/nlp/index/info/{project_id}": ("GET", {}),
    "/api/v1/nlp/index/search/{project_id}": ("POST", {"json": {"text": "rent"}}),
    "/api/v1/nlp/index/answer/{project_id}": ("POST", {"json": {"text": "rent"}}),
}
every_endpoint = pytest.mark.parametrize("path", REQUESTS)


def send(client, path, project_id=1, token=None):
    method, body = REQUESTS[path]
    headers = bearer(token) if token else {}
    return client.request(method, path.format(project_id=project_id), headers=headers, **body)


def test_no_endpoint_is_missing_from_these_tests():
    paths = {route.path for router in (data_router, nlp_router) for route in router.routes}
    # The list of files has no project id. Its tests are in test_files.py.
    assert paths == set(REQUESTS) | {"/api/v1/data/files"}


def test_the_list_of_files_needs_a_token(client, db):
    assert client.get("/api/v1/data/files").status_code == 401
    assert db("SELECT id FROM projects") == []


@every_endpoint
def test_needs_a_token(client, db, path):
    assert send(client, path).status_code == 401
    assert send(client, path, token="invalid").status_code == 401
    assert db("SELECT id FROM projects") == []


@every_endpoint
def test_token_stops_working_after_logout(api, path):
    token = api.verified_user()
    api.logout(token)
    assert send(api.client, path, token=token).status_code == 401


def test_owner_can_use_every_endpoint(api, db):
    token = api.verified_user()
    for path in REQUESTS:
        response = send(api.client, path, token=token)
        assert response.status_code == 200, (path, response.text)
    owner = db("SELECT owner_id FROM projects WHERE id = 1")[0]["owner_id"]
    assert owner == db("SELECT id FROM users")[0]["id"]


def test_search_returns_the_uploaded_text(api):
    token = api.verified_user()
    for path in list(REQUESTS)[:3]:
        send(api.client, path, token=token)
    response = send(api.client, "/api/v1/nlp/index/search/{project_id}", token=token)
    assert response.json()["results"][0]["text"] == "The rent is due on Monday."


@every_endpoint
def test_another_user_gets_404(api, db, files_dir, path):
    owner = api.verified_user()
    for setup in list(REQUESTS)[:3]:
        assert send(api.client, setup, token=owner).status_code == 200
    counts = "SELECT (SELECT count(*) FROM assets) AS assets, (SELECT count(*) FROM chunks) AS chunks"
    before = db(counts), sorted(files_dir.rglob("*"))

    other = api.verified_user("omar@example.com")
    response = send(api.client, path, token=other)
    assert (response.status_code, response.json()) == (404, {"detail": "project_not_found"})
    assert (db(counts), sorted(files_dir.rglob("*"))) == before

    # A project that does not exist looks the same. Upload would create it.
    if path != UPLOAD:
        missing = send(api.client, path, project_id=999, token=other)
        assert (missing.status_code, missing.json()) == (response.status_code, response.json())


@every_endpoint
def test_project_without_an_owner_is_closed(api, db, path):
    db("INSERT INTO projects (id, project_uuid) VALUES (1, gen_random_uuid())")
    assert send(api.client, path, token=api.verified_user()).status_code == 404
    assert db("SELECT owner_id FROM projects")[0]["owner_id"] is None


def test_two_users_creating_the_same_project_at_once(api, db):
    api.verified_user()
    api.verified_user("omar@example.com")
    owners = [row["id"] for row in db("SELECT id FROM users")]

    async def main():
        engine, db_client = create_db(get_settings())
        model = await ProjectModel.create_instance(db_client=db_client)
        try:
            return await asyncio.gather(*(
                model.get_project_or_create_one(project_id=1, owner_id=owner) for owner in owners
            ))
        finally:
            await engine.dispose()

    assert sum(project is not None for project in asyncio.run(main())) == 1
