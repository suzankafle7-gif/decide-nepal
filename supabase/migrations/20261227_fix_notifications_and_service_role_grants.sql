-- Allow authenticated users to update (mark read) and delete their own notifications
-- (existing RLS policies on public.notifications enforce auth.uid() = user_id)
GRANT UPDATE, DELETE ON TABLE public.notifications TO authenticated;

-- Restore standard DML access for service_role across all public tables and sequences
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- Ensure future tables and sequences in public grant standard DML access to service_role
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO service_role;
