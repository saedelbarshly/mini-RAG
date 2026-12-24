# Auth endpoints: steps

Adds email verification by OTP, forgot password, reset password and logout to the backend. The frontend is not part of this work.

Branch: `feat/auth-otp-endpoints`. We write the code for all the endpoints first, in order. Tests and running the application come at the end, in step 13. Nothing is done until its tests pass.

- `[x]` written, `[ ]` not started. The status table says what has been tested.

| Step | What | Status |
|---|---|---|
| 0 | Get the project running locally | Done |
| 1 | Settings in `.env` | Done, tests pass |
| 2 | Database table for codes | Done, tests pass |
| 3 | Create and check a code | Done, tests pass |
| 4 | Send email | Done, tests pass |
| 5 | `POST /register` (change) | Done, tests pass |
| 6 | `POST /verify-email` (new) | Done, tests pass |
| 7 | `POST /resend-code` (new) | Done, tests pass |
| 8 | `POST /login` (change) | Done, tests pass |
| 9 | `POST /logout` (new) | Done, tests pass |
| 10 | `POST /forgot-password` (new) | Done, tests pass |
| 11 | `POST /reset-password` (new) | Done, tests pass |
| 12 | Limit repeated requests | Done, checked in Docker |
| 13 | Test the full cycle | Done |
| 14 | Protect the project endpoints | Done, tests pass |

The endpoints in steps 5 to 11 are under `/api/v1/user`.

## Settings

Every number we may want to change is in `.env`, never in the code. Restart the API after a change. In Docker, run `docker compose up -d` so the container reads the file again.

| Key | Default | Meaning |
|---|---|---|
| `OTP_EXPIRE_MINUTES` | `5` | How long a code works |
| `OTP_LENGTH` | `6` | Digits in a code |
| `OTP_MAX_ATTEMPTS` | `5` | Wrong tries before the code stops working |
| `OTP_RESEND_SECONDS` | `60` | Wait before another code can be sent |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` | How long a login lasts (exists already) |
| `SMTP_HOST` | `localhost` | Mail server |
| `SMTP_PORT` | `1025` | Mail server port |
| `SMTP_USERNAME` | empty | Leave empty when the server needs no login |
| `SMTP_PASSWORD` | empty | Same |
| `SMTP_STARTTLS` | `false` | `true` for a real provider, usually on port 587 |
| `MAIL_FROM` | `no-reply@minirag.local` | Sender address |

## Data

`users`

| Column | Change | Meaning |
|---|---|---|
| `is_verified` | keep | `false` until the email code is accepted |
| `token_version` | add, integer, default 0 | Goes up by 1 on logout and password reset, so older tokens stop working |
| `code`, `code_expire_at` | remove | Never used. Replaced by the table below |

`user_codes` (new)

| Column | Meaning |
|---|---|
| `id` | Primary key |
| `user_id` | The user. Deleting the user deletes the code |
| `purpose` | `verify_email` or `reset_password` |
| `code_hash` | The code after hashing, never the code itself |
| `expires_at` | Now plus `OTP_EXPIRE_MINUTES` |
| `attempts` | How many times it was tried |
| `sent_at` | Used for `OTP_RESEND_SECONDS` |

`user_id` and `purpose` are unique together, so a new code replaces the old one.

## The same structure for every endpoint

Steps 5 to 11 all follow this list, using the files that already exist for `register` and `login`.

1. Request body: add the schema in `src/routes/schemes/user.py`.
2. Database: add the query in `src/models/UserModel.py` or `UserCodeModel.py`.
3. Logic: put it in `src/controllers/`, not in the route.
4. Route: add it in `src/routes/user.py`. Errors use `HTTPException`, like `login`.
5. Update the status table in this file.
6. At the end: write its tests in `src/tests/test_<endpoint>.py`, run them, and try the endpoint at `http://localhost:8000/docs`.

## Rules for every step

