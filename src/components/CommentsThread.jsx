import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Send, Trash2, CornerDownRight, AlertCircle, Loader2, X } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';

function formatShortTime(ts) {
  if (!ts) return '';
  const diffSec = Math.floor((Date.now() - new Date(ts).getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h`;
  return new Date(ts).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export default function CommentsThread({
  pollId = null,
  postId = null,
  compact = false,
  onCountChange,
}) {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [replyingTo, setReplyingTo] = useState(null); // { id, author }
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!pollId && !postId) return;
    let cancelled = false;

    const loadComments = async () => {
      setLoading(true);
      setError('');

      let query = supabase
        .from('comments')
        .select('id, poll_id, post_id, parent_id, user_id, author, content, created_at')
        .order('created_at', { ascending: true });

      query = pollId ? query.eq('poll_id', pollId) : query.eq('post_id', postId);

      const { data, error: fetchError } = await query;
      if (cancelled) return;

      if (fetchError) {
        setError(fetchError.message || 'Could not load replies.');
      } else {
        const list = data || [];
        setComments(list);
        onCountChange?.(list.length);
      }
      setLoading(false);
    };

    loadComments();
    return () => {
      cancelled = true;
    };
  }, [pollId, postId]);

  const { topLevel, repliesByParent } = useMemo(() => {
    const map = new Map();
    const roots = [];
    const byId = new Map(comments.map((c) => [c.id, c]));

    comments.forEach((c) => {
      if (c.parent_id && byId.has(c.parent_id)) {
        // Flatten deeper nesting to 1 visual level under the root parent
        let rootId = c.parent_id;
        let guard = 0;
        while (byId.get(rootId)?.parent_id && guard < 10) {
          rootId = byId.get(rootId).parent_id;
          guard += 1;
        }
        if (!map.has(rootId)) map.set(rootId, []);
        map.get(rootId).push(c);
      } else {
        roots.push(c);
      }
    });

    return { topLevel: roots, repliesByParent: map };
  }, [comments]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }

    const trimmed = text.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    setError('');

    const displayAuthor =
      profile?.full_name ||
      (profile?.username ? `@${profile.username}` : null) ||
      user.user_metadata?.full_name ||
      'Member';

    const payload = {
      user_id: user.id,
      author: displayAuthor,
      content: trimmed,
      parent_id: replyingTo?.id || null,
      ...(pollId ? { poll_id: pollId } : { post_id: postId }),
    };

    const { data, error: insertError } = await supabase
      .from('comments')
      .insert(payload)
      .select('id, poll_id, post_id, parent_id, user_id, author, content, created_at')
      .single();

    if (insertError) {
      setError(insertError.message || 'Could not post reply. Please try again.');
      setSubmitting(false);
      return;
    }

    setComments((prev) => {
      const next = [...prev, data];
      onCountChange?.(next.length);
      return next;
    });
    setText('');
    setReplyingTo(null);
    setSubmitting(false);
  };

  const handleDelete = async (commentId) => {
    if (!user || deletingId) return;
    if (!window.confirm('Delete this reply?')) return;

    setDeletingId(commentId);
    setError('');

    const { error: deleteError } = await supabase
      .from('comments')
      .delete()
      .eq('id', commentId)
      .eq('user_id', user.id);

    if (deleteError) {
      setError(deleteError.message || 'Could not delete reply.');
    } else {
      setComments((prev) => {
        const toRemove = new Set([commentId]);
        let added = true;
        while (added) {
          added = false;
          for (const c of prev) {
            if (c.parent_id && toRemove.has(c.parent_id) && !toRemove.has(c.id)) {
              toRemove.add(c.id);
              added = true;
            }
          }
        }
        const next = prev.filter((c) => !toRemove.has(c.id));
        onCountChange?.(next.length);
        return next;
      });
    }
    setDeletingId(null);
  };

  return (
    <div className={compact ? 'pt-3 mt-2 border-t border-zinc-100 space-y-3' : 'space-y-4'}>
      {/* Composer */}
      {user ? (
        <form onSubmit={handleSubmit} className="space-y-2">
          {replyingTo && (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-[#0f294a]/[0.06] px-3 py-1.5 text-xs text-[#0f294a]">
              <span className="inline-flex items-center gap-1.5 font-medium truncate">
                <CornerDownRight className="h-3.5 w-3.5 shrink-0" />
                Replying to <strong className="truncate">{replyingTo.author || 'Member'}</strong>
              </span>
              <button
                type="button"
                onClick={() => setReplyingTo(null)}
                aria-label="Cancel reply target"
                className="h-8 w-8 -mr-1.5 rounded-full inline-flex items-center justify-center hover:bg-[#0f294a]/10 dn-focus-ring"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={
                replyingTo
                  ? `Reply to ${replyingTo.author || 'Member'}...`
                  : 'Write a comment...'
              }
              className="flex-1 min-h-[44px] text-sm bg-zinc-100 rounded-full px-4 py-2.5 border border-transparent focus:bg-white focus:border-zinc-300 focus:outline-none transition-colors"
            />
            <button
              type="submit"
              disabled={submitting || !text.trim()}
              aria-label="Post reply"
              className="h-11 w-11 shrink-0 inline-flex items-center justify-center rounded-full bg-[#0f294a] text-white hover:bg-[#173b69] disabled:opacity-40 transition-colors dn-focus-ring"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </div>
        </form>
      ) : (
        <p className="text-xs text-zinc-600">
          <Link to="/login" className="font-semibold text-[#0f294a] hover:underline">
            Sign in
          </Link>{' '}
          to join the conversation.
        </p>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="space-y-2.5 animate-pulse" aria-label="Loading comments">
          <div className="h-10 rounded-xl bg-zinc-100" />
          <div className="h-10 rounded-xl bg-zinc-100 w-5/6" />
        </div>
      ) : topLevel.length === 0 ? (
        <p className="text-xs text-zinc-500 py-2">
          No comments yet. Be the first to reply.
        </p>
      ) : (
        <div className="space-y-2.5">
          {topLevel.map((comment) => {
            const isOwner = Boolean(user && user.id === comment.user_id);
            const nested = repliesByParent.get(comment.id) || [];

            return (
              <div
                key={comment.id}
                className="rounded-xl border border-zinc-100 bg-zinc-50/60 px-3.5 py-2.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                      <span className="font-semibold text-zinc-900 truncate">
                        {comment.author || 'Member'}
                      </span>
                      <span className="text-zinc-300">·</span>
                      <span className="tabular-nums shrink-0">
                        {formatShortTime(comment.created_at)}
                      </span>
                    </div>
                    <p className="mt-1 text-[13.5px] text-zinc-800 leading-relaxed whitespace-pre-wrap break-words">
                      {comment.content}
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setReplyingTo({
                            id: comment.id,
                            author: comment.author || 'Member',
                          })
                        }
                        className="min-h-[36px] px-2 -ml-2 rounded-lg text-xs font-semibold text-zinc-500 hover:text-[#0f294a] hover:bg-zinc-200/50 inline-flex items-center gap-1 transition-colors dn-focus-ring"
                      >
                        <CornerDownRight className="h-3.5 w-3.5" />
                        <span>Reply</span>
                      </button>
                    </div>
                  </div>

                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => handleDelete(comment.id)}
                      disabled={deletingId === comment.id}
                      aria-label="Delete comment"
                      className="h-11 w-11 -mr-2 -mt-1 shrink-0 inline-flex items-center justify-center rounded-full text-zinc-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-40 transition-colors dn-focus-ring"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* Nested replies */}
                {nested.length > 0 && (
                  <div className="pl-3.5 ml-1 border-l-2 border-zinc-200/90 space-y-2 pt-1">
                    {nested.map((reply) => {
                      const isReplyOwner = Boolean(user && user.id === reply.user_id);
                      return (
                        <div
                          key={reply.id}
                          className="flex items-start justify-between gap-2 bg-white rounded-xl border border-zinc-200/70 px-3 py-2"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                              <span className="font-semibold text-zinc-900 truncate">
                                {reply.author || 'Member'}
                              </span>
                              <span className="text-zinc-300">·</span>
                              <span className="tabular-nums shrink-0">
                                {formatShortTime(reply.created_at)}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[13px] text-zinc-800 leading-relaxed whitespace-pre-wrap break-words">
                              {reply.content}
                            </p>
                          </div>
                          {isReplyOwner && (
                            <button
                              type="button"
                              onClick={() => handleDelete(reply.id)}
                              disabled={deletingId === reply.id}
                              aria-label="Delete nested reply"
                              className="h-10 w-10 -mr-1.5 -mt-1 shrink-0 inline-flex items-center justify-center rounded-full text-zinc-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-40 transition-colors dn-focus-ring"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
