-- Harden public storage buckets against broad anonymous/public object listing.
-- All 5 buckets remain public = true so direct /storage/v1/object/public/<bucket>/<path> URLs continue to load normally.
-- Broad public SELECT policies are replaced with authenticated own-folder SELECT policies so owner upserts work without exposing bucket-wide listing.

DROP POLICY IF EXISTS "Avatars are publicly readable" ON storage.objects;
DROP POLICY IF EXISTS "Public read poll-images" ON storage.objects;
DROP POLICY IF EXISTS "Poll media is publicly readable" ON storage.objects;
DROP POLICY IF EXISTS "Post media is publicly readable" ON storage.objects;
DROP POLICY IF EXISTS "Profile media is publicly readable" ON storage.objects;

DROP POLICY IF EXISTS "Users can view own avatar objects" ON storage.objects;
CREATE POLICY "Users can view own avatar objects"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );

DROP POLICY IF EXISTS "Users can view own poll-images objects" ON storage.objects;
CREATE POLICY "Users can view own poll-images objects"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'poll-images'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );

DROP POLICY IF EXISTS "Users can view own poll media objects" ON storage.objects;
CREATE POLICY "Users can view own poll media objects"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'poll-media'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );

DROP POLICY IF EXISTS "Users can view own post media objects" ON storage.objects;
CREATE POLICY "Users can view own post media objects"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'post-media'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );

DROP POLICY IF EXISTS "Users can view own profile media objects" ON storage.objects;
CREATE POLICY "Users can view own profile media objects"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'profile-media'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Tighten legacy poll-images anonymous INSERT and normalize profile-media policies to authenticated + initplan-safe (select auth.uid())
DROP POLICY IF EXISTS "Allow anyone to upload poll-images" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload own poll-images" ON storage.objects;
CREATE POLICY "Users can upload own poll-images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'poll-images'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );

DROP POLICY IF EXISTS "Users can upload own profile media" ON storage.objects;
CREATE POLICY "Users can upload own profile media"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'profile-media'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );

DROP POLICY IF EXISTS "Users can update own profile media" ON storage.objects;
CREATE POLICY "Users can update own profile media"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'profile-media'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  )
  WITH CHECK (
    bucket_id = 'profile-media'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );

DROP POLICY IF EXISTS "Users can delete own profile media" ON storage.objects;
CREATE POLICY "Users can delete own profile media"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'profile-media'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );
