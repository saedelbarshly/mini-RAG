import asyncio

import pytest

from controllers import OTPController
from helpers.config import get_settings
from helpers.startup import create_db
from models import CodePurpose
from models.UserCodeModel import UserCodeModel

from .conftest import wrong

VERIFY, RESET = CodePurpose.VERIFY_EMAIL, CodePurpose.PASSWORD_RESET


@pytest.fixture
def user_id(db):
    return db(
        "INSERT INTO users (user_uuid, name, email, password, is_verified) "
        "VALUES (gen_random_uuid(), 'Sara', 'sara@example.com', 'x', false) RETURNING id"
    )[0]["id"]


@pytest.fixture
def run(db):
    """Run an async function with an OTPController connected to the test database."""
    def runner(function):
        async def main():
            engine, db_client = create_db(get_settings())
            try:
                model = await UserCodeModel.create_instance(db_client=db_client)
                return await function(OTPController(user_code_model=model))
            finally:
                await engine.dispose()
        return asyncio.run(main())
    return runner


def test_code_works_once(run, user_id):
    async def steps(otp):
        code = await otp.issue(user_id, VERIFY)
        return [await otp.check(user_id, VERIFY, code) for _ in range(2)]
    assert run(steps) == [True, False]


def test_expired_code_fails(run, user_id, db):
    code = run(lambda otp: otp.issue(user_id, VERIFY))
    db("UPDATE user_codes SET expires_at = now() - interval '1 second'")
    assert run(lambda otp: otp.check(user_id, VERIFY, code)) is False


def test_expiry_comes_from_settings(run, user_id, db, monkeypatch):
    monkeypatch.setenv("OTP_EXPIRE_MINUTES", "10")
    run(lambda otp: otp.issue(user_id, VERIFY))
    row = db("SELECT extract(epoch FROM expires_at - sent_at) AS seconds FROM user_codes")[0]
    assert float(row["seconds"]) == pytest.approx(600, abs=2)


def test_correct_code_fails_after_five_wrong_tries(run, user_id):
    async def steps(otp):
        code = await otp.issue(user_id, VERIFY)
        for _ in range(5):
            assert await otp.check(user_id, VERIFY, wrong(code)) is False
        return await otp.check(user_id, VERIFY, code)
    assert run(steps) is False


def test_correct_code_works_on_the_fifth_try(run, user_id):
    async def steps(otp):
        code = await otp.issue(user_id, VERIFY)
        for _ in range(4):
            await otp.check(user_id, VERIFY, wrong(code))
        return await otp.check(user_id, VERIFY, code)
    assert run(steps) is True


def test_code_is_for_one_purpose(run, user_id):
    async def steps(otp):
        code = await otp.issue(user_id, VERIFY)
        await otp.issue(user_id, RESET)
        return await otp.check(user_id, RESET, code)
    assert run(steps) is False


def test_new_code_replaces_the_old_one(run, user_id, db):
    old = run(lambda otp: otp.issue(user_id, VERIFY))
    db("UPDATE user_codes SET attempts = 5, sent_at = sent_at - interval '61 seconds'")
    new = run(lambda otp: otp.issue(user_id, VERIFY))
    if old != new:
        assert run(lambda otp: otp.check(user_id, VERIFY, old)) is False
    assert run(lambda otp: otp.check(user_id, VERIFY, new)) is True


def test_second_code_too_soon_is_not_created(run, user_id):
    async def steps(otp):
        first = await otp.issue(user_id, VERIFY)
        second = await otp.issue(user_id, VERIFY)
        return second, await otp.check(user_id, VERIFY, first)
    assert run(steps) == (None, True)


def test_leading_zeros_are_kept(run, user_id, monkeypatch):
    monkeypatch.setattr("secrets.choice", lambda digits: "0")
    assert run(lambda otp: otp.issue(user_id, VERIFY)) == "000000"


def test_code_is_not_stored(run, user_id, db):
    code = run(lambda otp: otp.issue(user_id, VERIFY))
    stored = db("SELECT code_hash FROM user_codes")[0]["code_hash"]
    assert len(stored) == 64 and stored != code


def test_requests_at_the_same_moment_get_no_extra_tries(run, user_id):
    async def steps(otp):
        await otp.issue(user_id, VERIFY)
        return await asyncio.gather(*(
            otp.user_code_model.take_attempt(user_id, VERIFY.value, 5) for _ in range(12)
        ))
    assert sum(result is not None for result in run(steps)) == 5


def test_requests_at_the_same_moment_use_a_code_once(run, user_id):
    async def steps(otp):
        code = await otp.issue(user_id, VERIFY)
        return await asyncio.gather(*(otp.check(user_id, VERIFY, code) for _ in range(5)))
    assert sum(run(steps)) == 1
