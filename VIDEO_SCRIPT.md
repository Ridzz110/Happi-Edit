# Walkthrough video script (3–5 minutes)

Live URL: `<add your Vercel production URL here>`
Demo accounts: A owner `user1@gmail.com` / `zxcv1[]`; B editor `userb@gmail.com` / `zxcv2[]`; C stranger `userc@gmail.com` / `zxcv3[]`.

## 0:00–0:25 — Intro

[Screen: app landing/login] "Hi, this is Happy Edit, a lightweight collaborative document editor built with Next.js, Supabase, and Tiptap. The page uses a subtle grid background and a custom tab icon. I'll show the main flow, what works end to end, what I deliberately deprioritized, and the key decisions."

## 0:25–1:30 — Main flow

[Screen: log in as A] "Log in as account A. On the dashboard, click New document, rename it, and type a few lines. Watch the save status: Saving, then Saved. Use the toolbar for bold, italic, underline, H1–H3, and bullet/numbered lists, then reopen the document to confirm the content and formatting persisted."

[Screen: Share dialog] "Open Share, enter B's email, and share. The dialog shows the access list. Sign in as B in another browser or private window, open the document, and edit it. Then return as A and remove B's access; B's next open should show no access. There is no real-time sync, so B refreshes or reopens."

## 1:30–2:30 — Import

[Screen: dashboard Import file dialog] "The Import dialog lists .txt, .md, and .docx and the 2 MB limit before I choose a file. Import a .txt with multiple lines and HTML special characters, a .md with a heading and list, and the .docx fixture with a heading, bullet list, and underline. Open each imported document and check the content and structure."

[Screen: bad file] "Then try a .pdf and a file over 2 MB to show the clear rejection messages; nothing is created."

## 2:30–3:15 — Delete

[Screen: dashboard row] "From the dashboard, delete one of A's documents with the trash/Delete button. The warning dialog names the document and says shares are removed and the action cannot be undone; confirm and the row disappears."

[Screen: editor header] "In the editor, owners see Delete; shared users do not. The action re-checks ownership, and RLS still enforces owner-only deletion. If B tried to delete or re-share, the database would reject it."

## 3:15–4:00 — What works / what was cut

"Working end to end: login, create/rename/edit/reopen, autosave with Saving/Saved/Error, share by email with an access list and removal, import .txt/.md/.docx up to 2 MB, owner-only delete with confirmation, sign out with a warning dialog, and the A/B/C RLS tests. Deliberately out of scope: real-time collaboration, comments, version history, attachments, images, tables, and viewer/editor roles. The dialogs are covered by the RLS and import unit tests; a final logged-in click-through is the remaining manual check."

## 4:00–4:40 — Key decisions

"RLS is the access control, not hidden buttons. `share_document` is a security definer function and the only path that creates shares. Saves are version-checked; a stale save returns an error and keeps the user's text on screen. Imports parse in the browser to Tiptap JSON; raw HTML is never stored or rendered. The 2 MB/format limits are stated in the UI. Delete is owner-only with a confirmation. Dashboard dates are UTC date-only to avoid a hydration mismatch. Tests: 15 RLS cases and 7 import cases."

## 4:40–5:00 — AI use and close

"AI helped with scaffolding, boilerplate, tests, and diagnosing the RLS/insert issue. I rejected the helper-based SELECT policy in favor of a direct owner check plus a shares-only helper, removed the separate Underline dependency because StarterKit includes underline, and removed the docx generator after committing the fixture. I verified with lint, typecheck, build, and the full test suite. The live deployment is redeployed from main. Thanks."