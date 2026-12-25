# Connect the sign-in screens: tasks

Makes sign in, create account and sign out work in the browser, and adds screens for the email code, forgot password and reset password. This is Part 3 of [tasks.md](tasks.md), split into small tasks. The design to follow is [mockup.html](mockup.html), and the endpoints are described in [the auth steps](../auth/tasks.md).

Branch: `feat/connect-auth-screens`.

- `[x]` done and its check passed, `[ ]` not started.
- We do one task at a time, in order. Each one ends with a check.

| Part | Tasks | Status |
|---|---|---|
| 1. Session cookie in FastAPI | 1.1 to 1.7 | Done, tests pass, checked in Docker |
| 2. Let the website call the API | 2.1 to 2.5 | Done, tests pass |
| 3. Sign-in logic, without screens | 3.1 to 3.6 | Done, tests pass |
| 4. Screens | 4.1 to 4.9 | Done, tests pass, checked in Docker |
| 5. Signed-in area | 5.1 to 5.5 | Done, tests pass, checked in Docker |
| 6. Browser tests | 6.1 to 6.5 | Done, 42 tests pass on desktop and phone |
| 7. Finish | 7.1 to 7.3 | Checked and documented. The pull request is left |

## What the user will see

| Screen | Path | Goes to |
|---|---|---|
| Sign in | `/sign-in` | The page they wanted, or `/`. If the email is not verified, `/verify-email` |
| Create account | `/create-account` | `/verify-email` |
| Enter the email code (new) | `/verify-email` | `/`, signed in. It was `/no-files` until files became real |
| Forgot password (new) | `/forgot-password` | `/reset-password` |
| New password (new) | `/reset-password` | `/sign-in`, with "Password changed. Sign in with the new password." |

Files, questions and answers keep their sample content. They are Parts 4 and 5 of [tasks.md](tasks.md).

## Decisions

| Topic | Choice | Why |
|---|---|---|
| Cookie | `session`, `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` from `.env` | JavaScript on the page cannot read it, and other sites cannot send requests with it |
| How long it lasts | `ACCESS_TOKEN_EXPIRE_MINUTES`, now 60 | The cookie and the token inside it end together. Then the user signs in again |
| Token in the response body | Stays | Scripts and the `/docs` page use it. The website ignores it |
| Cookie and bearer header together | The header is used | A script that sends a bad token gets 401, not someone's session |
| Email between two screens | `sessionStorage`, never the URL | URLs are saved in the browser history and in the nginx log |
| Code field | One field, 4 to 10 digits | `OTP_LENGTH` can change in `.env`, and one field works with paste and phone autofill |
| After sign in and sign out | Full page load | Nothing from the previous user stays in memory |
| API types | `openapi-typescript`, run with `pnpm dlx` | It asks for TypeScript 5 and we use 6. This way it does not touch our packages |

## Rules for every task

- Read the matching guide in `web/apps/web/node_modules/next/dist/docs/` before writing Next.js code.
- Write the test first where the task lists tests.
- `features/auth` never imports another feature. `packages/ui` never fetches and knows nothing about accounts.
- The pre-commit hook rejects `password: '...'` with 8 or more characters, in TypeScript too, even when it is an error message. Put the text in a constant with another name.
- Use the existing Conda environment in WSL for Python. Do not create another one.
- nginx allows 10 requests a minute with a burst of 5, shared by all the sign-in and code endpoints. A check that sends more gets 429.

---

## Part 1. Session cookie in FastAPI

### 1.1 Add the setting

Files: `src/helpers/config.py`, `src/.env.example`, `docker/env/.env.example.app`, `src/tests/conftest.py`

- [x] Add `COOKIE_SECURE: bool = True` to `Setting`. Secure is the default, so a server that forgets the setting is still safe
- [x] Add `COOKIE_SECURE=false` to both example files, and to your own `src/.env` and `docker/env/.env.app`. Local addresses use `http`
- [x] Set `COOKIE_SECURE` to `true` in `conftest.py`. The test client uses `http`, so it never sends the cookie by itself and the existing tests keep testing the bearer header
- [x] Let `TEST_DATABASE` choose the test database, so two test runs can happen at the same time

