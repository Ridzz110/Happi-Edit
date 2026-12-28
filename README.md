# Happy Edit

A lightweight collaborative document editor: Next.js (App Router, TypeScript), Tailwind, Tiptap, Supabase (Postgres + Auth), and Vercel.

## Status

Working: email/password login, dashboard with My documents / Shared with me, Tiptap editor with the toolbar, debounced autosave with version checks, sharing (share by email, list access, remove access), import (.txt/.md/.docx up to 2 MB, parsed in the browser and stored as Tiptap JSON), owner-only deletion from the dashboard rows and editor header with a confirmation dialog, and shadcn dialogs for share/import/delete.

Not yet: a final logged-in click-through of the dialogs (the actions and RLS are covered by tests), the live Vercel URL and video URL placeholders, and any final manual polish.

## Test accounts (demo-only)

Seeded by hand; there is no signup. These passwords are demo-only and should not be reused.

| Role | Email | Password |
| --- | --- | --- |
| A — owner | `user1@gmail.com` | `zxcv1[]` |
| B — editor | `userb@gmail.com` | `zxcv2[]` |
| C — stranger | `userc@gmail.com` | `zxcv3[]` |

Use A to create/share/delete, B to open a shared document and edit it, and C to verify no access.

## Testing

`pnpm test:rls` runs the RLS access test with seeded accounts A, B and C. Create a gitignored `.env.test.local` next to the project:

```text
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
TEST_A_EMAIL=
TEST_A_PASSWORD=
TEST_B_EMAIL=
TEST_B_PASSWORD=
TEST_C_EMAIL=
TEST_C_PASSWORD=
```

The test creates and deletes its own document and skips when the env file is missing. It uses the accounts above.

`pnpm test:import` runs the import unit tests: `.txt` line breaks/escaping, markdown headings/lists, `.docx` headings/lists/underline (using `tests/fixtures/sample.docx`), and rejection of unsupported, oversized, empty/unreadable files. `pnpm test` runs both suites (21 tests currently: 14 RLS + 7 import).

## Local development

Requires Node 20+ and pnpm.

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000.

## Import

**Supported:** `.txt`, `.md`, `.docx`; maximum 2 MB per file. The dashboard's **Import file** button opens a dialog that lists the supported formats and the 2 MB limit. Files are parsed in the browser:

- `.txt` is HTML-escaped and split into one paragraph per line, preserving line breaks and blank lines.
- `.md` is parsed with `marked`.
- `.docx` is converted with `mammoth` using `styleMap: ["u => u"]` so underlines survive.

All three become Tiptap JSON via `generateJSON` and are stored in `documents.content` as JSON, never HTML. The title is the filename without its extension (fallback "Untitled"). Unsupported types, files over 2 MB, empty/unreadable files, and files with no readable content show a clear error and do not create a document.

## Environment

Copy `.env.example` to `.env.local` and fill in the Supabase URL and publishable key once the Supabase project exists (see `ARCHITECTURE.md`). `.env.local` is gitignored.

## Scripts

- `pnpm dev` — development server
- `pnpm build` — production build
- `pnpm lint` — ESLint
- `pnpm typecheck` — TypeScript check
- `pnpm test` — RLS + import tests
- `pnpm test:import` — import unit tests
- `pnpm test:rls` — RLS access test (needs `.env.test.local`)

## Live deployment

Live URL: `<add your Vercel production URL here>`

Vercel (Hobby). Environment variables are set in the Vercel project; the browser talks to Supabase with the publishable key only. The source repo is `Ridzz110/Happi-Edit`.

## What comes next (2–4 hours)

- Real-time collaboration (presence/cursors) with Supabase Realtime or a WebSocket provider.
- Version history/restore and export to PDF or Markdown.
- Playwright browser tests for the share/import/delete dialogs and error states, plus an accessibility/responsive pass.