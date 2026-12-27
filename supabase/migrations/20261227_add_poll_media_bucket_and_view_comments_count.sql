-- 1. Create dedicated public poll-media bucket for cover & option images (3 MB max, JPEG/PNG/WebP)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'poll-media',
  'poll-media',
  true,
  3145728,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 2. Per-user RLS policies on storage.objects for poll-media scoped to (select auth.uid())::text
DROP POLICY IF EXISTS "Poll media is publicly readable" ON storage.objects;
CREATE POLICY "Poll media is publicly readable"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'poll-media');

DROP POLICY IF EXISTS "Users can upload own poll media" ON storage.objects;
CREATE POLICY "Users can upload own poll media"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'poll-media'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS "Users can update own poll media" ON storage.objects;
CREATE POLICY "Users can update own poll media"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'poll-media'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  )
  WITH CHECK (
    bucket_id = 'poll-media'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS "Users can delete own poll media" ON storage.objects;
CREATE POLICY "Users can delete own poll media"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'poll-media'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

-- 3. Remove redundant duplicate DELETE policy on public.polls (covered by "Owners and admins can delete polls")
DROP POLICY IF EXISTS "Owners can delete own polls" ON public.polls;

-- 4. Include accurate comments_count in polls_with_meta view (security_invoker preserved)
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
  COALESCE((SELECT count(*)::integer FROM public.comments c WHERE c.poll_id = p.id), p.comments_count, 0) AS comments_count
FROM public.polls p
WHERE p.is_hidden = false;

GRANT SELECT ON public.polls_with_meta TO anon, authenticated;
