# Fixes in this version (from two independent code reviews + my own test run)

Verified = reproduced and re-tested after the fix (PGlite for SQL, Chromium + mocked Supabase for the UI).

## Critical / high
- **Folders impossible (RLS recursion)**: `folders_own` queried `folders`. Fixed with composite foreign keys (009, supplied by review) and simple `user_id = auth.uid()` policies; the fixed policies are also folded into 007 so a re-run cannot bring the bug back. Verified.
- **Reader layout runaway on mixed-size PDFs** (zoom reached millions of %): grid columns are now `minmax(0,1fr)`, fit scale clamped. Verified (205%, wide pages scroll sideways).
- **Zoom lost your place / saved wrong page**: scroll anchor keeps the same spot across zoom, fit mode, resize and page-size updates. Verified.
- **Deletes could strand storage objects**: DB-first deletes; trigger-filled `storage_gc` queue captures cascades and files added from other devices; client drains it. Verified.
- **Every deploy reloaded open tabs** (killed uploads): PWA now uses prompt-style updates with a "Refresh now" banner that waits for uploads.
- **Only `files` was paged** (1000-row API cap): every table is paged.
- **Load failures were invisible**: error state with retry; no more "location no longer exists" on a failed load. Verified.
- **pdf.js modern build breaks on older phones** (`Promise.withResolvers`): switched to the legacy build + worker.

## Medium / low
- Upload cancel-then-retry uploaded twice (run tokens). Verified. `beforeunload` guard and abort on sign-out.
- Magic-byte validation; `image/jpg`, empty and octet-stream types handled by extension; real MIME sent to Storage. Verified (HTML named .pdf rejected).
- Jump-to-page landing wrong on mixed sizes: real page sizes preloaded in the background + anchor. Verified.
- Last page never reachable; Ctrl/Cmd/Alt shortcuts hijacked browser zoom/back; keydown re-bound each render; loader leaked workers when leaving mid-load; two progress writes per open; duplicate observers; search scan not cancelled.
- Canvas capped at 16M pixels (iOS blank pages); signed URL TTL 6h for long reading sessions.
- Signup failed for long names/emails (clamped in trigger and form).
- Cycle trigger: per-user advisory lock, `UNION`, subtree height counted. Moves cannot cross subjects inconsistently (composite FKs). `move_folder` errors for missing/foreign folders. Verified.
- Storage policies reject `..` paths; trigger-only functions no longer callable by `anon`; migrations re-runnable; extra indexes.
- Realtime: resync on tab focus/online; reload merges by timestamp instead of replacing; timestamps compared as dates.
- UI: safe-area top bar, opaque overlays over the scenic background, toasts moved to the top (no overlap with uploads), 320px overflow, Dropdown arrow-key navigation and focus return, Modal Escape, MoveModal/confirm dialog stale state, error toasts assertive, error boundary, setup screen when env is missing, avatar updates after rename, deep-link rewrite file + basic security headers, removed unused offline.html.
- Upload progress no longer re-renders the whole library (separate context, stable API).

## Still open (recommended next)
Trash/undo + purge, per-user storage quota (read real sizes from `storage.objects`), account deletion Edge Function, TUS resumable uploads, stored thumbnails, pgTAP/Vitest/Playwright in CI, Sentry, PDF bookmarks/outline, notes, tags, offline downloads, pinch-zoom, light mode, and JEE features (chapter tags, PYQ metadata, revision tracking).
Untested against live services: Realtime delete events, Safari/iOS behaviour, real Supabase Storage endpoints.
