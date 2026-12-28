# AI Workflow

Running log of the build. Record only what happened; TODO items are left for you.

## Tools used

- Hermes agent (terminal, code execution, browser automation) in this workspace.
- Supabase SQL Editor / JS client for schema, auth, and RLS checks.
- Vitest for the RLS and import suites; ESLint, `tsc --noEmit`, `next build`.
- pnpm/git; the shadcn CLI for the dialog/input/label/alert components.
- Browser automation: opened the dashboard, which redirected to `/login`; I did not enter credentials, so the dialog click-through is yours.
- Vercel: the project was connected/deployed by you; I did not push from this workspace (no GitHub/Vercel credentials here).

## Step 1 — scaffold and deploy

- Generated the Next.js 16 App Router + TypeScript + Tailwind/shadcn scaffold; committed `bb924de`.
- The empty app was deployed to Vercel; later redeploys from `main` were your action.

## Step 2 — migration, auth, login

- Wrote `supabase/migrations/0001_init.sql`: profiles trigger, documents, document_shares, RLS, security definer `share_document()`, grants.
- Added `proxy.ts` (Next 16 middleware rename), login page/actions, server client.
- Committed `a6198c6`.
- Created/confirmed the three Supabase users and disabled public signups (your action); the profiles trigger runs on auth user insert.

## Step 3 — dashboard, editor, autosave

- Dashboard lists, Tiptap editor/toolbar, debounced autosave, version-checked saves.
- Commits `bf937ec`, `90be769` (mid-save fix), `24ba64f` (create errors), `a0eebb4` (server actions), `cb884c2` (build label).
- Document create failed with 42501: `INSERT ... RETURNING` was subject to a SELECT policy that re-read `documents` via a helper. `0004_documents_policies.sql` dropped/recreated the documents policies and added `has_share()` (reads only `document_shares`). You confirmed: "it worked!! i tested the editor and everything is working and saving properly."
- `0002`/`0003` were diagnostics; `0003` was removed; `0005` drops the temporary debug function (not confirmed run in the SQL editor; the app does not use it).
- Committed `099accc` + `2117f2b`; `pnpm test:rls` 8/8 at that point.

## Step 4 — sharing

- Added `shareDocumentAction`/`removeShareAction`, share list/remove UI, and page loads for shares/owner email.
- Added RLS cases: B cannot remove A's share, A removes B's access, B loses access, plus the existing B cannot delete/re-share/change owner. `pnpm test:rls` passed (11 tests at that point).
- The share dialog (step 6) replaced the inline panel.

## Step 5 — import

- `lib/import-file.ts`: 2 MB limit, txt/md/docx, `ImportError` codes, txt escaping/line breaks, `marked`, mammoth with `styleMap: ["u => u"]`, `generateJSON` with StarterKit.
- `createDocumentFromImportAction`; dashboard import UI; unit tests (`tests/import/import.test.ts`, 7).
- Fixed mammoth in jsdom by aliasing the browser build (`vitest.config.mts`, `conditions: ["browser"]`); the test exercises the same ArrayBuffer path as the browser.
- Generated `tests/fixtures/sample.docx` (heading, bullet list, underline) with the `docx` package; committed the fixture, then removed the `docx` dependency/generator. Tiptap 3 StarterKit includes underline, so removed the separate `@tiptap/extension-underline` dependency/usage (avoids duplicate marks).
- Simplified the create action to the single default insert that worked after `0004`.
- Committed `5bd9506`; `pnpm test` 18/18 (11 RLS + 7 import) at that point.

## Step 6 — dialogs, tests, delete, hydration

