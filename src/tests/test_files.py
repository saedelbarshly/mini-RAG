"""The steps of a file on the website: upload, process, index, and the list that shows them."""
import asyncio

import pytest

from controllers import ProcessController
from helpers.config import get_settings
from helpers.startup import create_db
from models.ProjectModel import ProjectModel
from routes import nlp

from .conftest import FAKE_EMBEDDING, bearer

DATA, NLP = "/api/v1/data", "/api/v1/nlp"


class Files:
    """What the website does, as one user."""

    def __init__(self, api, email):
        self.client, self.headers = api.client, bearer(api.verified_user(email))
        self.project_id = self.list()["project_id"]

    def list(self):
        response = self.client.get(f"{DATA}/files", headers=self.headers)
        assert response.status_code == 200, response.text
        return response.json()

    def statuses(self):
        return [(file["name"], file["status"], file["error"]) for file in self.list()["files"]]

    def upload(self, name="note.txt", content=b"The rent is due on Monday.", type="text/plain"):
        response = self.client.post(
            f"{DATA}/upload/{self.project_id}",
            headers=self.headers,
            files={"file": (name, content, type)},
        )
        assert response.status_code == 200, response.text
        return response.json()["file_id"]

    def process(self, **body):
        return self.client.post(f"{DATA}/process/{self.project_id}", headers=self.headers, json=body)

    def push(self, **body):
        return self.client.post(f"{NLP}/index/push/{self.project_id}", headers=self.headers, json=body)

    def indexed(self):
        collections = self.client.app.state.vector_db_client.collections
        return collections.get(f"collection_2_{self.project_id}", [])


@pytest.fixture
def files(api):
    return Files(api, "sara@example.com")


def signal(response):
    return response.status_code, response.json()["signal"]


def test_a_new_user_has_a_project_without_files(files, db):
    assert files.list() == {"project_id": files.project_id, "files": []}
    assert len(db("SELECT id FROM projects")) == 1


def test_a_project_id_that_is_taken_is_skipped(api, db):
    owner = bearer(api.verified_user())
    for project_id in (1, 2):
        note = {"file": ("note.txt", b"Some text", "text/plain")}
        api.client.post(f"{DATA}/upload/{project_id}", headers=owner, files=note)
    assert Files(api, "omar@example.com").project_id == 3


def test_two_first_visits_at_once_share_one_project(api, db):
    api.verified_user()
    owner = db("SELECT id FROM users")[0]["id"]

    async def main():
        engine, db_client = create_db(get_settings())
        model = await ProjectModel.create_instance(db_client=db_client)
        try:
            return await asyncio.gather(*(model.get_or_create_own_project(owner) for _ in range(5)))
        finally:
            await engine.dispose()

    assert len({project.id for project in asyncio.run(main())}) == 1
    assert len(db("SELECT id FROM projects")) == 1


def test_users_do_not_see_each_others_files(api, files):
    files.upload()
    assert Files(api, "omar@example.com").list()["files"] == []


def test_the_list_follows_a_file_from_upload_to_ready(files):
    name = "عقد الشقة 2026.txt"
    file_id = files.upload(name)
    listed = files.list()["files"]
    assert listed == [{"id": file_id, "name": name, "size": 26, "status": "uploaded", "error": None}]

    assert files.process(file_id=file_id).status_code == 200
    assert files.statuses() == [(name, "read", None)]

    response = files.push(file_id=file_id)
    assert response.json() == {
        "signal": "insert_into_vector_db_success",
        "inserted_item_count": 1,
        "total_item_count": 1,
        "next_page": None,
    }
    assert files.statuses() == [(name, "ready", None)]
    assert files.indexed() == ["The rent is due on Monday."]


def test_a_new_file_leaves_the_others_alone(files, db):
    first = files.upload("first.txt", b"The first file.")
    second = files.upload("second.txt", b"The second file.")
    for file_id in (first, second):
        assert files.process(file_id=file_id).status_code == 200
        assert files.push(file_id=file_id).status_code == 200
    assert files.indexed() == ["The first file.", "The second file."]
    assert len(db("SELECT id FROM chunks")) == 2


def test_processing_twice_does_not_add_the_text_twice(files, db):
    file_id = files.upload()
    for _ in range(2):
        response = files.process(file_id=file_id)
        assert (response.status_code, response.json()["inserted_chunks"]) == (200, 1)
    assert len(db("SELECT id FROM chunks")) == 1


