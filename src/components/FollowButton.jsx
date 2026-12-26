import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';

export default function FollowButton({ userId, username }) {
  const { user, profile } = useAuth();
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user || !userId) return;

    const checkFollowStatus = async () => {
      try {
        const { data, error } = await supabase
          .from('follows')
          .select('id')
          .eq('follower_id', user.id)
          .eq('following_id', userId)
          .single();

        if (error && error.code !== 'PGRST116') { // PGRST116 means no rows found
          setError(error.message);
        } else {
          setIsFollowing(!!data);
        }
      } catch (err) {
        setError(err.message);
      }
    };

    checkFollowStatus();
  }, [user, userId]);

  const handleFollowToggle = async () => {
    if (!user || !userId) return;

    setLoading(true);
    setError(null);

    // Optimistic update
    const previousState = isFollowing;
    setIsFollowing(!previousState);

    try {
      if (previousState) {
        // Unfollow
        const { error } = await supabase
          .from('follows')
          .delete()
          .eq('follower_id', user.id)
          .eq('following_id', userId);

        if (error) throw error;
      } else {
        // Follow
        const { error } = await supabase
          .from('follows')
          .insert({
            follower_id: user.id,
            following_id: userId,
            created_at: new Date().toISOString()
          });

        if (error) throw error;
      }
    } catch (err) {
      // Revert optimistic update on error
      setIsFollowing(previousState);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!user || !userId || user.id === userId) {
    return null;
  }

  return (
    <button
      onClick={handleFollowToggle}
      disabled={loading}
      className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
        isFollowing
          ? 'bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-50'
          : 'bg-[#0f294a] hover:bg-[#173b69] text-white'
      }`}
    >
      {loading ? (
        'Loading...'
      ) : isFollowing ? (
        'Following'
      ) : (
        'Follow'
      )}
    </button>
  );
}