Test in `test_settings.py`: it is `True` when not set, and `False` when the environment says `false`.

### 1.2 Write and clear the cookie

File: new `src/helpers/session_cookie.py`

- [x] `SESSION_COOKIE = "session"`
- [x] `set_session_cookie(response: Response, token: str) -> None`, with `max_age` of `ACCESS_TOKEN_EXPIRE_MINUTES * 60`
- [x] `clear_session_cookie(response: Response) -> None`, with the same path and flags, or the browser keeps the old one

The tests are in the next tasks, through the endpoints.

### 1.3 Set it on login and verify-email

File: `src/routes/user.py`. Tests: new `src/tests/test_session_cookie.py`

- [x] `login` and `verify-email` call `set_session_cookie`. The response body does not change

Tests: both set `session` with `HttpOnly`, `Secure`, `SameSite=lax`, `Path=/` and `Max-Age=3600`. `register`, a wrong password (401), an unverified user (403) and a wrong code (400) set no cookie.

### 1.4 Accept it

File: `src/routes/dependencies.py`

- [x] `get_current_user` takes the token from the `Authorization` header, or from the cookie when there is no header
- [x] Neither one returns 401, as today. `OAuth2PasswordBearer` needs `auto_error=False` for this

Tests: the cookie alone works on `/profile` and on a project endpoint. A bad header with a good cookie returns 401. The cookie returns 401 after a password reset.

### 1.5 Clear it on logout

File: `src/routes/user.py`

- [x] `logout` calls `clear_session_cookie`

Tests: logout with only the cookie returns 200 and sets `Max-Age=0`. The old cookie value then returns 401.

### 1.6 Describe the responses

Files: `src/routes/schemes/user.py`, `src/routes/user.py`

Today `/openapi.json` says nothing about what these endpoints return, so generated types would be empty.

- [x] `UserResponse`: `id`, `user_uuid`, `name`, `email`, `is_verified`. Plain `str` for the email, so an old account cannot make the response fail
- [x] `TokenResponse`: `access_token`, `token_type`, `user`
- [x] `RegisterResponse`: `message`, `user`
- [x] `MessageResponse`: `message`
- [x] Set them as `response_model` on the eight routes, and remove the unused `Token` and `LoginRequest`

Test: `/openapi.json` has a named schema for the success response of every `/user` endpoint.

### 1.7 Check Part 1

- [x] All backend tests pass
- [x] Rebuild `fastapi`, restart `nginx`, then with `curl` through port 80: register, read the code in Mailpit, verify, open `/profile` with only the cookie, log out, open `/profile` again (401)

---

## Part 2. Let the website call the API

### 2.1 Send `/api` to FastAPI while developing

Files: `web/apps/web/next.config.ts`, `web/turbo.json`

- [x] In development only, rewrite `/api/:path*` to `API_URL`, which is `http://localhost:8000` when not set. In Docker, nginx already does this
- [x] Let Turborepo pass `API_URL` to `dev`

Check: with `pnpm dev`, `http://localhost:3001/api/v1/user/profile` returns 401 from FastAPI.

### 2.2 Tell the `web` container where the API is

File: `docker/docker-compose.yaml`

- [x] Add `API_URL: http://fastapi:8000` to the `web` service. Pages rendered on the server call it directly, not through nginx

Check: `docker compose config` shows it.

### 2.3 Create the `api-client` package with generated types

Files: new `web/packages/api-client/` with the same shape as `packages/ui`, `web/.prettierignore`

- [x] `package.json`, `tsconfig.json`, `vitest.config.ts`, and `turbo.json` with the tag `shared`
- [x] A `generate` script that reads `http://localhost:8000/openapi.json` and writes `src/generated/schema.d.ts`. The file is committed. ESLint already skips that folder, and Prettier should too

Check: `pnpm typecheck` and `pnpm boundaries` pass, and the types include `UserResponse` with its five fields.

### 2.4 Call the API from the browser