@pytest.mark.parametrize("file_id", ["999", "9" * 5000, "missing.txt", "²"])
def test_an_unknown_file(files, file_id):
    files.upload()
    assert signal(files.process(file_id=file_id)) == (400, "no_file_found_for_this_id")
    assert signal(files.push(file_id=file_id)) == (400, "no_file_found_for_this_id")


def test_the_file_of_someone_else_is_unknown(api, files):
    file_id = files.upload()
    other = Files(api, "omar@example.com")
    assert signal(other.process(file_id=file_id)) == (400, "no_file_found_for_this_id")


@pytest.mark.parametrize("name, content, type, error", [
    ("old.txt", "عقد إيجار".encode("cp1256"), "text/plain", "file_not_utf8"),
    ("blank.txt", b"\n \n", "text/plain", "file_has_no_text"),
    ("broken.pdf", b"not a pdf", "application/pdf", "Processing_failed"),
])
def test_a_file_that_can_not_be_read_says_why(files, name, content, type, error):
    file_id = files.upload(name, content, type)
    assert signal(files.process(file_id=file_id)) == (400, error)
    assert files.statuses() == [(name, "failed", error)]
    assert signal(files.push(file_id=file_id)) == (400, "insert_into_vector_db_error")


def test_one_bad_file_does_not_stop_the_others(files):
    files.upload("blank.txt", b"\n")
    files.upload("good.txt", b"Some text")
    assert files.process().json()["proccessed_file"] == 1
    assert files.push().status_code == 200
    assert files.statuses() == [("blank.txt", "failed", "file_has_no_text"), ("good.txt", "ready", None)]


def test_a_reset_starts_every_file_again(files):
    for name in ("first.txt", "second.txt"):
        files.upload(name)
    files.process()
    files.push()
    first = files.list()["files"][0]["id"]
    assert files.process(file_id=first, do_reset=1).status_code == 200
    assert [status for _, status, _ in files.statuses()] == ["read", "uploaded"]


def test_a_long_file_is_indexed_in_steps(files, monkeypatch):
    monkeypatch.setattr(nlp, "INDEX_PAGE_SIZE", 2)
    monkeypatch.setattr(nlp, "INDEX_PAGES_PER_STEP", 2)
    lines = [f"{number} " + "x" * 100 for number in range(9)]
    file_id = files.upload(content="\n".join(lines).encode())
    files.process(file_id=file_id)

    steps, page = [], 1
    while page:
        step = files.push(file_id=file_id, page=page).json()
        steps.append((step["inserted_item_count"], step["total_item_count"]))
        page = step["next_page"]
        assert files.statuses()[0][1] == ("read" if page else "ready")
    assert steps == [(4, 9), (4, 9), (1, 9)]
    assert files.indexed() == lines


def test_indexing_that_fails_can_be_tried_again(files):
    file_id = files.upload()
    files.process(file_id=file_id)
    state = files.client.app.state

    def refuse(text, document_type):
        raise RuntimeError("no api key supplied")

    working = state.embedding_client
    state.embedding_client = type(working)(embedding_size=2, embed_text=refuse)
    assert signal(files.push(file_id=file_id)) == (400, "insert_into_vector_db_error")
    assert files.statuses() == [("note.txt", "read", None)]

    state.embedding_client = FAKE_EMBEDDING
    assert files.push(file_id=file_id).status_code == 200
    assert files.statuses() == [("note.txt", "ready", None)]


@pytest.mark.parametrize("text, expected", [
    ("a" * 100, ["a" * 100]),                        # nothing is left after the only chunk
    ("a" * 100 + "\nend", ["a" * 100, "end"]),
    ("short\nlines", ["short\nlines"]),
    ("zero\x00character", ["zerocharacter"]),
    (" \n\n", []),
])
def test_splitting_never_returns_an_empty_chunk(files_dir, text, expected):
    chunks = ProcessController(project_id=1).process_simpler_splitter([text], [{}], chunk_size=100)
    assert [chunk.page_content for chunk in chunks] == expected


def test_the_mark_at_the_start_of_a_notepad_file_is_removed(files, db):
    file_id = files.upload(content="\ufeffHello there".encode())
    files.process(file_id=file_id)
    assert db("SELECT chunk_text FROM chunks")[0]["chunk_text"] == "Hello there"
