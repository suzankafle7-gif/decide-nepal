-- Phase 1 Trustworthy Polling Migration (additive, preserves all existing polls & votes)

-- 1. Additive poll metadata columns on public.polls
ALTER TABLE public.polls
  ADD COLUMN IF NOT EXISTS poll_kind text NOT NULL DEFAULT 'community',
  ADD COLUMN IF NOT EXISTS vote_visibility text NOT NULL DEFAULT 'anonymous',
  ADD COLUMN IF NOT EXISTS methodology_note text;

ALTER TABLE public.polls
  DROP CONSTRAINT IF EXISTS polls_poll_kind_check;
ALTER TABLE public.polls
  ADD CONSTRAINT polls_poll_kind_check CHECK (poll_kind IN ('community', 'research'));

ALTER TABLE public.polls
  DROP CONSTRAINT IF EXISTS polls_vote_visibility_check;
ALTER TABLE public.polls
  ADD CONSTRAINT polls_vote_visibility_check CHECK (vote_visibility IN ('anonymous', 'public_voters'));

-- 2. Guarantee unique (poll_id, user_id) where user_id is not null on public.poll_votes
-- (Preserves existing poll_votes_poll_id_user_id_key constraint; adds safety guard if absent)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.poll_votes'::regclass
      AND contype = 'u'
      AND conname = 'poll_votes_poll_id_user_id_key'
  ) THEN
    CREATE UNIQUE INDEX IF NOT EXISTS idx_poll_votes_unique_poll_user_not_null
      ON public.poll_votes (poll_id, user_id)
      WHERE user_id IS NOT NULL;
  END IF;
END $$;

-- 3. Add optional post_id to public.reports (preserving existing poll reports)
ALTER TABLE public.reports
  ALTER COLUMN poll_id DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS post_id uuid REFERENCES public.posts(id) ON DELETE CASCADE;

ALTER TABLE public.reports
  DROP CONSTRAINT IF EXISTS reports_target_check;
ALTER TABLE public.reports
  ADD CONSTRAINT reports_target_check CHECK (
    ((poll_id IS NOT NULL)::int + (post_id IS NOT NULL)::int) >= 1
  );

CREATE INDEX IF NOT EXISTS idx_reports_post_id ON public.reports (post_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_reports_user_post_unique
  ON public.reports (user_id, post_id)
  WHERE user_id IS NOT NULL AND post_id IS NOT NULL;

-- 4. BEFORE INSERT OR UPDATE trigger on public.poll_votes rejecting closed or expired polls
CREATE OR REPLACE FUNCTION public.guard_poll_vote_open()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_is_closed boolean;
  v_expires_at timestamptz;
BEGIN
  SELECT p.is_closed, p.expires_at
    INTO v_is_closed, v_expires_at
    FROM public.polls p
   WHERE p.id = NEW.poll_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Poll % does not exist', NEW.poll_id;
  END IF;

  IF COALESCE(v_is_closed, false) OR (v_expires_at IS NOT NULL AND v_expires_at <= now()) THEN
    RAISE EXCEPTION 'Voting is closed for this poll';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_poll_vote_open ON public.poll_votes;
CREATE TRIGGER trg_guard_poll_vote_open
  BEFORE INSERT OR UPDATE ON public.poll_votes
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_poll_vote_open();

-- 5. Expose new Phase 1 columns in polls_with_meta (security_invoker = true) and get_trending_polls
CREATE OR REPLACE VIEW public.polls_with_meta
WITH (security_invoker = true) AS
SELECT
  p.id,
  p.question,
  p.category,
  p.city,
  p.options,
  p.image_url,
  p.created_at,
  p.expires_at,
  p.is_closed,
  p.vote_count,
  p.likes,
  p.share_count,
  p.user_id,
  (p.is_closed OR (p.expires_at IS NOT NULL AND p.expires_at <= now())) AS is_expired,
  COALESCE((SELECT count(*)::integer FROM public.comments c WHERE c.poll_id = p.id), p.comments_count, 0) AS comments_count,
  p.poll_kind,
  p.vote_visibility,
  p.methodology_note
FROM public.polls p
WHERE p.is_hidden = false;

GRANT SELECT ON public.polls_with_meta TO anon, authenticated;

DROP FUNCTION IF EXISTS public.get_trending_polls(integer);
CREATE OR REPLACE FUNCTION public.get_trending_polls(limit_count integer DEFAULT 20)
RETURNS TABLE (
  id uuid,
  user_id uuid,
  question text,
  options jsonb,
  category text,
  city text,
  image_url text,
  expires_at timestamptz,
  created_at timestamptz,
  is_closed boolean,
  is_expired boolean,
  likes integer,
  comments_count bigint,
  vote_count integer,
  share_count integer,
  poll_kind text,
  vote_visibility text,
  methodology_note text,
  trending_score numeric
)
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  WITH comment_counts AS (
    SELECT poll_id, COUNT(*)::bigint AS comments_count
    FROM public.comments
    WHERE poll_id IS NOT NULL
    GROUP BY poll_id
  )
  SELECT
    p.id,
    p.user_id,
    p.question,
    p.options,
    p.category,
    p.city,
    p.image_url,
    p.expires_at,
    p.created_at,
    p.is_closed,
    p.is_expired,
    COALESCE(p.likes, 0) AS likes,
    COALESCE(cc.comments_count, 0)::bigint AS comments_count,
    COALESCE(p.vote_count, 0) AS vote_count,
    COALESCE(p.share_count, 0) AS share_count,
    p.poll_kind,
    p.vote_visibility,
    p.methodology_note,
    ROUND(
      (
        (
          COALESCE(p.vote_count, 0) * 2.0 +
          COALESCE(cc.comments_count, 0) * 3.0 +
          COALESCE(p.likes, 0) * 1.5 +
          COALESCE(p.share_count, 0) * 2.5
        ) / POWER(GREATEST(EXTRACT(EPOCH FROM (now() - p.created_at)) / 3600.0, 0) + 2.0, 1.5)
      )::numeric,
      4
    ) AS trending_score
  FROM public.polls_with_meta p
  LEFT JOIN comment_counts cc ON cc.poll_id = p.id
  ORDER BY trending_score DESC, p.created_at DESC
  LIMIT GREATEST(COALESCE(limit_count, 20), 1);
$$;

GRANT EXECUTE ON FUNCTION public.get_trending_polls(integer) TO anon, authenticated;
