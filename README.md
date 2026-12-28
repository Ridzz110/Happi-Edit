# Happy Edit

A lightweight collaborative document editor: Next.js (App Router, TypeScript), Tailwind, Tiptap, Supabase (Postgres + Auth), and Vercel.

## Status

Working: email/password login, dashboard with My documents / Shared with me, Tiptap editor with the toolbar, debounced autosave with version checks, and sharing (share by email, list access, remove access).

Not yet: .txt/.md/.docx import, the remaining error states, and import unit tests.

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

The test creates and deletes its own document and skips when the env file is missing.

## Local development

Requires Node 20+ and pnpm.

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000.

## Environment

Copy `.env.example` to `.env.local` and fill in the Supabase URL and publishable key once the Supabase project exists (see `ARCHITECTURE.md`). `.env.local` is gitignored.

## Scripts

- `pnpm dev` — development server
- `pnpm build` — production build
- `pnpm lint` — ESLint
- `pnpm typecheck` — TypeScript check

## Deployment

Vercel (Hobby). Environment variables are set in the Vercel project; the browser talks to Supabase with the publishable key only.