File: `web/packages/api-client/src/index.ts`

- [x] `request<T>(path: string, options?: { method?: string; json?: object; form?: Record<string, string> }): Promise<T>`. Login needs `form`, the others use `json`
- [x] `class ApiError extends Error` with `status: number` and `fields: Record<string, string>`

| The server answers | `ApiError` |
|---|---|
| `{"detail": "text"}` | That text as the message |
| 422 with a list | One entry in `fields` for each field name |
| Not JSON, such as the nginx 502 page | "Something went wrong. Try again." |
| Nothing, because the connection failed | `status` 0 and "Can't reach the server. Check your connection and try again." |

Tests: one for each row, and one for a successful response.

### 2.5 Call the API from the server

File: `web/packages/api-client/src/server.ts`, exported as `@minirag/api-client/server`

- [x] `requestFromServer<T>(path: string): Promise<T>`. Calls `API_URL`, never caches, and passes on only the `session` cookie

Tests: the `session` cookie is sent, the `mode` cookie is not, and a 401 becomes an `ApiError` with that status.

---

## Part 3. Sign-in logic, without screens

All of this is in `web/features/auth`. Add `vitest` and a `test` script to its `package.json`, as in `packages/ui`.

### 3.1 Check the fields

File: `src/model/validation.ts`

- [x] One function for each form, returning the errors by field name. An empty object means the form can be sent

| Field | Rule, same as the backend | Message |
|---|---|---|
| Name | 1 to 100 characters after trimming | "Enter your name", "Use 100 characters or fewer" |
| Email | Looks like an email after trimming | "Enter your email", "Enter an email like name@example.com" |
| New password | 8 to 128 characters, never trimmed | "Use at least 8 characters", "Use 128 characters or fewer" |
| Password, on sign in | Not empty | "Enter your password" |
| Code | 4 to 10 digits. Spaces are removed first, because pasted codes often have them | "Enter the code from the email", "The code has only numbers" |

Tests: every message in the table, a password of exactly 8 characters, and a code pasted as `123 456`.

### 3.2 Decide where to go after sign in

File: `src/model/returnPath.ts`

- [x] `safeReturnPath(value: string | string[] | undefined): string`. Returns the path when it is on our own site, and `/` for anything else

Tests: `/?file=12&page=6` is kept. `https://evil.example`, `//evil.example`, `/\evil.example`, a list and `undefined` all become `/`. Without this, a link to our own sign-in page could send people to another site.

### 3.3 Remember the email between screens

File: `src/model/pendingEmail.ts`

- [x] `rememberEmail(email: string): void`, `usePendingEmail(): string | null` and `forgetEmail(): void`, on `sessionStorage`

Tests: the email survives a reload, and is gone after `forgetEmail`. When there is none, the screen asks for it (task 4.4).

### 3.4 Call the seven endpoints

File: `src/api/account.ts`

- [x] `signIn`, `createAccount`, `verifyEmail`, `resendCode`, `forgotPassword`, `resetPassword`, `signOut`. Each one sends one request with `request` from task 2.4, using the generated types

Tests: `signIn` sends a form with `username`. The others send JSON with the field names the backend expects, such as `new_password`.

### 3.5 Share what every form does

File: `src/model/useAuthForm.ts`

- [x] Checks the fields, sends, and gives the form its field errors, its message and `isPending`
- [x] Moves focus to the first field with a problem
- [x] Ignores a second press while the first request is running
- [x] Keeps what the user typed when a request fails

Tests: one for each line, with a fake request.

### 3.6 Know who is signed in, on the server

File: `src/server.ts`, exported as `@minirag/auth/server`

- [x] `getCurrentUser(): Promise<User | null>`. `null` only for a 401. Any other failure is thrown, so a stopped API does not look like being signed out. One request per page, however many components ask
- [x] `requireUser(returnTo: string): Promise<User>`. Sends visitors without a session to `/sign-in?next=...`

Tests: 200 returns the user, 401 returns `null`, 500 throws, and `returnTo` is encoded in the address.

---

## Part 4. Screens

