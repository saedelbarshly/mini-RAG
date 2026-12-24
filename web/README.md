# mini-RAG web

The frontend. [The plan](../docs/frontend/plan.md) explains how it is organised, and [the tasks](../docs/frontend/tasks.md) show what is built and where to change things.

## Run it

Needs Node 22.18 or newer and pnpm 12 (`npm install --global pnpm`).

```bash
pnpm install
pnpm dev
```

The screens show sample content from `apps/web/sample`. Nothing is connected yet.

| Address                              | Shows                                    |
| ------------------------------------ | ---------------------------------------- |
| http://localhost:3001                | Files, questions and the source page     |
| http://localhost:3001/no-files       | The first visit                          |
| http://localhost:3001/sign-in        | Sign in                                  |
| http://localhost:3001/create-account | Create account                           |
| http://localhost:3001/design         | Every shared component in light and dark |

## Commands

| Command                                    | Does                                                                                                        |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `pnpm lint`, `pnpm typecheck`, `pnpm test` | Check the code                                                                                              |
| `pnpm boundaries`                          | Check that features do not import each other                                                                |
| `pnpm e2e`                                 | Build the app and test it in a browser. Once: `pnpm --filter @minirag/web exec playwright install chromium` |
| `pnpm format`                              | Format the code                                                                                             |

## Add a feature

1. Copy the shape of an existing folder in `features/`, including its `turbo.json`, which marks it as a feature.
2. Export what the app may use from `src/index.ts`.
3. Add it to `apps/web/package.json` and use it in a page.
