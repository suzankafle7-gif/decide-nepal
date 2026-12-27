-- Add missing follower_count and following_count to existing profiles
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS follower_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS following_count INTEGER DEFAULT 0;

-- Update existing profiles with their current counts
UPDATE profiles p
SET follower_count = (
  SELECT COUNT(*)
  FROM follows f
  WHERE f.following_id = p.id
),
following_count = (
  SELECT COUNT(*)
  FROM follows f
  WHERE f.follower_id = p.id
);