The three new screens use the parts we already have: `WelcomeLayout`, `TextField`, `Button`, `InlineMessage` and `TextLink`. No new colours or styles.

### 4.1 Sign in: check and send

File: `web/features/auth/src/components/SignInForm.tsx`

- [x] Show each problem under its field
- [x] While sending, the button says "Signing in"
- [x] 401 shows "Email or password is incorrect" and keeps the email. 429 and connection problems show their own message

Tests: an empty form sends nothing and shows two errors. A 401 keeps the email in the field.

### 4.2 Sign in: where it goes next

Files: `web/apps/web/app/(auth)/sign-in/page.tsx`, `forms.tsx`

- [x] Success opens `safeReturnPath(next)` with a full page load
- [x] 403 means the email is not verified. Remember the email, call `resendCode`, and open `/verify-email`. Login sends no code by itself, and the first one has probably expired
- [x] `/sign-in?reset=done` shows "Password changed. Sign in with the new password."
- [x] Add the link "Forgot your password?"

Check: in the browser, against the real API.

### 4.3 Create account

File: `web/features/auth/src/components/CreateAccountForm.tsx`

- [x] Show each problem under its field, and "Creating your account" while sending
- [x] 409 shows "This email already has an account" under the email
- [x] Success remembers the email and opens `/verify-email`

Tests: a name of only spaces is refused, and a 409 appears under the email field.

### 4.4 Enter the email code

Files: new `web/features/auth/src/components/VerifyEmailForm.tsx`, new `app/(auth)/verify-email/page.tsx`

- [x] Heading "Check your email", and which address the code went to
- [x] One field with `autoComplete="one-time-code"` and the number keyboard
- [x] If there is no remembered email, such as on another device, show an email field too
- [x] 400 shows "This code is wrong or has expired" under the code
- [x] Success forgets the email and opens `/no-files` with a full page load

Tests: with and without a remembered email, and a 400.

### 4.5 Send another code

File: new `web/features/auth/src/components/ResendCode.tsx`, used in 4.4

- [x] "Send another code" waits 60 seconds after each send, and shows the seconds left. This is `OTP_RESEND_SECONDS`, and the API quietly sends nothing before that
- [x] After sending: "If this account needs a code, a new one is on its way". The API never says whether the account exists, and neither do we

Tests: it cannot be pressed during the wait and can be after it. Screen readers do not hear every second.

### 4.6 Forgot password

Files: new `ForgotPasswordForm.tsx`, new `app/(auth)/forgot-password/page.tsx`

- [x] Asks for the email, sends, remembers the email, and opens `/reset-password`

Test: an unknown email goes to the same screen as a known one.

### 4.7 Set the new password

Files: new `ResetPasswordForm.tsx`, new `app/(auth)/reset-password/page.tsx`

- [x] Heading "Set a new password", then the code and the new password. If there is no remembered email, ask for it
- [x] Show "If this email has an account, a code is on its way"
- [x] "Send another code" uses `forgotPassword` here, not `resendCode`
- [x] 400 shows "This code is wrong or has expired" and keeps the new password
- [x] Success forgets the email and opens `/sign-in?reset=done`

Tests: a short password is not sent, and a 400 keeps the password.

### 4.8 Accessibility

- [x] Every screen works with only the keyboard, and each error is read with its field
- [x] Nothing is cut off at 360 px wide
- [x] "Send another code" keeps the focus while it waits, so it is not really disabled
- [x] An error goes away once its field is edited

Check: by hand here, and with axe in Part 6.

### 4.9 Look at the screens

- [x] You look at the three new screens in light, dark and phone size. We change what you don't like before Part 5

---

## Part 5. Signed-in area

### 5.1 Ask for sign in

Files: `web/apps/web/app/(app)/page.tsx`, `app/(app)/no-files/page.tsx`

- [x] Each page calls `requireUser` with its own path. Not the layout: Next.js does not run it again when moving between pages

Check: without a session, `/no-files` goes to sign in, and back to `/no-files` afterwards. The API log shows one `/profile` request for each page.

