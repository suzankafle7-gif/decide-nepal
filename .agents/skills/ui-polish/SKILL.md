---
name: ui-polish
description: Run targeted UI/UX, theme parity, accessibility, and mobile responsiveness polish passes on Decide Nepal without altering auth, database schemas, or live Supabase data.
---

# Decide Nepal — UI/UX & Mobile Polish Skill

Use this skill for visual refinement, responsive layout fixes, dark-mode audits, interaction polish, and accessibility passes across `src/`.

## 1. Non-Negotiable Boundaries
- Do **not** modify authentication flows, Supabase schemas/RLS, or replace real data with mock data.
- Do **not** touch `supabase/.temp/` or create `ANALYSIS_*` / `REVIEW_*` markdown files.
- Preserve the 3-column desktop shell (`Layout.jsx`: left nav, central feed, right sidebar) and existing poll/post/community functionality.

## 2. Brand Palette & Typography Tokens (`src/index.css`, `tailwind.config.js`)
- **Primary Palette:**
  - Midnight Navy: `#101F3A` (headers, dark surfaces, primary light-mode CTAs)
  - Coral Red: `#E33B55` (primary action accent, FAB, active likes, urgent indicators)
  - Electric Blue: `#526FF0` (secondary accent, focus rings, selected/active poll bars)
  - Soft Background: `#F2F4F8` | Pure Surface: `#FFFFFF`
- **Dark Mode Surfaces:** `#0A1120` canvas, `#121D33` cards, `#192845` elevated controls, `#F1F5FB` primary ink, `#93A3BE` muted ink.
- **Typography:** `Manrope` for headings (`h1`–`h6`), `Inter` for body UI, and `tabular-nums` (`.dn-tabular`) on all vote counts, percentages, likes, followers, and timestamps.
- Avoid generic templates, loud gradients, heavy drop shadows, and visual clutter.

## 3. Theme Parity Audit (Light, Dark & System)
- Verify every edited component in both Light (`:root`) and Dark (`:root.dark`) themes.
- Avoid unadapted light-only badges/pills (e.g., `bg-emerald-50`, `bg-indigo-50`, `bg-rose-50`) without explicit `dark:bg-*/15 dark:text-*-300` pairs.
- Keep focus rings visible against both light and dark surfaces using `.dn-focus-ring`.
- Never break the zero-flicker theme boot script in `index.html` or `src/lib/uiPreferences.js`.

## 4. Mobile & Responsive Checklist
- Target **zero horizontal overflow** across `360px`–`430px` viewports (`overflow-x-clip`, `min-w-0`, `truncate` / `break-words` inside flex/grid items).
- Enforce **`>=44x44px` tap targets** (`min-h-[44px] min-w-[44px]`) on all buttons, icon actions, tabs, poll options, and modal close controls.
- Keep floating CTAs (`.dn-fab`) clear of the mobile bottom navigation bar and safe-area insets (`env(safe-area-inset-bottom)`).
- Render modals/sheets via `createPortal(..., document.body)` so card hover transforms never clip `position: fixed` overlays; use a bottom sheet on mobile (`< sm`) and centered modal on desktop (`sm:`), with Escape/backdrop close and focus management.

## 5. Poll, Post & State Craft
- **Poll Cards (`PollCard.jsx`, `PollOptionList.jsx`):**
  - Keep text-only polls crisp and compact—never render empty image boxes.
  - Render photo-as-option grids cleanly (balanced 2-column responsive grid, fixed aspect ratio to avoid layout shift, clear selected ring, animated `scaleX` result bars).
  - Preserve expiration badges (`Closes in Xh` / `Closed`), poll kind / vote visibility badges, and sample disclaimers.
- **Unified States:**
  - Loading: use `.dn-skeleton` matching final layout geometry.
  - Empty: use `.dn-empty-state` with clear next-step copy.
  - Errors: surface visible `role="alert"` banners (`.dn-alert-error`).
  - Feedback: use `role="status"` / `aria-live="polite"` toasts (`.dn-toast` / `.dn-alert-success`).

## 6. Motion & Accessibility
- Keep transitions purposeful and lightweight (`150ms–220ms`, GPU-friendly `transform` and `opacity`).
- Respect both `@media (prefers-reduced-motion: reduce)` and `:root[data-reduced-motion='true']` — disable animations and hover transforms when reduced motion is enabled.
- Ensure semantic roles (`role="dialog"`, `aria-modal`, `aria-pressed`, `aria-expanded`, `aria-label` on icon-only controls).

## 7. Polish Workflow & Verification
1. Inspect the affected files and shared CSS utilities in `src/index.css` before editing.
2. Apply minimal, cohesive edits reusing `.dn-*` tokens/utilities instead of duplicating inline styles.
3. Run `git status -s && npm run build` and confirm exit code `0` with zero warnings/errors in edited files.
4. Report exact files changed and any visual states requiring a live browser check.
