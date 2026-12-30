-- Strengthen Content Moderation Across Polls, Posts, Comments & Storage
-- Additive, idempotent migration matching existing public.polls moderation and admin RLS patterns.

-- 1. Add moderation columns to public.posts and public.comments matching public.polls
ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS is_hidden boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS moderation_status text NOT NULL DEFAULT 'approved';

ALTER TABLE public.comments
  ADD COLUMN IF NOT EXISTS is_hidden boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS moderation_status text NOT NULL DEFAULT 'approved';

CREATE INDEX IF NOT EXISTS idx_posts_visible_created_at
  ON public.posts (created_at DESC)
  WHERE is_hidden = false;

CREATE INDEX IF NOT EXISTS idx_comments_visible_created_at
  ON public.comments (created_at DESC)
  WHERE is_hidden = false;

-- Prevent duplicate per-user reports on the same post (mirrors reports_user_poll_unique)
CREATE UNIQUE INDEX IF NOT EXISTS reports_user_post_unique
  ON public.reports (user_id, post_id)
  WHERE user_id IS NOT NULL AND post_id IS NOT NULL;

-- 2. Update handle_poll_report() so 3 unique reports auto-hide BOTH polls and posts
CREATE OR REPLACE FUNCTION public.handle_poll_report()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  report_total int;
BEGIN
  IF NEW.poll_id IS NOT NULL THEN
    SELECT COUNT(DISTINCT COALESCE(user_id::text, id::text)) INTO report_total
    FROM public.reports
    WHERE poll_id = NEW.poll_id;

    IF report_total >= 3 THEN
      UPDATE public.polls
      SET is_hidden = true, moderation_status = 'flagged'
      WHERE id = NEW.poll_id;
    END IF;
  END IF;

  IF NEW.post_id IS NOT NULL THEN
    SELECT COUNT(DISTINCT COALESCE(user_id::text, id::text)) INTO report_total
    FROM public.reports
    WHERE post_id = NEW.post_id;

    IF report_total >= 3 THEN
      UPDATE public.posts
      SET is_hidden = true, moderation_status = 'flagged'
      WHERE id = NEW.post_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

-- 3. Fix log_report_activity() so post reports log entity_type = 'post' with NEW.post_id
CREATE OR REPLACE FUNCTION public.log_report_activity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_entity_type text;
  v_entity_id uuid;
BEGIN
  IF NEW.post_id IS NOT NULL AND NEW.poll_id IS NULL THEN
    v_entity_type := 'post';
    v_entity_id := NEW.post_id;
  ELSE
    v_entity_type := 'poll';
    v_entity_id := COALESCE(NEW.poll_id, NEW.post_id);
  END IF;

  INSERT INTO public.activity_logs (user_id, action, entity_type, entity_id, metadata)
  VALUES (
    NEW.user_id,
    'report_submitted',
    v_entity_type,
    v_entity_id,
    jsonb_build_object('reason', NEW.reason)
  );

  RETURN NEW;
END;
$function$;

-- 4. Add guard_post_insert() rate-limit + spam & obvious adult-domain filter
CREATE OR REPLACE FUNCTION public.guard_post_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  recent_count int;
  post_text text;
BEGIN
  IF NEW.user_id IS NOT NULL THEN
    SELECT COUNT(*) INTO recent_count
    FROM public.posts
    WHERE user_id = NEW.user_id
      AND created_at > now() - interval '30 seconds';

    IF recent_count >= 1 THEN
      RAISE EXCEPTION 'Please wait a moment before publishing another post.';
    END IF;
  END IF;

  post_text := lower(coalesce(NEW.content, ''));

  IF post_text ~* '(t\.me/|bit\.ly/|tinyurl\.com/|wa\.me/|telegram\.me/|crypto-giveaway|free-robux|click-here|pornhub\.com|xvideos\.com|xnxx\.com|onlyfans\.com|xhamster\.com|redtube\.com|chaturbate\.com|stripchat\.com|brazzers\.com)' THEN
    RAISE EXCEPTION 'Post contains a blocked spam or adult link.';
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_guard_post_insert ON public.posts;
CREATE TRIGGER trg_guard_post_insert
  BEFORE INSERT ON public.posts
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_post_insert();

REVOKE EXECUTE ON FUNCTION public.guard_post_insert() FROM PUBLIC, anon, authenticated;

