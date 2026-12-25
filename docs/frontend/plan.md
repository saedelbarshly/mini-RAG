# Frontend plan

This is step 1: the architecture and the design. Step 2 builds it, one feature at a time, with the frontend and backend of each feature done together.

The screens are in [mockup.html](mockup.html). Open it in a browser and use the bar at the bottom to switch between them.

## Decisions

| Topic | Choice | Why |
|---|---|---|
| Framework | Next.js 16 (App Router), React 19 | Your choice |
| Monorepo | pnpm workspaces and Turborepo, in `web/` | pnpm refuses imports a package has not declared, so feature boundaries are real |
| Features | One package per feature | Deployed together now, separable later |
| Shared UI | One `ui` package, organised by Atomic Design | One look across every feature |
| Components | React Aria Components, Tailwind 4 | Keyboard, focus and file drop are handled; the look stays ours |
| API types | Generated from FastAPI's OpenAPI schema | A backend change that breaks the frontend fails the type check |
| Browser data | TanStack Query | File status needs polling; uploads and questions need retry and error states |
| Session | httpOnly cookie set by FastAPI | JavaScript never sees the token, and features deployed separately can share it |
| Page viewer | `react-pdf` | Shows the real PDF page and gives access to its text for highlighting |
| Language | English only | No locale routes and no translation library |
| TypeScript | 6.0, not 7 | `eslint-config-next` 16.5.3 supports TypeScript below 6.1 only |

The backend stays in `src/`. Nothing there moves.

## Structure

```
mini-RAG/
  src/                      FastAPI, unchanged location
  docker/                   gains a web service
  web/
    package.json  pnpm-workspace.yaml  turbo.json
    apps/
      web/                  the Next.js app: routes, layouts, composition
    features/
      auth/                 sign in, create account, sign out, current user
      files/                upload, file list, status, delete, page viewer
      ask/                  question box, answer, citations
    packages/
      ui/                   tokens, atoms, molecules, organisms, templates
      api-client/           generated types, browser client, server client
    tsconfig.base.json  eslint.config.mjs   shared settings
```

Each feature has the same shape:

```
features/files/
  package.json              name: @minirag/files
  src/
    api/                    queries and mutations
    model/                  types, status rules, validation
    components/             molecules and organisms that know what a file is
    index.ts                public: components and hooks
    server.ts               public: server-only loaders
```

Packages export TypeScript source and Next.js compiles them, so there is no build step per package.

### Who may import what

```
apps/web  ->  features/*  ->  packages/ui, packages/api-client
```

1. **A feature never imports another feature.** When two must appear together, `apps/web` places them side by side.
2. **Features talk through the URL.** Clicking a source sets `?file=12&page=6`. `ask` writes it and `files` reads it, and neither knows the other exists.
3. **Only `index.ts` and `server.ts` are public.** The `exports` field in `package.json` blocks deeper imports.
4. **`packages/ui` knows nothing about the product.** No fetching, and no words like "file" or "answer" in its props.

pnpm and `exports` enforce rules 1 and 3. `turbo boundaries` adds a CI check that rejects a feature declaring another as a dependency. It is still marked experimental, so it is a second check, not the only one.

### Where Atomic Design applies

| Level | Lives in | Examples |
|---|---|---|
| Tokens | `ui` | colour, type, spacing, light and dark |
| Atoms | `ui` | Button, IconButton, TextInput, Label, Link |
| Molecules | `ui` | FormField, DropZone, InlineMessage |
| Organisms, generic | `ui` | Dialog, SidePanel |
| Organisms, product | the feature | SignInForm, FileList, PageViewer, Exchange |
| Templates | `ui` | SplitWindow, the side list with a main and a second panel |
| Pages | `apps/web` | `app/(app)/page.tsx` |

To place a component, ask: **would another product use it unchanged?** If yes, it goes in `ui`. If not, it goes in its feature. Something moves to `ui` when a second feature needs it, not before.

## How it runs