### 5.2 Show the real name

Files: `app/(app)/workspace.tsx`, `web/apps/web/sample/content.ts`

- [x] `Workspace` takes `userName`. Remove the sample name "Mona Adel"

Check: the name from create account shows in the side list and in the phone menu.

### 5.3 Sign out

File: `app/(app)/workspace.tsx`

- [x] Call `signOut`, then open `/sign-in` with a full page load. A 401 counts as signed out
- [x] If the server cannot be reached, stay on the page and say so. The session is still open, and the user should know

Check: after sign out, the back button does not show the files again.

### 5.4 Skip sign in when already signed in

Files: `app/(auth)/sign-in/page.tsx`, `app/(auth)/create-account/page.tsx`

- [x] A signed-in visitor goes to `/`
- [x] If the API is stopped, still show the form

Check: both cases, with no redirect loop when the cookie is old.

### 5.5 A page for when the API is stopped

File: new `app/(app)/error.tsx`

- [x] "Something went wrong" with a "Try again" button

Check: stop `fastapi`, open `/`, start it again, and press "Try again".

---

## Part 6. Browser tests

These run in CI without a backend, so they need a small stand-in for the API.

### 6.1 Stand-in API

Files: new `web/apps/web/e2e/api.ts` and `e2e/helpers.ts`, `e2e/serve.mjs`, `playwright.config.ts`

- [x] A small Node server that keeps users in memory and answers the eight `/user` endpoints with the same statuses as FastAPI. The code is always `123456`. It uses the generated API types, so a changed response fails `pnpm typecheck` after `generate`
- [x] `serve.mjs` sends `/api` to it and the rest to Next.js, on one address, as nginx does. Otherwise the cookie would not work

Check: `pnpm e2e` starts. The same 22 requests get the same answers from the stand-in and from FastAPI.

### 6.2 Fix the existing tests

File: `e2e/foundation.spec.ts`

- [x] The home page now needs a session, so sign in first. Test the saved colour on `/sign-in`
- [x] Wait until the answers have faded in before running axe. It sometimes measures them half faded and reports low contrast

Check: the four existing tests pass on desktop and phone.

### 6.3 New user

File: new `e2e/auth.spec.ts`

- [x] Create account, enter a wrong code, enter the right one, see the name, reload and stay signed in, sign out

### 6.4 Returning user

- [x] Open `/no-files`, get sent to sign in, sign in, land on `/no-files`
- [x] Sign in before verifying, enter the code, and be signed in
- [x] Forgot password, set a new one, sign in with it
- [x] The session ends, and the next page load goes to sign in
- [x] `/sign-in?next=https://evil.example` ends on `/`

### 6.5 Accessibility

- [x] axe finds no problems on the five screens, in light and dark, and with errors showing

---

## Part 7. Finish

### 7.1 Check the real thing

- [x] `pnpm lint`, `pnpm format:check`, `pnpm boundaries`, `pnpm typecheck`, `pnpm test` and `pnpm e2e` pass
- [x] All backend tests pass
- [x] In Docker at `http://localhost`, with codes from Mailpit: every row of "What the user will see"
- [x] In the browser tools, the `session` cookie is `HttpOnly`, and no address contains an email

### 7.2 Update the documents

- [x] [plan.md](plan.md): the cookie comes from `login` and `verify-email`, not from `register`. Email verification and password reset are no longer "left out for now". Logout exists
- [x] [tasks.md](tasks.md): tick 3.1 to 3.3, and 6.1, which was already fixed
- [x] `web/README.md`: the API must be running, the new addresses, and `generate`
- [x] `docker/README.md`: `COOKIE_SECURE` must be `true` on a real server with HTTPS

### 7.3 Pull request

- [ ] Commit, push and open the pull request when you ask for it

## Not in this branch

- Real files and questions, and keeping a half-typed question when the session ends.
- Staying signed in for longer than `ACCESS_TOKEN_EXPIRE_MINUTES`. This needs a refresh token.
- Change password and edit profile.
- Backend tests in CI, and a check there that the generated types are up to date.
