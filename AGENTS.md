# Decide Nepal — Agent Guide

Decide Nepal is a mobile-first opinion, civic discussion, and polling platform localized for Nepal and built for global expansion (*"Every opinion matters." — "Discover. Vote. Discuss. Decide."*).

## Stack & Commands
- **Frontend:** React 18, Vite 5, Tailwind CSS 3 (`darkMode: 'class'`), React Router 6, Lucide icons (`src/`).
- **Backend:** Supabase (`@supabase/supabase-js`) — PostgreSQL, RLS, Auth (email/password + Google Identity Services `signInWithIdToken` with OAuth fallback), and Storage (`avatars`, `poll-media`, `post-media`, `profile-media`, legacy `poll-images`).
- **Hosting & Serverless:** Vercel (`api/poll-og.js`, `api/polls.js`, `api/sitemap.js`, `public/og-default.png`).
- **Scripts (`package.json`):** `npm run dev` | `npm run build` | `npm run preview`.

## Repository Layout
- `src/components/` — Shell (`Layout.jsx`), poll/post cards (`PollCard.jsx`, `PollOptionList.jsx`, `PostCard.jsx`), composer (`PostComposer.jsx`), `ShareModal.jsx`, `ThemeToggle.jsx`, `AvatarUploader.jsx`, `CommentsThread.jsx`, `FollowButton.jsx`, `WhoToFollow.jsx`.
- `src/pages/` — `Home.jsx`, `Discover.jsx`, `Communities.jsx`, `CommunityDetail.jsx`, `CreatePoll.jsx`, `EditPoll.jsx`, `PollDetail.jsx`, `PostDetail.jsx`, `Profile.jsx`, `PublicProfile.jsx`, `Notifications.jsx`, `Settings.jsx`, `AuthPage.jsx`, `AdminModeration.jsx`.
- `src/lib/` — `supabaseClient.js`, `uiPreferences.js`, `pollHelpers.js`, `imageCompression.js` (HTML5 Canvas), `communities.js`, `googleIdentity.js`.
- `supabase/migrations/` — Incremental SQL migrations only.

## Core Product & UX Rules
- Preserve the 3-column desktop layout (left nav, central feed, right sidebar) and dedicated mobile header, drawer, bottom nav, and floating Create Poll CTA.
- Keep polls central: support categories, cities, cover photos, photo-as-option polls, expiration countdowns, community/research modes, reporting/moderation, and share sheets (increment `increment_poll_share_count` only on completed share actions).
- Maintain Light, Dark, and System theme parity without flash on load (`index.html`, `src/lib/uiPreferences.js`, `src/index.css`).
- Use `>=44x44px` tap targets on mobile controls, `tabular-nums` on counts/percentages, visible `role="alert"` errors, and `prefers-reduced-motion` support.
- For UI/UX or mobile polish passes, load `.agents/skills/ui-polish/SKILL.md`.

## Security, Data & Git Guardrails
- **Never touch, stage, or commit `supabase/.temp/`.**
- **Never commit or print secrets.** Only public values (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_GOOGLE_CLIENT_ID`, `VITE_ADMIN_EMAILS`) may use `VITE_`; never add `service_role` or any OAuth Client Secret to client code.
- **Preserve live data:** Never replace Supabase data with mock data or drop/reset existing tables. Keep migrations additive and idempotent.
- **Privacy & Storage RLS:** Never query raw voter `user_id`s on anonymous polls. Keep public storage buckets (`public = true`) free of broad anonymous `SELECT`/listing policies—scope `storage.objects` policies to `TO authenticated` with `(storage.foldername(name))[1] = (select auth.uid())::text`.
- **Clean repo hygiene:** Do not create `ANALYSIS_*`, `FINDING_*`, `REVIEW_*`, or `IMPLEMENTATION_SUMMARY.*` files.
- **Verification:** Run `git status -s && npm run build` (must exit `0`) after code changes and stage only intended files.
