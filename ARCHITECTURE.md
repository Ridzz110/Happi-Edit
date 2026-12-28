# Architecture

## Priorities

1. Correct access control through RLS, not hidden UI.
2. Durable saves with conflict detection; the user's text is never dropped silently.
3. A small end-to-end app over a broad half-finished one.
4. Clear error messages for every expected failure.

## Stack

Next.js App Router + TypeScript, Tailwind/shadcn, Tiptap (StarterKit, which includes underline), Supabase Postgres/Auth with `@supabase/ssr`, Vitest, Vercel Hobby.

## Access model

- `profiles`: one row per auth user. Any signed-in user can read profiles — a demo tradeoff needed to resolve an email to an account for sharing. Recorded here rather than hidden.
- `documents`: owner and shared users can select and update; only the owner can delete; inserts must set `owner_id = auth.uid()`. The update grant is column-level (`title`, `content`, `version`, `updated_at`), so `owner_id` cannot be changed through the API.
- `document_shares`: the recipient and the owner can read; only the owner can delete. There is no insert policy — rows are created only by `share_document()`.
- `share_document(doc_id, email)` is `security definer` with `set search_path = ''`. It resolves the email, checks the caller owns the document, and inserts the share. It is the only path that creates shares. Execution is revoked from `public`/`anon`.
- Shared users can edit content/title/version but cannot delete, re-share, or change the owner; RLS and the column grants enforce this. The UI hides the share controls for non-owners, but the database rejects the operations anyway.
- The owner removes access by deleting the share row through the owner-only delete policy. The server action returns a clear error when the caller is not the owner.
- Deletion is owner-only. The dashboard rows and editor header show a delete control for owned documents; shared users see no control. The server action deletes `where id = ? and owner_id = ?`, treats zero rows as a permission error, and revalidates the dashboard; RLS's owner-only delete policy remains the enforcement.

## Why the documents policies look like this

`INSERT ... RETURNING` is subject to the SELECT policy. The first SELECT policy used `can_read_document()`, which re-reads `documents` from inside a helper; the new row could be invisible to that helper, so the returning select failed with 42501. The current SELECT policy checks `owner_id = auth.uid()` directly and uses `has_share()` for shared users; `has_share()` reads only `document_shares`, not `documents`, so the new row is visible.

## Deletion

Only the owner can delete. The UI exposes a confirmation dialog on the dashboard rows (owned documents) and the editor header (owner only); shared users get no control. The server action re-checks the session and owner, deletes with `id + owner_id`, and returns a clear error when zero rows are affected. `revalidatePath("/dashboard")` refreshes the list. The dialog names the document, states that shares are removed and the action cannot be undone, and uses a destructive Delete button.

## UI and dialogs

Share, import, and delete use shadcn Dialog components. The share dialog is owner-only: email form, access list, remove actions, and success/error alerts. The import dialog lists the supported formats and the 2 MB limit before a file is chosen, then parses and inserts. The delete dialog is a shared confirmation component used by the dashboard rows and editor header. Dashboard dates are UTC date-only so the server and client render the same string (hydration). Sign out opens a warning dialog with Cancel/confirm; the confirm submits the existing `signOut` server action, which redirects to `/login`. The app uses a subtle light-pink grid background and a custom matcha/pink H favicon. Dashboard panel cards and document rows are solid white so the grid does not show through. The editor document is a white card matching the dashboard document cards.

## Import

Files are parsed in the browser and stored as Tiptap JSON. `.txt` is escaped and split into paragraphs per line; `.md` uses `marked`; `.docx` uses `mammoth.convertToHtml` with `styleMap: ["u => u"]` so underlines survive. The browser build accepts an `ArrayBuffer`, and the unit test aliases that build so the test exercises the same path. `generateJSON` with StarterKit produces the document JSON, which the server action validates (`type: "doc"` and a content array) before inserting with the session user as owner. Unsupported, oversized, empty/unreadable, and content-free files fail before any insert. Titles come from the filename. The import dialog shows the supported formats and the 2 MB limit before the file picker.

## Saving

- Tiptap JSON is stored in `documents.content` (jsonb). Raw HTML is never stored or rendered.
- A save sends `version`, updates `where id = ? and version = ?`, and increments. Zero rows means a stale copy or lost access; the editor keeps the text on screen and asks the user to reload.
- Only one save runs at a time; rename goes through the same save queue.

## Concurrency and lost access

If a sharer's page is open when the owner removes their access, the next save still uses the old version, but the RLS update policy no longer allows the row, so it matches zero rows. The editor keeps the text on screen, shows the lost-access/reload message, and stops autosaving until reload. Saves committed before the removal remain; removal is not retroactive. An in-flight save racing the removal is ordered by the database: commit before the delete succeeds; after it, zero rows. The RLS test `A cannot save after B removes A's access` proves the zero-row outcome.

## Tradeoffs and limits

- Any signed-in user can read any profile (demo tradeoff).
- No viewer/editor roles; shared users can edit and cannot delete.
- No real-time collaboration, comments, version history, attachments, images, or tables.
- Import is browser-side (mammoth/marked/`generateJSON`); limits are shown in the UI.
- Dashboard dates are UTC date-only (no locale/time) so server and client render identically; this avoids a hydration mismatch.
- Accounts are seeded by hand; there is no signup.

## Tests

- `tests/rls/access.test.ts`: A/B/C access, sharing, editing by a recipient, blocked delete/re-share/owner change, share removal, unknown share email, stale-version save, A cannot save after B removes access, owner delete, and cleanup (15 cases).
- `tests/import/import.test.ts`: `.txt` line breaks/escaping, markdown headings/lists, a real `.docx` fixture (headings/lists/underline), and rejection of unsupported, oversized, empty/unreadable files (7 cases).