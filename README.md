# Decide Nepal

A community polling platform for Nepal where users can create polls, vote on local topics, follow community members, and see what people across Kathmandu, Chitwan, Pokhara, Lalitpur, and all of Nepal actually think.

## Features

- Create, edit, close, and delete polls with optional images
- Vote on polls with live animated results and percentage breakdowns
- Filter polls by category, city, search query, and sort order (Trending, Latest, Most voted)
- Public profiles (`/profile/:userId` by username or UUID) with Instagram-style Follow/Unfollow and Followers/Following modals
- Likes, saved polls, comments, notifications, and admin moderation

## Requirements

- Node.js 18+
- Supabase project with Auth, Postgres, and Storage (`poll-images`, `profile-images`) enabled

### Environment Variables

Create a `.env` file in the root directory with:

```env
VITE_SUPABASE_URL=your_supabase_url_here
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key_here
```

## Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Database Schema (Supabase)

SQL schema and migrations live under `supabase/migrations/`. Core tables in `public` (all with Row Level Security enabled):

- **`public.profiles`** — User profile metadata (`id`, `full_name`, `username`, `city`, `bio`, `avatar_url`, `follower_count`, `following_count`).
- **`public.follows`** — User follow graph (`id`, `follower_id`, `following_id`, `created_at`) with foreign keys to `public.profiles(id)` and triggers syncing profile counts.
- **`public.polls`** & **`public.polls_with_meta`** — Polls (`id`, `user_id`, `question`, `options`, `category`, `city`, `image_url`, `vote_count`, `share_count`, `is_closed`, `expires_at`, `created_at`).
- **`public.poll_votes`** — Individual user votes (`poll_id`, `user_id`, `option_id`) with triggers updating poll totals and enforcing expiry/closed rules.
- **`public.poll_likes`**, **`public.saved_polls`**, **`public.comments`**, **`public.reports`**, and **`public.notifications`** — Engagement, moderation, and user notification tables.

## Project Structure

```text
api/               # Vercel serverless endpoints (poll OG metadata, sitemap, polls)
public/            # Static assets (default Open Graph image)
src/
├── components/    # UI components (Layout, PollCard, FollowButton, FollowersModal, NotificationsBell, etc.)
├── context/       # AuthContext
├── data/          # Categories & Nepal cities constants
├── lib/           # Supabase client
├── pages/         # Route pages (Home, PollDetail, CreatePoll, EditPoll, Profile, PublicProfile, AdminModeration, About, AuthPage, NotFound)
├── App.jsx
├── index.css      # Tailwind + design/motion tokens
└── main.jsx
supabase/
└── migrations/    # SQL migrations for tables, views, triggers, RLS, and grants
```

## License

MIT — see [LICENSE](LICENSE).
