-- Function to update follower_count and following_count in profiles table
CREATE OR REPLACE FUNCTION update_profile_counts()
RETURNS TRIGGER AS $$
BEGIN
  -- Update follower count for the followed user
  IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
    UPDATE profiles
    SET follower_count = (
      SELECT COUNT(*)
      FROM follows
      WHERE following_id = NEW.following_id
    )
    WHERE id = NEW.following_id;

    -- Update following count for the follower user
    UPDATE profiles
    SET following_count = (
      SELECT COUNT(*)
      FROM follows
      WHERE follower_id = NEW.follower_id
    )
    WHERE id = NEW.follower_id;
  ELSIF TG_OP = 'DELETE' THEN
    -- Update follower count for the followed user
    UPDATE profiles
    SET follower_count = (
      SELECT COUNT(*)
      FROM follows
      WHERE following_id = OLD.following_id
    )
    WHERE id = OLD.following_id;

    -- Update following count for the follower user
    UPDATE profiles
    SET following_count = (
      SELECT COUNT(*)
      FROM follows
      WHERE follower_id = OLD.follower_id
    )
    WHERE id = OLD.follower_id;
  END IF;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update profile counts
CREATE OR REPLACE TRIGGER update_profile_counts_trigger
  AFTER INSERT OR UPDATE OR DELETE ON follows
  FOR EACH ROW EXECUTE FUNCTION update_profile_counts();