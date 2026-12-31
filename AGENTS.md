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

<!-- ASTRYX:START -->
Astryx v0.7.36 · 180 components
CLI: run every command as `npx astryx <cmd>` (shown below as `astryx ...`).

SETUP (once, in app entry e.g. main.tsx) — without these, components render unstyled:
  import "@astryxdesign/core/reset.css";
  import "@astryxdesign/core/astryx.css";
  reset.css makes the page follow the OS light/dark setting. Existing app whose own colors don't follow it (no light-dark() or prefers-color-scheme): add :where(html:not([data-theme])) { color-scheme: light } after the imports, plus .dark { color-scheme: dark } if it puts .dark on <html>. A <Theme> doesn't change the app's own colors.

WORKFLOW — start every page from a template, never from scratch:
1. `astryx build "<idea>"` — names the template to scaffold from and the parts it lacks.
2. `astryx template <name> <path>` — scaffold it; keep its frame, gap and padding; replace the content.
3. `astryx component <Name>` to read props before using one; `astryx template <Block>` prints a block example to read for a part it lacks. Astryx names differ from other libraries: buttons, badges, tokens and tabs take their text in `label` (Text, Heading and Link take children), booleans start with `is` or `has` (`isOpen`, `isDisabled`), and every input takes `value` and `onChange`.
Changing an existing page? Keep it: skip step 2 and add components inside its sections; read a block example when it helps.
Before you deliver a build, run `astryx doctor --built <dir>`; don't deliver it if it fails.
When asked to share a page as one file, run `astryx experimental export <page.tsx>`: the file opens anywhere and its controls work; `--reverse` gets the source back.

RULES:
- No <div> — components handle all layout and spacing.
- Read `astryx docs layout` before changing a template's frame.
- Dense data = rows (Table, List/Item), not Card-wrapped lists. Badge = counts only.
- Style with component props first, then Tailwind utilities backed by tokens. No raw hex/px.
- Palettes and custom colors go through the theme, never :root overrides; so does a denser or roomier app, never gap and padding changes page by page. A change to one kind of part (the sidebar, its selected item, the gaps in a form) is a theme change too, not props on one page. Run `astryx theme add <slug>` to import; in code, extend an imported theme to customize it; `theme eject <slug>` only forks source. See `astryx docs theme`.
- SELF-CHECK: re-read the file; replace any style={{…}}, raw <div>/<span>, imported .css/@apply, or hardcoded/arbitrary value (bg-[#fff], p-[13px]) with the component or a token-backed utility.

`astryx help` lists every command. Key ones beyond the workflow:
  search "<query>"   find any component / hook / doc / template
  discover <words>   integrations you could add
  docs <topic>       getting-started, principles, tokens, theme … (`astryx docs` lists all)
  docs cli           commands and API reference
  docs authoring     build an integration package, and every field it holds
  upgrade --from <old version> --apply   run after a dependency bump
To remove this block, run `astryx init --remove-agents`, which removes it from the agent files at the project root and in the folder you run it in; from any other file it leaves, delete everything from ASTRYX:START to ASTRYX:END.
<!-- ASTRYX:END -->
