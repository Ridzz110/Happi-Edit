# Project: lightweight collaborative document editor

You are building a take-home assignment for an AI-Native Full Stack Developer role. The timebox is 4-6 hours in total, so a small app that works end to end beats a broad, half-finished one. If `assignment.md` is in this folder, read it first.

## Stack (free tiers only)
- Next.js (App Router, TypeScript), Tailwind, shadcn/ui
- Tiptap with StarterKit (open-source extensions only, no paid Tiptap features)
- Supabase: Postgres, Auth, `@supabase/ssr`
- `mammoth` for .docx, `marked` for .md
- Vitest, Vercel Hobby

Check current official docs before using an API you are unsure of, especially Next.js, Supabase and Tiptap.

## Features
1. Email and password login. No signup page; accounts are seeded by hand.
2. Dashboard with separate "My documents" and "Shared with me" lists.
3. Create, rename, edit and reopen documents.
4. Toolbar: bold, italic, underline, H1-H3, bulleted and numbered lists, with active states.
5. Autosave, debounced about 1s, with a visible Saving / Saved / Error status.
6. Owner can share by email, see who has access and remove it. Shared users can edit but cannot delete or re-share.
7. Import .txt, .md or .docx (max 2 MB) as a new document. State these limits in the UI.
8. Clear messages for bad file type, oversized file, unreadable file, unknown share email, save failure and no access.

Out of scope: real-time editing, comments, version history, viewer/editor roles, attachments, images, tables.

## Design
- The browser talks to Supabase with the publishable key. Row-level security (RLS) is the access control; hiding buttons is not enough.
- Store Tiptap JSON in `documents.content` (jsonb). Never store or render raw HTML.
- Parse imports in the browser: file -> HTML -> Tiptap `generateJSON`. Escape .txt content and keep its line breaks. For mammoth pass `styleMap: ["u => u"]`, or underlines are lost.
- Saves update `where id = ? and version = ?` and set `version + 1`. Zero rows returned means a stale copy or lost access: keep the user's text on screen and ask them to reload. Never run two saves at once, or a user will conflict with themselves. Rename goes through the same save queue.

## Schema (`supabase/migrations/0001_init.sql`)
Tables:
- `profiles(id uuid pk -> auth.users on delete cascade, email text unique not null)`, filled by a trigger on `auth.users`
- `documents(id uuid pk default gen_random_uuid(), owner_id uuid not null default auth.uid() -> profiles, title text not null default 'Untitled' check length 1-200, content jsonb not null default an empty Tiptap doc, version int not null default 1, updated_at timestamptz not null default now())`
- `document_shares(document_id -> documents on delete cascade, user_id -> profiles on delete cascade, primary key of both)`

Security requirements:
- Enable RLS on all three tables.
- Documents: owner and shared users can select and update; only the owner can delete; inserts must have `owner_id = auth.uid()`.
- Shares: the recipient and the owner can read; only the owner can delete; rows are created only by a `share_document(doc_id, email)` function that checks ownership.
- Use `security definer` functions with `set search_path = ''` for cross-table checks, to avoid recursive policies.
- Revoke default privileges from `anon` and `authenticated`, then grant only what is needed. Users may update only `title`, `content`, `version`, `updated_at`. Revoke function execution from `public` and `anon`.
- Signed-in users may read profiles (demo tradeoff; record it in the architecture note).

## Tests
- Integration test against Supabase using seeded accounts A, B and C: B cannot read A's document; after sharing, B can read and edit it; B cannot delete it, re-share it or change its owner; C still cannot read it. Clean up test data.
- Unit tests for import: headings, lists and underline survive; bad files are rejected.

## Work order
1. Scaffold and deploy an empty app to Vercel
2. Migration, auth, login
3. Dashboard, editor, autosave
4. Sharing
5. Import
6. Tests and error states
7. Deliverables

After each step, run the type check, lint, tests and build, commit, and tell me what works and what doesn't. Then wait for my go-ahead. If time runs short, cut polish before access control, persistence or tests.

## What you must ask me to do
Give me exact steps, then wait:
- Create the Supabase project, run the migration, disable public signups and create three confirmed users (run the migration first so profiles are created).
- Log in to GitHub and Vercel and set environment variables.

## Rules
- Keep secrets in `.env.local`, gitignored, with a `.env.example`. Never commit keys or put a secret or service-role key in client code. Do not ask me to paste secrets into the chat.
- Never claim something works unless you ran it. Do not weaken RLS or a test to make it pass.
- Ask before destructive commands or adding a paid service.

## Deliverables
- `README.md`: setup, run and test steps, live URL, test accounts (demo-only passwords), supported file types, what works, what is incomplete, what comes next with 2-4 more hours
- `ARCHITECTURE.md`: priorities and tradeoffs
- `AI_WORKFLOW.md`: keep a running log during the build of tools used, what was generated, what was changed or rejected and how it was verified. Record only what happened; leave my own judgments as TODOs for me.
- `SUBMISSION.md`: exact list of included files
- `walkthrough.txt`: placeholder for my video URL
- A 3-5 minute video script covering the main flow, what works, what was cut, key decisions and AI use

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
