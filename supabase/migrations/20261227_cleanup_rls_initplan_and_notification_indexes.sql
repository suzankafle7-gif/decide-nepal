-- 1. Fix auth_rls_initplan on public.follows (wrap auth.uid() in scalar subquery)
ALTER POLICY "Users can follow others"
  ON public.follows
  WITH CHECK ((SELECT auth.uid()) = follower_id);

ALTER POLICY "Users can unfollow others"
  ON public.follows
  USING ((SELECT auth.uid()) = follower_id);

-- 2. Fix auth_rls_initplan on public.polls UPDATE and DELETE policies
ALTER POLICY "Owners and admins can update polls"
  ON public.polls
  TO authenticated
  USING (
    ((SELECT auth.uid()) = user_id)
    OR (((SELECT auth.jwt()) ->> 'email'::text) = 'suzankafle7@gmail.com'::text)
  )
  WITH CHECK (
    ((SELECT auth.uid()) = user_id)
    OR (((SELECT auth.jwt()) ->> 'email'::text) = 'suzankafle7@gmail.com'::text)
  );

ALTER POLICY "Admin can delete any poll"
  ON public.polls
  TO authenticated
  USING (
    ((SELECT auth.uid()) = user_id)
    OR (((SELECT auth.jwt()) ->> 'email'::text) = 'suzankafle7@gmail.com'::text)
  );

ALTER POLICY "Admin can delete any poll"
  ON public.polls
  RENAME TO "Owners and admins can delete polls";

-- 3. Fix auth_rls_initplan on public.reports (use (SELECT auth.jwt()) ->> 'email')
ALTER POLICY "Admin can delete reports"
  ON public.reports
  TO authenticated
  USING ((((SELECT auth.jwt()) ->> 'email'::text) = 'suzankafle7@gmail.com'::text));

ALTER POLICY "Admin can update reports"
  ON public.reports
  TO authenticated
  USING ((((SELECT auth.jwt()) ->> 'email'::text) = 'suzankafle7@gmail.com'::text))
  WITH CHECK ((((SELECT auth.jwt()) ->> 'email'::text) = 'suzankafle7@gmail.com'::text));

ALTER POLICY "Users and admins can read reports"
  ON public.reports
  TO authenticated
  USING (
    ((SELECT auth.uid()) = user_id)
    OR (((SELECT auth.jwt()) ->> 'email'::text) = 'suzankafle7@gmail.com'::text)
  );

-- 4. Add covering B-tree indexes for notifications_actor_id_fkey and notifications_poll_id_fkey
CREATE INDEX IF NOT EXISTS idx_notifications_actor_id
  ON public.notifications USING btree (actor_id);

CREATE INDEX IF NOT EXISTS idx_notifications_poll_id
  ON public.notifications USING btree (poll_id);
