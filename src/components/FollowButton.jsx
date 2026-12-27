import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';

function formatSupabaseError(err, fallbackMessage) {
  if (!err) return fallbackMessage;
  return err.message || err.details || err.hint || fallbackMessage;
}

export default function FollowButton({
  userId,
  username,
  onFollowChange,
  onError,
  refreshKey = 0,
  size = 'default',
}) {
  const { user } = useAuth();
  const [isFollowing, setIsFollowing] = useState(false);
  const [checking, setChecking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user?.id || !userId || user.id === userId) {
      setIsFollowing(false);
      setError(null);
      setChecking(false);
      return;
    }

    let cancelled = false;

    const checkFollowStatus = async () => {
      setChecking(true);
      setError(null);

      try {
        const { data, error: statusError } = await supabase
          .from('follows')
          .select('id')
          .eq('follower_id', user.id)
          .eq('following_id', userId)
          .maybeSingle();

        if (cancelled) return;

        if (statusError) {
          const message = formatSupabaseError(
            statusError,
            'Could not verify follow status.'
          );
          console.error('Error checking follow status:', statusError);
          setError(message);
          onError?.(message);
        } else {
          setIsFollowing(Boolean(data));
        }
      } catch (err) {
        if (cancelled) return;
        const message = formatSupabaseError(
          err,
          'Could not verify follow status.'
        );
        console.error('Error checking follow status:', err);
        setError(message);
        onError?.(message);
      } finally {
        if (!cancelled) {
          setChecking(false);
        }
      }
    };

    checkFollowStatus();

    return () => {
      cancelled = true;
    };
  }, [user?.id, userId, refreshKey]);

  const handleFollowToggle = async (e) => {
    e?.stopPropagation?.();
    if (!user?.id || !userId || user.id === userId || loading) return;

    setLoading(true);
    setError(null);
    onError?.(null);

    const previousState = isFollowing;
    const nextState = !previousState;
    setIsFollowing(nextState);

    let mutationSucceeded = false;

    try {
      if (previousState) {
        const { error: deleteError } = await supabase
          .from('follows')
          .delete()
          .eq('follower_id', user.id)
          .eq('following_id', userId);

        if (deleteError) throw deleteError;
      } else {
        const { error: insertError } = await supabase
          .from('follows')
          .insert({
            follower_id: user.id,
            following_id: userId,
          });

        if (insertError) throw insertError;
      }

      mutationSucceeded = true;
    } catch (err) {
      setIsFollowing(previousState);
      const message = formatSupabaseError(
        err,
        previousState
          ? `Failed to unfollow ${username ? `@${username}` : 'user'}.`
          : `Failed to follow ${username ? `@${username}` : 'user'}.`
      );
      console.error('Error updating follow status:', err);
      setError(message);
      onError?.(message);
    } finally {
      setLoading(false);
    }

    if (mutationSucceeded && onFollowChange) {
      try {
        await onFollowChange(nextState, userId);
      } catch (refreshErr) {
        const message = formatSupabaseError(
          refreshErr,
          'Follow updated, but failed to refresh counts.'
        );
        console.error('Error refreshing after follow toggle:', refreshErr);
        setError(message);
        onError?.(message);
      }
    }
  };

  if (!user?.id || !userId || user.id === userId) {
    return null;
  }

  const sizeClasses =
    size === 'sm'
      ? 'px-3 py-1.5 rounded-lg text-xs font-medium'
      : 'px-4 py-2 rounded-xl text-sm font-medium';

  return (
    <div className="inline-flex flex-col items-end">
      <button
        type="button"
        onClick={handleFollowToggle}
        disabled={loading || checking}
        className={`${sizeClasses} transition-colors disabled:opacity-60 ${
          isFollowing
            ? 'bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-50'
            : 'bg-[#0f294a] hover:bg-[#173b69] text-white'
        }`}
      >
        {loading ? 'Updating...' : isFollowing ? 'Following' : 'Follow'}
      </button>
      {error && (
        <p role="alert" className="mt-1 text-xs text-red-600 max-w-xs text-right">
          {error}
        </p>
      )}
    </div>
  );
}
