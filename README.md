# Archive: a personal digital study library

React + Vite + Supabase (Auth, Postgres, Storage, Realtime) + PDF.js, installable as a PWA.
Physics, Chemistry and Mathematics are created for every new account; everything else is user-defined.

## 1. Set up Supabase

1. Create a project at supabase.com.
2. Open **SQL Editor** and run the files in `supabase/migrations/` in order (001 to 010), or use the Supabase CLI (`supabase db push`).
   - 008 creates the private `library-files` bucket and enables Realtime. 009 adds composite foreign keys (ownership + same-subject integrity). 010 adds the storage clean-up queue and hardening.
   - 009 renames constraints, so run it once. The others can be re-run safely.
3. **Authentication > URL Configuration**: add your site URL (for example `http://localhost:5173` and your deployed URL) and add `<site>/reset-password` to the redirect URLs.
4. Optional: **Authentication > Providers > Email**: turn "Confirm email" off for faster testing.
5. Copy **Project URL** and the **anon public** key from Project Settings > API.

## 2. Run locally

```bash
cp .env.example .env     # fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm install
npm run dev              # http://localhost:5173
```

Only the anon key is used in the browser. Never put the service-role key in this project.

## 3. Deploy

`npm run build` outputs `dist/`. Deploy to Vercel, Netlify or Cloudflare Pages with the two env vars set and an SPA fallback to `index.html`
(Vercel: add `vercel.json` with `{"rewrites":[{"source":"/(.*)","destination":"/index.html"}]}`). PWA install requires HTTPS.

## Background image

- The sign-in, sign-up and reset pages always use `public/bg/auth-bg.webp`.
- **Settings > Appearance > Scenic background in the app** shows the same image behind the main app. It is **off by default** and stored per device.
- Replace the image by overwriting `public/bg/auth-bg.webp` (keep it under about 200 KB).

## How it works

- `src/services`: Supabase access (auth, library CRUD, signed URLs, XHR uploads with progress).
- `src/app/providers/LibraryProvider.jsx`: single store for subjects, folders, files, favourites and progress, with all mutations.
- `src/hooks/useRealtimeSync.js`: one scoped Realtime channel per user; upserts are idempotent by id and ignore older versions.
- Uploads: object first, metadata second; if the insert fails the object is removed. Deletes go database-first; a trigger queues every removed file's object (including cascades) in `storage_gc`, and the client drains the queue.
- PDF reader: PDF.js loaded lazily; only pages near the viewport are rendered and canvases of distant pages are released.
- Security: RLS on every table (`007`), ownership checks on subject/parent/file references, storage policies requiring the first path segment to equal `auth.uid()`, no public URLs.
- PWA: app shell and static assets are precached. Supabase traffic and private documents are never cached by the service worker. Updates are applied when you click "Refresh now" (never mid-upload).

## Known limits (be aware before relying on it)

- Verified: all migrations run on a real Postgres engine (PGlite) with 22 RLS/trigger checks, and the UI was driven in Chromium against a **mocked** Supabase (17 checks: reader, uploads, error states). **Not** verified against a live Supabase project, real Realtime, Safari/iOS or a phone. Run the acceptance checklist with two accounts and two browsers.
- Realtime DELETE events may not arrive under RLS; the app also resyncs when the tab becomes visible and when the network returns.
- Image "thumbnails" load the original file (Supabase image transforms are Pro-only). Generating small thumbnails at upload is the next improvement.
- Offline: shell loads and an offline banner appears; there is no offline edit queue or offline downloads. Writes fail with a clear message.
- Uploads are one request per file (up to 50 MB), not resumable TUS.
- No trash/undo, per-user quota, or account-deletion Edge Function yet (see FIXES.md roadmap).
- Light mode, accent preferences and manual folder reordering are not implemented. Subjects can be reordered.
- PDF pinch-zoom uses buttons/keys; search highlights whole text runs, not single words.
