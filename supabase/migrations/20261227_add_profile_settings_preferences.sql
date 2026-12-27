-- Add profile privacy, notification, and accessibility preferences
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_private boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS hide_follower_lists boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS notification_prefs jsonb NOT NULL DEFAULT '{"in_app": true, "follows": true, "poll_updates": true}'::jsonb,
  ADD COLUMN IF NOT EXISTS ui_prefs jsonb NOT NULL DEFAULT '{"contrast": "standard", "reduced_motion": false}'::jsonb;
