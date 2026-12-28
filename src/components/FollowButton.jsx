import { useState, useEffect, useRef } from 'react';
import { Loader2, UserCheck, UserPlus } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';

export const FOLLOW_CHANGED_EVENT = 'decide:follow-changed';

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
  const [hasChecked, setHasChecked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const lastTargetRef = useRef(null);

  useEffect(() => {
    if (!user?.id || !userId || user.id === userId) {
      setIsFollowing(false);
      setError(null);
      setHasChecked(true);
      lastTargetRef.current = null;
      return;
    }

    const isNewTarget = lastTargetRef.current !== `${user.id}:${userId}`;
    lastTargetRef.current = `${user.id}:${userId}`;
    if (isNewTarget) {
      setHasChecked(false);
    }

    let cancelled = false;

    const checkFollowStatus = async () => {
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
          setHasChecked(true);
        }
      }
    };

    checkFollowStatus();

    return () => {
      cancelled = true;
    };
  }, [user?.id, userId, refreshKey]);

  useEffect(() => {
    if (!user?.id || !userId || user.id === userId) return;

    const handleGlobalFollowChange = (event) => {
      const detail = event?.detail;
      if (!detail) return;
      if (detail.followerId === user.id && detail.followingId === userId) {
        setIsFollowing(Boolean(detail.isFollowing));
        setHasChecked(true);
      }
    };

    window.addEventListener(FOLLOW_CHANGED_EVENT, handleGlobalFollowChange);
    return () => {
      window.removeEventListener(FOLLOW_CHANGED_EVENT, handleGlobalFollowChange);
    };
  }, [user?.id, userId]);

  const handleFollowToggle = async (e) => {
    e?.stopPropagation?.();
    if (!user?.id || !userId || user.id === userId || loading || !hasChecked) {
      return;
    }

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

        // Treat unique constraint violation (23505) idempotently as already following
        if (insertError && insertError.code !== '23505') throw insertError;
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

    if (mutationSucceeded) {
      window.dispatchEvent(
        new CustomEvent(FOLLOW_CHANGED_EVENT, {
          detail: {
            followerId: user.id,
            followingId: userId,
            isFollowing: nextState,
          },
        })
      );

      if (onFollowChange) {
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
    }
  };

  if (!user?.id || !userId || user.id === userId) {
    return null;
  }

  const isSmall = size === 'sm';
  const sizeClasses = isSmall
    ? 'min-h-[44px] sm:min-h-[38px] min-w-[92px] px-3.5 rounded-xl text-xs font-semibold'
    : 'min-h-[44px] min-w-[112px] px-4 rounded-xl text-sm font-semibold';

  if (!hasChecked) {
    return (
      <div className="inline-flex flex-col items-end">
        <span
          aria-hidden="true"
          className={`${sizeClasses} inline-flex items-center justify-center bg-zinc-100 border border-zinc-200/80 animate-pulse`}
        />
      </div>
    );
  }

  return (
    <div className="inline-flex flex-col items-end">
      <button
        type="button"
        onClick={handleFollowToggle}
        disabled={loading}
        aria-busy={loading}
        aria-pressed={isFollowing}
        className={`group dn-tactile-btn dn-focus-ring ${sizeClasses} inline-flex items-center justify-center gap-1.5 disabled:opacity-70 disabled:cursor-not-allowed ${
          isFollowing
            ? 'bg-zinc-100 hover:bg-red-50 border border-zinc-200/90 hover:border-red-200 text-zinc-800 hover:text-red-600'
            : 'bg-[#0f294a] hover:bg-[#173b69] text-white shadow-sm hover:shadow'
        }`}
      >
        {loading ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
            <span>{isSmall ? '...' : isFollowing ? 'Following' : 'Updating'}</span>
          </>
        ) : isFollowing ? (
          <>
            <span className="inline-flex items-center gap-1.5 group-hover:hidden">
              <UserCheck className="h-3.5 w-3.5 shrink-0" />
              <span>Following</span>
            </span>
            <span className="hidden group-hover:inline-flex items-center gap-1.5">
              <span>Unfollow</span>
            </span>
          </>
        ) : (
          <>
            <UserPlus className="h-3.5 w-3.5 shrink-0" />
            <span>Follow</span>
          </>
        )}
      </button>
      {error && (
        <p role="alert" className="mt-1 text-xs text-red-600 max-w-xs text-right">
          {error}
        </p>
      )}
    </div>
  );
}