- Emails are trimmed and lowercased before use, as in `login`.
- Times are UTC with a time zone.
- A code or password is never written to a log or returned in a response.
- Unknown email, wrong code, expired code and used code all return the same error, so nobody can find out who has an account. `register` is the exception: it already returns 409 for an existing email.
- The pre-commit hook rejects `password="..."` in Python. In tests, send the password inside a dict: `{"password": "..."}`.

---

## Part 1. Shared parts

### Step 0. Get the project running locally

- [x] Create the branch `feat/auth-otp-endpoints` from `main`
- [x] Rename `docker/env/.env.prostgres` to `.env.postgres`, and `.env.prostgres-exporter` to `.env.postgres-exporter`. `docker-compose.yaml` looks for the correct spelling
- [x] Copy `docker/minirag/alembic.example.ini` to `docker/minirag/alembic.ini` and put the real Postgres password in it. The Docker build needs this file
- [x] Use the existing Conda environment in WSL. Do not create another one
- [x] Add `src/requirements-dev.txt` with `pytest` and `httpx2`
- [x] Use a separate Postgres database called `minirag_test`. The tests create it if it is missing
- [x] Add `src/tests/conftest.py`: a small FastAPI app with only `user_router`, connected to `minirag_test`, with empty tables for each test. It does not start the LLM or vector clients
- [x] Give shell scripts Linux line endings in `.gitattributes`. Without it the API container cannot start after a Windows checkout
- [x] Add `src/tests/test_profile.py`: `GET /profile` without a token returns 401

Start Postgres with `docker compose up -d pgvector`, set `POSTGRES_PASSWORD` in `src/.env` to the one in `docker/env/.env.postgres`, then run from `src`: `python -m pytest tests -v`.

### Step 1. Settings

Files: `src/helpers/config.py`, `src/.env.example`, `docker/env/.env.example.app`

- [x] Add every new key from the Settings table to `Setting`, with its default, so an existing `.env` keeps working
- [x] Reject zero and negative numbers for the `OTP_` keys. `OTP_LENGTH` must be from 4 to 10
- [x] Add the keys to both example files. In the Docker one, `SMTP_HOST` is `mailpit`

Tests: `OTP_EXPIRE_MINUTES` is 5 when not set, 10 when the environment says 10, and 0 is refused.

### Step 2. Database table

Files: `src/models/db_schemes/minirag/schemes/user_code.py`, `schemes/user.py`, both `__init__.py` files that export the schemes, `src/models/enums/CodePurposeEnum.py`, a new Alembic migration after `af6d4c830b21`

- [x] Add `CodePurpose` with `VERIFY_EMAIL = "verify_email"` and `PASSWORD_RESET = "reset_password"`. The other word order is blocked by the pre-commit hook
- [x] Add the `UserCode` model and change `User`, as in the Data section
- [x] Write the migration, with a `downgrade` that puts the old columns back

Check: `alembic upgrade head`, `alembic downgrade -1` and `alembic upgrade head` again all run without an error.

### Step 3. Create and check a code

Files: `src/models/UserCodeModel.py`, `src/controllers/OTPController.py`

- [x] `UserCodeModel.save_code(user_id, purpose, code_hash, expires_at, resend_seconds) -> bool`. Replaces the old code and sets `attempts` to 0. Returns `False` and changes nothing when the last code was sent less than `resend_seconds` ago
- [x] `UserCodeModel.take_attempt(user_id, purpose, max_attempts) -> str | None`. Adds 1 to `attempts` and returns the hash, in one `UPDATE`, so requests sent at the same moment cannot get extra tries. Returns `None` when there is no code, it expired, or it has no tries left
- [x] `UserCodeModel.delete_code(user_id, purpose, code_hash) -> bool`. `True` only for the request that really deleted it, so a code works once
- [x] `OTPController.issue(user_id, purpose) -> str | None`. Returns the code to send, or `None` when it is too soon
- [x] `OTPController.check(user_id, purpose, code) -> bool`. Deletes the code when it is correct
- [x] `OTPController.send_code(user, purpose) -> None`. Creates the code and emails it. `register`, `resend-code` and `forgot-password` run it in the background

