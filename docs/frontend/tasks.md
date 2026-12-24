# Step 2 tasks

The work from [plan.md](plan.md), split into small tasks. The design to follow is [mockup.html](mockup.html).

**Order:** the design first, seen in the browser with sample content. Nothing after Part 2 starts until it is asked for.

- `[x]` done and checked, `[ ]` not started.

| Part | Status |
|---|---|
| 1. Foundation | Done |
| 2. Screens, design only | Done, waiting for review |
| 3. Sign in works | Not started |
| 4. Files work | Not started |
| 5. Questions work | Not started |
| 6. Backend | Not started |

## If you want to change something

| To change | Edit | Leaves alone |
|---|---|---|
| Any colour, light or dark | `web/packages/ui/src/styles/tokens.css` | Every component |
| Fonts, corner roundness, shadows | `web/packages/ui/src/styles/tokens.css` | Every component |
| How one button, field or message looks | That component in `web/packages/ui/src/` | Features and pages |
| Where things sit on a screen | The template in `web/packages/ui/src/templates/` | What is inside it |
| Wording on a screen | The component in that feature's `components/` | Requests and rules |
| The sample files, questions and pages | `web/apps/web/sample/` | Every component |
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
- [x] 2.5 No files yet: `/no-files`
- [x] 2.6 File list with ready, reading and failed files
- [x] 2.7 Conversation, with citations in the colour of their file
- [x] 2.8 Page viewer with the cited passage highlighted
- [x] 2.9 Question box, and "Looking through your files"
- [x] 2.10 Phone: files from the header, page as a sheet
- [ ] 2.11 Changes after review

## Part 3. Sign in works

- [ ] 3.1 Check the fields and show each problem under its field
- [ ] 3.2 Create account, sign in and sign out
- [ ] 3.3 Send visitors without a session to sign in, and back afterwards

## Part 4. Files work

- [ ] 4.1 Check type and size, then upload with progress
- [ ] 4.2 Follow a file while it is being read
- [ ] 4.3 Retry and delete, with a delete dialog
- [ ] 4.4 Show the real PDF page

## Part 5. Questions work

- [ ] 5.1 Send a question, and keep it if sending fails
- [ ] 5.2 Turn the sources in an answer into citations
- [ ] 5.3 Highlight the cited passage on the real page
- [ ] 5.4 "Nothing found" and failed states

## Part 6. Backend

What the API needs is listed in [plan.md](plan.md#what-the-backend-needs). Two things found later:

- [ ] 6.1 Pin `*.sh` to Unix line endings in `.gitattributes`. On Windows, Git converts `docker/minirag/entrypoint.sh` and FastAPI cannot start in Docker
- [ ] 6.2 On the first start with an empty database, four workers create the `vector` extension at once and some crash and restart
