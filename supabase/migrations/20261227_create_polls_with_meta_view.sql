-- Create polls_with_meta view for enhanced poll data
CREATE OR REPLACE VIEW polls_with_meta AS
SELECT
  p.*,
  COUNT(v.id) as vote_count,
  COALESCE(poll_stats.total_votes, 0) as total_votes
FROM polls p
LEFT JOIN votes v ON p.id = v.poll_id
LEFT JOIN (
  SELECT poll_id, COUNT(*) as total_votes
  FROM votes
  GROUP BY poll_id
) poll_stats ON p.id = poll_stats.poll_id
GROUP BY p.id, poll_stats.total_votes;