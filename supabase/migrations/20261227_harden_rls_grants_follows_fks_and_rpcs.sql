-- 1. Ensure service_role has standard DML access on core tables
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.profiles,
  public.follows,
  public.polls,
  public.poll_likes,
  public.saved_polls,
  public.reports,
  public.notifications
TO service_role;

-- 2. Ensure authenticated can UPDATE and DELETE their own notifications
--    (no client-side INSERT exists; existing RLS enforces auth.uid() = user_id)
GRANT UPDATE, DELETE ON TABLE public.notifications TO authenticated;

-- 3. Add admin/moderator UPDATE RLS policy on public.reports (idempotent)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'reports'
      AND policyname = 'Admin can update reports'
  ) THEN
    CREATE POLICY "Admin can update reports"
      ON public.reports
      FOR UPDATE
      TO authenticated
      USING ((SELECT (auth.jwt() ->> 'email'::text)) = 'suzankafle7@gmail.com'::text)
      WITH CHECK ((SELECT (auth.jwt() ->> 'email'::text)) = 'suzankafle7@gmail.com'::text);
  END IF;
END $$;

-- 4. Add public.follows -> public.profiles(id) FKs only if zero orphaned rows exist
DO $$
DECLARE
  v_orphans integer;
BEGIN
  SELECT COUNT(*)
    INTO v_orphans
  FROM public.follows f
  LEFT JOIN public.profiles p1 ON p1.id = f.follower_id
  LEFT JOIN public.profiles p2 ON p2.id = f.following_id
  WHERE p1.id IS NULL OR p2.id IS NULL;

  IF v_orphans = 0 THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint
      WHERE conname = 'follows_follower_id_profiles_fkey'
        AND conrelid = 'public.follows'::regclass
    ) THEN
      ALTER TABLE public.follows
        ADD CONSTRAINT follows_follower_id_profiles_fkey
          FOREIGN KEY (follower_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint
      WHERE conname = 'follows_following_id_profiles_fkey'
        AND conrelid = 'public.follows'::regclass
    ) THEN
      ALTER TABLE public.follows
        ADD CONSTRAINT follows_following_id_profiles_fkey
          FOREIGN KEY (following_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
    END IF;
  ELSE
    RAISE NOTICE 'Skipped adding public.follows -> public.profiles FKs due to % orphaned rows', v_orphans;
  END IF;
END $$;

-- 5. Tighten and rename overly broad public.polls UPDATE policy to owner/admin only
--    (voting updates polls via SECURITY DEFINER triggers on public.poll_votes)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'polls'
      AND policyname = 'Allow anyone to update votes'
  ) THEN
    ALTER POLICY "Allow anyone to update votes"
      ON public.polls
      TO authenticated
      USING (
        ((SELECT auth.uid()) = user_id)
        OR ((SELECT (auth.jwt() ->> 'email'::text)) = 'suzankafle7@gmail.com'::text)
      )
      WITH CHECK (
        ((SELECT auth.uid()) = user_id)
        OR ((SELECT (auth.jwt() ->> 'email'::text)) = 'suzankafle7@gmail.com'::text)
      );

    ALTER POLICY "Allow anyone to update votes"
      ON public.polls
      RENAME TO "Owners and admins can update polls";
  ELSIF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'polls'
      AND policyname = 'Owners and admins can update polls'
  ) THEN
    CREATE POLICY "Owners and admins can update polls"
      ON public.polls
      FOR UPDATE
      TO authenticated
      USING (
        ((SELECT auth.uid()) = user_id)
        OR ((SELECT (auth.jwt() ->> 'email'::text)) = 'suzankafle7@gmail.com'::text)
      )
      WITH CHECK (
        ((SELECT auth.uid()) = user_id)
        OR ((SELECT (auth.jwt() ->> 'email'::text)) = 'suzankafle7@gmail.com'::text)
      );
  END IF;
END $$;

-- 6. Revoke unnecessary anon write privileges where reads suffice
REVOKE INSERT, UPDATE, DELETE ON TABLE
  public.polls,
  public.profiles,
  public.follows,
  public.poll_likes,
  public.saved_polls,
  public.reports,
  public.notifications
FROM anon;

-- 7. Restrict EXECUTE on SECURITY DEFINER functions from PUBLIC/anon
--    sync_follow_counts() is trigger-only and should not be RPC-callable
REVOKE ALL ON FUNCTION public.sync_follow_counts() FROM PUBLIC, anon, authenticated;

--    increment_poll_share_count(uuid) is called by authenticated clients; block PUBLIC/anon
REVOKE ALL ON FUNCTION public.increment_poll_share_count(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.increment_poll_share_count(uuid) TO authenticated, service_role;
