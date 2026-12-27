-- Add follower_count and following_count columns to profiles table
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS follower_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS following_count INTEGER DEFAULT 0;

-- Create or update the profiles_with_meta view to include follower/following counts
DROP VIEW IF EXISTS profiles_with_meta;
CREATE VIEW profiles_with_meta AS
SELECT
  p.*,
  COALESCE(follower_stats.follower_count, 0) as follower_count,
  COALESCE(following_stats.following_count, 0) as following_count
FROM profiles p
LEFT JOIN (
  SELECT following_id, COUNT(*) as follower_count
  FROM follows
  GROUP BY following_id
) follower_stats ON p.id = follower_stats.following_id
LEFT JOIN (
  SELECT follower_id, COUNT(*) as following_count
  FROM follows
  GROUP BY follower_id
) following_stats ON p.id = following_stats.follower_id;