# Submission

Live URL: `<add your Vercel production URL here>`
Walkthrough video: `<add your unlisted Loom/YouTube URL here>`

Demo accounts (demo-only): A owner `user1@gmail.com` / `zxcv1[]`; B editor `userb@gmail.com` / `zxcv2[]`; C stranger `userc@gmail.com` / `zxcv3[]`.

## Included files

### Source

- `app/dashboard/actions.ts`
- `app/dashboard/page.tsx`
- `app/documents/[id]/actions.ts`
- `app/documents/[id]/page.tsx`
- `app/globals.css`
- `app/icon.svg`
- `app/layout.tsx`
- `app/login/actions.ts`
- `app/login/page.tsx`
- `app/page.tsx`
- `components/dashboard-view.tsx`
- `components/delete-document-button.tsx`
- `components/document-editor.tsx`
- `components/import-dialog.tsx`
- `components/share-dialog.tsx`
- `components/sign-out-dialog.tsx`
- `components/ui/alert.tsx`
- `components/ui/button.tsx`
- `components/ui/dialog.tsx`
- `components/ui/input.tsx`
- `components/ui/label.tsx`
- `lib/import-file.ts`
- `lib/supabase/server.ts`
- `lib/utils.ts`
- `proxy.ts`

### Config/tooling

- `components.json`
- `eslint.config.mjs`
- `next.config.ts`
- `package.json`
- `pnpm-lock.yaml`
- `tsconfig.json`
- `vitest.config.mts`
- `.env.example`
- `.gitignore`

### Database/migrations

- `supabase/migrations/0001_init.sql`
- `supabase/migrations/0002_fix_document_insert.sql`
- `supabase/migrations/0004_documents_policies.sql`
- `supabase/migrations/0005_drop_debug_function.sql`

### Tests/fixture

- `tests/fixtures/sample.docx`
- `tests/import/import.test.ts`
- `tests/rls/access.test.ts`

### Documentation

- `README.md`
- `ARCHITECTURE.md`
- `AI_WORKFLOW.md`
- `SUBMISSION.md`
- `VIDEO_SCRIPT.md`
- `walkthrough.txt`

## Not included

- `.env.local`, `.env.test.local` (local secrets; gitignored)
- `node_modules/`, `.next/`, `tsconfig.tsbuildinfo`, `.git/`
- `assignment.md`, `AGENTS.md` (assignment briefs, not deliverables)

## How to review

- Open the live URL and log in with the demo accounts above.
- Locally: `pnpm install`, copy `.env.example` to `.env.local`, then `pnpm dev`.
- `pnpm test` needs `.env.test.local` with the Supabase URL/key and the three accounts for the RLS suite; `pnpm test:import` needs no env file.
- The full suite is 22 tests (15 RLS + 7 import).

Upload these files to your Google Drive folder along with the live URL and video URL.