Make the code with Python's `secrets`. `BaseController.generate_random_string` uses `random`, which can be predicted. Hash with HMAC-SHA256 and `SECRET_KEY`, over the user id, purpose and code together. Compare with `hmac.compare_digest`.

Tests:

- A correct code works once, and fails the second time
- A code fails after `expires_at`
- After 5 wrong tries, the correct code fails too
- A `verify_email` code does not work for `reset_password`
- A new code makes the old one fail
- A second code within 60 seconds is not created
- A code that starts with 0 keeps all its digits

### Step 4. Send email

Files: `src/controllers/EmailController.py`, `docker/docker-compose.yaml`

- [x] `EmailController.send_code(to_email, name, code, purpose) -> None`, using Python's `smtplib`, with a 10 second timeout. The message says how many minutes the code works, read from `OTP_EXPIRE_MINUTES`
- [x] Routes call it through FastAPI `BackgroundTasks`, so the reply does not wait for the mail server
- [x] If sending fails, log the error without the code. The user can ask for another one
- [x] Add Mailpit to `docker-compose.yaml`. It catches every email locally and shows it at `http://localhost:8025`. Open its ports on `127.0.0.1` only

Tests: the message has the right receiver, code and minutes. A mail server that is down does not raise an error, and the log does not contain the code.

---

## Part 2. Endpoints

### Step 5. `POST /register` (change)

Today it returns a token immediately and sends nothing.

| | |
|---|---|
| Receives | `name`, `email`, `password` (no change) |
| Does | Creates the user with `is_verified` false, then sends a `verify_email` code |
| 201 | `message` and `user`, with no token |
| 409 | The email already has an account (no change) |

- [x] Follow the structure above

Tests: 201 with no `access_token`. One email is sent. The same email again returns 409 and sends nothing. The account is still created when the mail server is down.

### Step 6. `POST /verify-email` (new)

| | |
|---|---|
| Receives | `email`, `code` |
| Does | Checks the code and sets `is_verified` to true |
| 200 | The same body as `login`, so the user is signed in |
| 400 | "Invalid or expired code." |

- [x] Move the token response that `register` and `login` repeat today into one function, and use it here and in `login`
- [x] Follow the structure above

Tests: a correct code returns a token that works on `/profile`, and `is_verified` is true. Wrong, expired and used codes, and an unknown email, all return the same 400.

### Step 7. `POST /resend-code` (new)

| | |
|---|---|
| Receives | `email` |
| Does | Sends a new `verify_email` code if the account exists, is not verified, and the last code is older than `OTP_RESEND_SECONDS` |
| 200 | "If this account needs verification, a code has been sent." Always the same |

- [x] Follow the structure above

Tests: an unverified user gets a new code and the old one fails. An unknown email, a verified user and a request that is too soon all return the same 200 and send nothing.

### Step 8. `POST /login` (change)

Today it ignores `is_verified`.

| | |
|---|---|
| Receives | `username` (the email) and `password`, as a form (no change) |
| 200 | Token and user (no change) |
| 401 | "Invalid email or password." (no change) |
| 403 | "Verify your email before signing in." Only when the password is correct |

- [x] Follow the structure above

Accounts created before this work are not verified, so they get 403 too. They use `/resend-code` once and continue.

Tests: a verified user gets 200. An unverified user gets 403 with the correct password and 401 with a wrong one.

### Step 9. `POST /logout` (new)

| | |
|---|---|
| Receives | The bearer token, no body |
| Does | Adds 1 to `token_version` |
| 200 | "Signed out." |
| 401 | Missing or invalid token |