### Routes

| Path | Shows |
|---|---|
| `/sign-in` | Sign in |
| `/create-account` | Create account |
| `/verify-email` | Enter the code from the email |
| `/forgot-password` | Ask for a code to set a new password |
| `/reset-password` | Enter the code and the new password |
| `/` | Files, questions and answers |

Route files stay thin: load data, then render components from features.

### Requests

```
browser -> nginx -> /api/*   -> fastapi:8000
                 -> the rest -> web:3000  -> fastapi:8000 (server rendering)
```

- The browser calls FastAPI directly on the same domain, so CORS is not needed and uploads never pass through Next.js.
- Server components call FastAPI over the internal network and forward the cookie.
- In development, a Next.js rewrite sends `/api/*` to `localhost:8000`.
- There is no `proxy.ts` (formerly middleware). It is not needed, and when present it buffers request bodies and cuts them at 10 MB by default.
- Grafana already uses port 3000 on the host, so the `web` container does not publish a port, and development uses 3001.

### Session

1. Create account emails a code and starts no session. `login`, or `verify-email` with the right code, sets the cookie (`HttpOnly`, `SameSite=Lax`, and `Secure` unless `COOKIE_SECURE` is `false`).
2. A server-side `getCurrentUser()` calls `/user/profile`. Pages that need a user call `requireUser()`, which sends visitors without a valid session to `/sign-in`.
3. FastAPI checks the user and project ownership on every request. The redirect is only for convenience.
4. When a session expires, the next request returns 401 and the user goes to `/sign-in`, then back. A question they were typing is kept.

The bearer header keeps working for scripts. FastAPI's `/docs` page stays on port 8000, because `/` on port 80 now belongs to the web app.

### Deploying a feature on its own later

