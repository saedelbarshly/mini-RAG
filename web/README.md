# mini-RAG web

The frontend. [The plan](../docs/frontend/plan.md) explains how it is organised, and [the tasks](../docs/frontend/tasks.md) show what is built and where to change things.

## Run it

Needs Node 22.18 or newer and pnpm 12 (`npm install --global pnpm`).

```bash
pnpm install
pnpm dev
```

The API has to be running too, on http://localhost:8000. [Docker](../docker/README.md) starts it, with Mailpit for the email codes. Set `API_URL` to use another address.

Accounts, files, questions and answers are real. Files and questions also need a key for the language model, in the API's settings. Without one, a file is uploaded but never becomes ready.

| Address                               | Shows                                    |
| ------------------------------------- | ---------------------------------------- |
| http://localhost:3001                 | Files and questions                      |
| http://localhost:3001/sign-in         | Sign in                                  |
| http://localhost:3001/create-account  | Create account                           |
| http://localhost:3001/verify-email    | Enter the code from the email            |
| http://localhost:3001/forgot-password | Ask for a code to set a new password     |
| http://localhost:3001/reset-password  | Enter the code and the new password      |
| http://localhost:3001/design          | Every shared component in light and dark |

## Commands

| Command                                    | Does                                                                                                        |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `pnpm lint`, `pnpm typecheck`, `pnpm test` | Check the code                                                                                              |
| `pnpm boundaries`                          | Check that features do not import each other                                                                |
| `pnpm e2e`                                 | Build the app and test it in a browser. Once: `pnpm --filter @minirag/web exec playwright install chromium` |
| `pnpm format`                              | Format the code                                                                                             |

## After changing the API

The types of what the API receives and returns are generated. With the API running:

```bash
pnpm --filter @minirag/api-client generate
pnpm typecheck
```

The browser tests use a small stand-in for the API, `apps/web/e2e/api.ts`, so they need no backend. Update it when an endpoint that the website uses changes.

## Add a feature

1. Copy the shape of an existing folder in `features/`, including its `turbo.json`, which marks it as a feature.
2. Export what the app may use from `src/index.ts`.
3. Add it to `apps/web/package.json` and use it in a page.