- [x] Put `token_version` in the token as `ver`, and compare it with the user in `get_current_user` (`src/routes/dependencies.py`). A token without `ver` is refused, so everyone signs in once after the release
- [x] Follow the structure above

This signs the user out on all their devices. Signing out of one device needs a table of sessions, which we can add later.

Tests: the token works before logout and returns 401 after it. A new login works.

### Step 10. `POST /forgot-password` (new)

| | |
|---|---|
| Receives | `email` |
| Does | Sends a `reset_password` code if the account exists and the last code is older than `OTP_RESEND_SECONDS` |
| 200 | "If an account exists for this email, a code has been sent." Always the same |

- [x] Follow the structure above

Tests: an existing user gets a code. An unknown email and a request that is too soon return the same 200 and send nothing.

### Step 11. `POST /reset-password` (new)

| | |
|---|---|
| Receives | `email`, `code`, `new_password` (8 to 128 characters, like `register`) |
| Does | Checks the code, saves the new password, adds 1 to `token_version`, sets `is_verified` to true |
| 200 | "Password changed. Sign in with the new password." |
| 400 | "Invalid or expired code." |
| 422 | The new password is too short or too long. The code is not used up |

`is_verified` becomes true because receiving the code proves the user owns the email.

- [x] Save the password, `token_version` and `is_verified` in one transaction
- [x] Follow the structure above

Tests: the new password works, and the old password and old tokens fail. Wrong, expired and used codes, and an unknown email, all return the same 400.

---

## Part 3. Finish

### Step 12. Limit repeated requests

Files: `docker/nginx/default.conf`, `docker/docker-compose.yaml`

`OTP_MAX_ATTEMPTS` protects one code. It does not stop somebody from trying many passwords or many accounts. The API runs 4 workers with no shared memory, so the limit goes in nginx.

- [x] Allow 10 requests a minute per IP, with a burst of 5, on every endpoint in this file except `logout`. Return 429 above that
- [x] Open API port 8000 on `127.0.0.1` only, so nobody can go around nginx

Check: send 20 quick login requests through port 80. The first ones return 401 and the rest return 429. This limit is in the nginx file, not in `.env`. Restart nginx after changing it.

On Docker Desktop, nginx sees every visitor as the same address, so they share one limit. Check on the real server that the nginx log shows visitors' own addresses.

### Step 13. Test the full cycle

- [x] Finish step 0
- [x] Write the tests listed under each step
- [x] Run the migration up, down and up again
- [x] All tests pass
- [x] In Docker, with Mailpit: register, login (403), verify, profile, logout, profile (401), forgot password, reset password, login with the new password
- [x] Set `OTP_EXPIRE_MINUTES=1`, restart, and check that a code stops working after one minute
- [x] Open the pull request

### Step 14. Protect the project endpoints

Files: `src/routes/dependencies.py`, `src/routes/data.py`, `src/routes/nlp.py`, `src/models/ProjectModel.py`, `schemes/project.py`, a migration after `c4e81f0a9d37`

- [x] Add `owner_id` to `projects`. It is empty on older projects, and nobody can open those until an owner is set by hand
- [x] Require a token on every endpoint in `data_router` and `nlp_router`, including ones added later
- [x] `get_current_project` returns the project in the URL if the user owns it. `process`, `push`, `info`, `search` and `answer` use it
- [x] `upload` creates the project for the signed-in user if the id is free

| | |
|---|---|
| 401 | No token, or a token that no longer works |
| 404 | "project_not_found". The project does not exist or belongs to someone else. This was a 400 before |

A new endpoint with `project_id` in its URL must use `get_current_project`. The router only checks the token.

Tests: all six endpoints without a token, after logout, as the owner, as another user, and on a project without an owner.

## Not in this branch

- The httpOnly cookie and connecting the screens, from [the frontend plan](../frontend/plan.md).
- Change password, refresh token and edit profile.