Next.js calls this [multi-zones](https://nextjs.org/docs/app/guides/multi-zones): several Next.js apps on one domain, split by path.

1. Create `apps/<feature>` with its own routes and an `assetPrefix`.
2. Import the same feature package, unchanged.
3. Send its path to the new app in nginx.

Moving between two zones reloads the page, so screens used together belong in one zone. `files` and `ask` share a screen and should stay together. Good candidates are areas with their own path, such as billing or admin.

## Design

**The idea.** An answer is only useful if you can trust it, so the page it came from is always beside it. Clicking a citation opens that page with the passage highlighted.

**Colour has a job.** Every file gets its own soft colour, and keeps it everywhere: its thumbnail, its citations, the highlight on the page, and the panel the page lies on. You can see which file an answer came from before reading the name.

![Question, answer and the source page](screens/ask.png)

### What I looked at

- [Dribbble shots for AI document apps](https://dribbble.com/search/ai-document-chat-web-app) and [Figma Community files for AI chat](https://www.figma.com/community/search?resource_type=files&query=ai%20chat%20dashboard). They split into dark designs with a purple glow, which look alike, and light ones with calm surfaces on a tinted background. This design follows the second group.
- [AI chat multi view](https://dribbble.com/shots/27874290-AI-chat-multi-view) and [Reading mode](https://dribbble.com/shots/23330496-Reading-mode-AI-paper-finder), which both give the document real space on screen.
- [NotebookLM's layout](https://blog.google/technology/google-labs/notebooklm-new-features-december-2024/), which keeps sources and chat side by side and lets panels close.
- Research on eye comfort. No single colour is proven to be easier on the eyes, but [very strong contrast and pure black text are commonly advised against](https://uxplanet.org/basicdesign-never-use-pure-black-in-typography-36138a3327a6), and [light text on dark reduced visual fatigue in dim rooms](https://pmc.ncbi.nlm.nih.gov/articles/PMC11175232/) in one study. So the interface has low-saturation surfaces, slate text instead of black, and a dark mode.

### Colour

| Token | Light | Dark | Used for |
|---|---|---|---|
| `canvas` | `#E6EAF2` | `#171B26` | Behind everything |
| `panel` | `#FAFBFD` | `#1F2432` | The conversation |
| `raised` | `#FFFFFF` | `#282E3E` | Inputs |
| `ink` | `#2C3448` | `#DCE1ED` | Text |
| `soft` | `#5C6780` | `#9EA8BE` | Secondary text |
| `accent` | `#4D5DA6` | `#A9B5EE` | Buttons, links, focus |
| `bad` | `#A43F45` | `#EDA3A5` | Errors |

File colours each have a tint, a middle and a deep shade:

| File colour | Light | Dark |
|---|---|---|
| `sky` | `#DBE8F7` `#A5C6EB` `#2C5786` | `#26374E` `#46698F` `#B3D1F3` |
| `peach` | `#FBE5D3` `#F2BF96` `#83481C` | `#3B3239` `#835C4B` `#F3C9A6` |
| `mint` | `#D8EEE3` `#9AD1B7` `#1F6046` | `#233E35` `#3D705A` `#A8DCC4` |
| `lilac` | `#E8E1F6` `#C4B4E8` `#594290` | `#373050` `#655693` `#D1C3F1` |

- The colour is chosen from the file's id, so it never changes. After four files the colours repeat, which is why every citation also names its file.
- Text pairs meet the 4.5:1 contrast that WCAG AA asks for, in both modes.
- The mode follows the user's system until they choose one.

### Type

- **Wix Madefor** (Display and Text) is the interface.
- **STIX Two Text** appears only on the mockup's sample pages. In the app, those pages are the user's real documents.

Fonts are open licensed and served from our own domain.

### Screens

| Sign in | Dark mode |
|---|---|
| ![Sign in](screens/signin.png) | ![Dark mode](screens/ask-dark.png) |

- **Above 1160 px:** files, conversation and page side by side. Closing the page gives the conversation the full width.
- **800 to 1160 px:** the file list shrinks to thumbnails.
- **Below 800 px:** the page slides up over the conversation, and files open from the header.

<img src="screens/phone.png" alt="A source page open on a phone" width="260">

### Motion

Only three things move, and each one explains something: a line scans a file while it is being read, the page slides in when a citation is clicked, and the highlight sweeps across the passage. All of it stops when the user's system asks for reduced motion.

### States

| Where | State | What the user sees |
|---|---|---|
| Files | None yet | "Drop in your first file", with the drop area |
| Files | Uploading, then reading | Upload percentage, then "Reading page 9 of 22" |
| Files | Ready | "14 pages" |
| Files | No text found | "No text found. Try a version with selectable text" |
| Files | Wrong type or too large | Said before the upload starts, with the limit |
| Files | Failed | The reason, and "Try again" |
| Files | Delete | Dialog naming the file. The button says "Delete file" |
| Ask | No file ready | The box stays usable. Sending explains that a file must finish first |
| Ask | Waiting | The question appears at once, with "Looking through your files" |
| Ask | Nothing relevant | "Your files don't mention this", and no sources |
| Ask | Failed | The question stays in place, with "Try again" |
| Page | Passage not found on the page | The page still opens, with the passage quoted above it |
| Page | Plain text file | The text itself, with the passage highlighted. No page numbers |
| Sign in | Wrong details | "Email or password is incorrect". The email is kept |
| Sign in | Email not verified | A new code is sent, and the screen to enter it opens |
| Email code | Wrong or old code | "This code is wrong or has expired", and "Send another code" once a minute |

## What the backend needs

The current API cannot support these screens yet. I found these by reading the code; I did not run it.

### Must fix

1. **Files and questions are open to anyone.** Fixed: every route needs a user, and `get_current_project` checks the owner. Before, no route in `routes/data.py` or `routes/nlp.py` checked the user, and projects had no owner.
2. **Processing one uploaded file fails.** Fixed: `file_id` can be the id that upload returns, and one file can be indexed without the others. Before, processing only knew the stored name.
3. **Processing twice duplicates content.** Fixed: a file that has chunks is skipped, unless `do_reset` clears everything first.
4. **nginx rejects files over 1 MB.** Fixed: `client_max_body_size` is 52 MB. The app allows 50 MB.
5. **Answers have no sources.** The response contains the full prompt but not the passages. Page numbers are lost earlier, because pages are joined and saved with empty metadata (`controllers/ProcessController.py:81` and `:92`).
6. **One slow request blocks others.** Fixed for reading and indexing files. The calls to the models for a question are still synchronous inside async routes in `controllers/NLPController.py`, so that worker serves nobody else until they return.
7. **"Nothing found" looks like a failure.** Both return a 400 with the same signal.
8. **New projects can clash.** Uploading to an unknown project id creates it with that exact id (`models/ProjectModel.py:53`) without advancing the Postgres sequence, so a later automatic id can collide.

### Endpoints

All need a signed-in user who owns the project, and all declare response models. Today's routes return plain `JSONResponse`, so the generated types would be empty.

| Endpoint | Status | Notes |
|---|---|---|
| `POST /user/login`, `POST /user/verify-email` | done | Also set the cookie |
| `POST /user/logout` | done | Clears the cookie, and signs out on every device |
| `GET /user/profile` | done | Accepts the cookie as well as the bearer header |
| `GET /projects` | new | The user's projects. The first is created with the account |
| `GET /projects/{id}/files` | new | Name, size, pages, pages read so far, status, error |
| `GET /projects/{id}/files/{file_id}/content` | new | The original file, for the page viewer |
| `POST /projects/{id}/files` | new | Saves the file, returns at once, then reads and indexes it in the background |
| `POST /projects/{id}/files/{file_id}/retry` | new | Clears that file's chunks first |
| `DELETE /projects/{id}/files/{file_id}` | new | Removes the file, its chunks and its vectors |
| `POST /projects/{id}/ask` | new | Returns the answer and its sources |

The answer looks like this:

```json
{
  "answer": "The landlord pays for the repair... [1]",
  "sources": [
    { "number": 1, "file_id": 12, "file_name": "Apartment lease 2026.pdf", "page": 6, "text": "The Landlord shall bear the cost of repairs..." }
  ]
}
```

The prompt already numbers each passage, so it only needs an instruction to cite those numbers. If the model cites nothing, the sources are still listed, without links to sentences.

`text` must be the exact words from the page, because the viewer finds the passage by searching for them.

Migration: `projects` gets `owner_id` and `name`; `assets` gets `status`, `error`, `page_count`, `pages_read` and the original file name. Existing projects have no owner, so they will not appear for anyone until one is assigned.

The current `/data` and `/nlp` routes should be protected in the same way or removed once nothing uses them.

## Step 2

Each part is its own pull request and works end to end.

| Part | Contains | Done when |
|---|---|---|
| 1. Foundation | Workspace, tokens, first atoms, API type generation, `web` container, nginx routes and upload limit, CI | `docker compose up` serves the app at `/` and the API at `/api` |
| 2. Auth | Cookie session, `getCurrentUser`, sign-in and create-account screens | A new user can create an account, reload, sign out, and is sent to sign-in when the session ends |
| 3. Files | Ownership, migration, background reading, upload, list, retry, delete, page viewer | A 50 MB PDF uploads through nginx and becomes ready; a second user cannot see it |
| 4. Ask | Page numbers, sources, questions, citations that open the page | Clicking a citation opens the right page with the passage highlighted, and an unrelated question says nothing was found |

Every part is tested with Vitest for logic, and Playwright with axe for the main path, keyboard use and accessibility.

### Left out for now

- **Several projects per user.** The API allows it; the screens show one.
- **Saved history.** Questions last for the browser tab and are not stored on the server.
- **Follow-up questions.** Each question stands alone, because the backend does not pass earlier ones to the model.
- **Word-by-word answers.** Answers are capped at 200 tokens in `.env.example`, so waiting for the full answer is acceptable at first.