-- 5. Tighten public SELECT RLS on polls, posts, and comments so hidden rows are only visible to owner or admin
DROP POLICY IF EXISTS "Public read polls" ON public.polls;
CREATE POLICY "Public read polls"
  ON public.polls FOR SELECT
  TO public
  USING (
    is_hidden = false
    OR (SELECT auth.uid()) = user_id
    OR (((SELECT auth.jwt()) ->> 'email'::text) = 'suzankafle7@gmail.com'::text)
  );

DROP POLICY IF EXISTS "Public read posts" ON public.posts;
CREATE POLICY "Public read posts"
  ON public.posts FOR SELECT
  TO public
  USING (
    is_hidden = false
    OR (SELECT auth.uid()) = user_id
    OR (((SELECT auth.jwt()) ->> 'email'::text) = 'suzankafle7@gmail.com'::text)
  );

DROP POLICY IF EXISTS "Public read comments" ON public.comments;
CREATE POLICY "Public read comments"
  ON public.comments FOR SELECT
  TO public
  USING (
    is_hidden = false
    OR (SELECT auth.uid()) = user_id
    OR (((SELECT auth.jwt()) ->> 'email'::text) = 'suzankafle7@gmail.com'::text)
  );

-- 6. Admin + Owner UPDATE and DELETE RLS policies on public.posts and public.comments
DROP POLICY IF EXISTS "Users can update own posts" ON public.posts;
DROP POLICY IF EXISTS "Owners and admins can update posts" ON public.posts;
CREATE POLICY "Owners and admins can update posts"
  ON public.posts FOR UPDATE
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    OR (((SELECT auth.jwt()) ->> 'email'::text) = 'suzankafle7@gmail.com'::text)
  )
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    OR (((SELECT auth.jwt()) ->> 'email'::text) = 'suzankafle7@gmail.com'::text)
  );

DROP POLICY IF EXISTS "Users can delete own posts" ON public.posts;
DROP POLICY IF EXISTS "Owners and admins can delete posts" ON public.posts;
CREATE POLICY "Owners and admins can delete posts"
  ON public.posts FOR DELETE
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    OR (((SELECT auth.jwt()) ->> 'email'::text) = 'suzankafle7@gmail.com'::text)
  );

DROP POLICY IF EXISTS "Users can update their own comments" ON public.comments;
DROP POLICY IF EXISTS "Owners and admins can update comments" ON public.comments;
CREATE POLICY "Owners and admins can update comments"
  ON public.comments FOR UPDATE
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    OR (((SELECT auth.jwt()) ->> 'email'::text) = 'suzankafle7@gmail.com'::text)
  )
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    OR (((SELECT auth.jwt()) ->> 'email'::text) = 'suzankafle7@gmail.com'::text)
  );

DROP POLICY IF EXISTS "Users can delete their own comments" ON public.comments;
DROP POLICY IF EXISTS "Owners and admins can delete comments" ON public.comments;
CREATE POLICY "Owners and admins can delete comments"
  ON public.comments FOR DELETE
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    OR (((SELECT auth.jwt()) ->> 'email'::text) = 'suzankafle7@gmail.com'::text)
  );

-- 7. Admin storage.objects SELECT + DELETE policies scoped to Decide Nepal's 5 media buckets
-- (Supabase Storage API .remove() requires SELECT + DELETE permission for the caller; scoped strictly to admin authenticated role)
DROP POLICY IF EXISTS "Admins can view moderated storage objects" ON storage.objects;
CREATE POLICY "Admins can view moderated storage objects"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id IN ('avatars', 'poll-images', 'poll-media', 'post-media', 'profile-media')
    AND (((SELECT auth.jwt()) ->> 'email'::text) = 'suzankafle7@gmail.com'::text)
  );

DROP POLICY IF EXISTS "Admins can delete moderated storage objects" ON storage.objects;
CREATE POLICY "Admins can delete moderated storage objects"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id IN ('avatars', 'poll-images', 'poll-media', 'post-media', 'profile-media')
    AND (((SELECT auth.jwt()) ->> 'email'::text) = 'suzankafle7@gmail.com'::text)
  );

-- 8. Soft-launch video pause: restrict post-media bucket to images only
UPDATE storage.buckets
SET allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']
WHERE id = 'post-media';