- Added shadcn dialog/input/label/alert; `ShareDialog` (owner-only, email form, access list, remove, alerts) and `ImportDialog` (formats/2 MB, file picker, errors). Replaced the inline share panel/import UI.
- Added RLS tests: A cannot share with an unknown email; B cannot save with a stale version (0 rows after A edits); A cannot save after B removes A's access (0 rows after the share is deleted); owner can delete a document. The existing B cannot delete/re-share/change owner remains. Final: 15 RLS + 7 import = 22/22.
- Added `DeleteDocumentButton` (warning dialog, destructive action) and `deleteDocumentAction` in the dashboard and document actions (delete where id + owner_id, 0 rows = permission error, revalidate dashboard). Dashboard rows and editor header show it for owners; shared users don't.
- Fixed the hydration mismatch: dashboard dates used `toLocaleString()` (server US vs client local); replaced with a UTC date-only helper (`YYYY-MM-DD`) in both lists.
- Committed `f630281` (dialogs/tests) and `87865c1` (hydration/delete).
- `pnpm lint`, `typecheck`, `build`, and `pnpm test` (22/22) pass.

## Step 7 — deliverables (this step)

- Updated README/ARCHITECTURE; added AI_WORKFLOW.md, SUBMISSION.md, walkthrough.txt, VIDEO_SCRIPT.md.
- Live URL/video URL left as placeholders because they are your deployment/recording links.

## Step 8 — sign-out confirmation
- Replaced the dashboard's direct sign-out form with `SignOutDialog`: a warning dialog with Cancel/confirm; the confirm submits a form action to the existing `signOut` server action, which redirects to `/login`. Added `components/sign-out-dialog.tsx`; `dashboard-view` no longer imports `signOut` directly.
- `pnpm lint`, `typecheck`, `build`, and `pnpm test` 22/22 pass.

## Step 9 — grid background and tab icon
- Added a subtle light-pink grid to the body via a `--grid-line` token and CSS gradients; the login/landing translucent tints let it show through while white cards/lists stay clean. Added `app/icon.svg`: a matcha rounded square with a light-pink H and a pink dot; Next uses it as the tab icon.
- `pnpm lint`, `typecheck`, `build`, and `pnpm test` 22/22 pass.

## Step 10 — dashboard card backgrounds
- Kept document rows white and gave the My documents/Shared with me panel cards and empty states solid white backgrounds so the body grid does not show through. Verified lint/typecheck/build/test 22/22.

## Step 11 — white editor document
- Gave the editor page a white rounded card with a zinc border, matching the dashboard document cards; the body grid now shows only around the document. Verified lint/typecheck/build/test 22/22.

## Step 12 — centered editor document
- Wrapped the white editor card in a full-height flex container (`min-h-screen items-center justify-center`) so the document centers in the viewport; the grid shows around it. Verified lint/typecheck/build/test 22/22.

## Rejected/changed

- `0002`/`0003` diagnostics: kept `0002` (applied), removed `0003`, used `0004` for the real RLS fix.
- A `0006_share_flow.sql` was discussed/drafted but not kept; the repo has no 0006, and the share flow already exists in `0001`.
- Separate Underline extension/dependency: removed; StarterKit includes underline.
- `docx` dev dependency/fixture generator: removed after committing the fixture; the fixture is the test input.
- Inline share panel/import UI: replaced with dialogs per your request.
- `toLocaleString` dashboard dates: replaced with UTC date-only to fix hydration.

## Verification

- `pnpm test:rls` 15/15, `pnpm test:import` 7/7, `pnpm test` 22/22.
- lint/typecheck/build pass.
- RLS tests run against the seeded Supabase project (accounts A/B/C); cleanup deletes the test doc.
- The browser session was logged out; I did not click the share/import/delete dialogs. The actions/RLS are covered by tests; a final click-through is recommended.
- Live deployment: redeployed by you from `main`; the workspace was not pushed.

## Your TODOs (judgments left to you)

- [ ] Fill the live Vercel URL and the walkthrough video URL.
- [ ] Click through the share/import/delete/sign-out dialogs in a logged-in browser.
- [ ] Decide whether the UTC date-only format is acceptable (vs. locale-aware).
- [ ] Confirm the demo-only passwords in the README are appropriate for the assignment.
- [ ] Review the delete UX/placement and dialog copy.