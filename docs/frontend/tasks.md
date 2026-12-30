# Step 2 tasks

The work from [plan.md](plan.md), split into small tasks. The design to follow is [mockup.html](mockup.html).

**Order:** the design first, seen in the browser with sample content. Nothing after Part 2 starts until it is asked for.

- `[x]` done and checked, `[~]` written but not run yet, `[ ]` not started.

| Part | Status |
|---|---|
| 1. Foundation | Done |
| 2. Screens, design only | Done, waiting for review |
| 3. Sign in works | Done, in [its own small tasks](auth-tasks.md) |
| 4. Files work | Adding files works. Trying a failed file again is not checked yet |
| 5. Questions work | Asking works, without sources |
| 6. Backend | Started |

## If you want to change something

| To change | Edit | Leaves alone |
|---|---|---|
| Any colour, light or dark | `web/packages/ui/src/styles/tokens.css` | Every component |
| Fonts, corner roundness, shadows | `web/packages/ui/src/styles/tokens.css` | Every component |
| How one button, field or message looks | That component in `web/packages/ui/src/` | Features and pages |
| Where things sit on a screen | The template in `web/packages/ui/src/templates/` | What is inside it |
| Wording on a screen | The component in that feature's `components/` | Requests and rules |
| What happens on upload or when asking | That feature's `api/` and `model/` | How it looks |
| Which files are accepted, and their size | `web/features/files/src/model/rules.ts`, with `FILE_MAX_SIZE` and nginx | How it looks |
| Which features share a page | `web/apps/web/app/` | The features |

`/design` shows every shared component in both modes while developing. Open it to see the effect of a change in one place.

## Part 1. Foundation

- [x] 1.1 Create `web/` with pnpm workspaces, Turborepo, TypeScript and ESLint
- [x] 1.2 Reject imports between features
- [x] 1.3 Colours, type, shape and file colours as tokens, light and dark
- [x] 1.4 Shared atoms, molecules and templates, shown on `/design`
- [x] 1.5 Light or dark follows the system until the user chooses

## Part 2. Screens, design only

Buttons move between screens. Nothing is checked, sent or saved.

- [x] 2.1 Sign in: `/sign-in`
- [x] 2.2 Create account: `/create-account`
- [x] 2.3 The pages and answer picture beside the form
- [x] 2.4 Account area, with a menu on phones
- [x] 2.5 No files yet. Now `/` shows it to a user without files
- [x] 2.6 File list with ready, reading and failed files
- [x] 2.7 Conversation, with citations in the colour of their file
- [x] 2.8 Page viewer with the cited passage highlighted
- [x] 2.9 Question box, and "Looking through your files"
- [x] 2.10 Phone: files from the header, page as a sheet
- [ ] 2.11 Changes after review

## Part 3. Sign in works

- [x] 3.1 Check the fields and show each problem under its field
- [x] 3.2 Create account, sign in and sign out. Also the email code, forgot password and new password
- [x] 3.3 Send visitors without a session to sign in, and back afterwards

## Part 4. Files work

- [x] 4.1 Choose or drop files, check type and size, then upload
- [x] 4.2 Follow a file while it is being read, with a percentage while it is made searchable
- [~] 4.3 Try a failed file again
- [ ] 4.4 Delete a file, with a dialog
- [ ] 4.5 Show the real PDF page

## Part 5. Questions work

- [x] 5.1 Send a question, and try it again if it fails
- [ ] 5.2 Turn the sources in an answer into citations
- [ ] 5.3 Highlight the cited passage on the real page
- [ ] 5.4 Tell "nothing found" apart from a failure
- [ ] 5.5 Keep the questions after a reload

## Part 6. Backend

What the API needs is listed in [plan.md](plan.md#what-the-backend-needs). Two things found later:

- [x] 6.1 Pin `*.sh` to Unix line endings in `.gitattributes`. On Windows, Git converts `docker/minirag/entrypoint.sh` and FastAPI cannot start in Docker
- [ ] 6.2 On the first start with an empty database, four workers create the `vector` extension at once and some crash and restart
- [x] 6.3 For files on the website: list a user's files, process and index one file, no empty chunks, a clear reason for a file that can not be read
- [x] 6.4 nginx accepts files up to 50 MB
