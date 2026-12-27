import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  Trash2,
  MapPin,
  Check,
  Send,
  Flag,
  Pencil,
  Lock,
} from 'lucide-react';
import Layout from '../components/Layout';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';

export default function PollDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [poll, setPoll] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareCount, setShareCount] = useState(0);
  const [reported, setReported] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [closingPoll, setClosingPoll] = useState(false);

  const [selectedOption, setSelectedOption] = useState(null);
  const [voteCount, setVoteCount] = useState(0);
  const [voteCountsByOption, setVoteCountsByOption] = useState({});
  const [voting, setVoting] = useState(false);
  const [voteError, setVoteError] = useState('');

  const [comments, setComments] = useState([]);
  const [commentsCount, setCommentsCount] = useState(0);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [commentError, setCommentError] = useState('');
  const [deletingCommentId, setDeletingCommentId] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const loadPoll = async () => {
      setLoading(true);
      setErrorMsg('');

      const { data: pollData, error: pollError } = await supabase
        .from('polls_with_meta')
        .select('*')
        .eq('id', id)
        .single();

      if (cancelled) return;

      if (pollError || !pollData) {
        setErrorMsg('Poll not found.');
        setLoading(false);
        return;
      }

      setPoll(pollData);
      setLikesCount(pollData.likes || 0);
      setShareCount(pollData.share_count || 0);
      setVoteCount(pollData.vote_count || 0);
      setCommentsCount(pollData.comments_count || 0);

      const [{ data: votesData }, { data: commentsData }] = await Promise.all([
        supabase
          .from('poll_votes')
          .select('option_id, user_id')
          .eq('poll_id', id),
        supabase
          .from('comments')
          .select('*')
          .eq('poll_id', id)
          .order('created_at', { ascending: true }),
      ]);

      if (!cancelled && votesData) {
        const counts = {};
        let myVote = null;
        votesData.forEach((v) => {
          counts[v.option_id] = (counts[v.option_id] || 0) + 1;
          if (user && v.user_id === user.id) {
            myVote = v.option_id;
          }
        });
        setVoteCountsByOption(counts);
        setVoteCount(votesData.length);
        setSelectedOption(myVote);
      }

      if (!cancelled && commentsData) {
        setComments(commentsData);
        setCommentsCount(commentsData.length);
      }

      if (user) {
        const [{ data: likeRow }, { data: saveRow }, { data: reportRow }] = await Promise.all([
          supabase
            .from('poll_likes')
            .select('id')
            .eq('poll_id', id)
            .eq('user_id', user.id)
            .maybeSingle(),
          supabase
            .from('saved_polls')
            .select('id')
            .eq('poll_id', id)
            .eq('user_id', user.id)
            .maybeSingle(),
          supabase
            .from('reports')
            .select('id')
            .eq('poll_id', id)
            .eq('user_id', user.id)
            .maybeSingle(),
        ]);

        if (!cancelled) {
          setLiked(Boolean(likeRow));
          setSaved(Boolean(saveRow));
          setReported(Boolean(reportRow));
        }
      }

      setLoading(false);
    };

    loadPoll();
    return () => {
      cancelled = true;
    };
  }, [id, user]);

  const requireAuth = () => {
    if (!user) {
      navigate('/login');
      return false;
    }
    return true;
  };

  const isClosed = Boolean(poll?.is_expired || poll?.is_closed);
  const isOwner = Boolean(user && poll && user.id === poll.user_id);
  const options = Array.isArray(poll?.options) ? poll.options : [];
  const showResults = selectedOption !== null || isClosed;

  const handleVote = async (optionIndex) => {
    if (!poll || isClosed || voting) return;
    if (!requireAuth()) return;

    setVoting(true);
    setVoteError('');

    const { error } = await supabase.from('poll_votes').upsert(
      {
        poll_id: poll.id,
        user_id: user.id,
        option_id: optionIndex,
      },
      { onConflict: 'user_id,poll_id' }
    );

    if (error) {
      const msg = error.message?.toLowerCase() || '';
      setVoteError(
        msg.includes('closed') || msg.includes('expired')
          ? 'This poll is closed for voting.'
          : 'Could not save your vote. Please try again.'
      );
      setVoting(false);
      return;
    }

    setVoteCountsByOption((prev) => {
      const next = { ...prev };
      if (selectedOption !== null && selectedOption !== optionIndex) {
        next[selectedOption] = Math.max(0, (next[selectedOption] || 1) - 1);
      }
      if (selectedOption !== optionIndex) {
        next[optionIndex] = (next[optionIndex] || 0) + 1;
      }
      return next;
    });
    if (selectedOption === null) {
      setVoteCount((c) => c + 1);
    }
    setSelectedOption(optionIndex);
    setVoting(false);
  };

  const handleToggleLike = async () => {
    if (!poll || !requireAuth()) return;
    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikesCount((c) => Math.max(0, c + (nextLiked ? 1 : -1)));

    if (nextLiked) {
      const { error } = await supabase
        .from('poll_likes')
        .insert({ user_id: user.id, poll_id: poll.id });
      if (error) {
        setLiked(!nextLiked);
        setLikesCount((c) => Math.max(0, c - 1));
      }
    } else {
      const { error } = await supabase
        .from('poll_likes')
        .delete()
        .eq('user_id', user.id)
        .eq('poll_id', poll.id);
      if (error) {
        setLiked(!nextLiked);
        setLikesCount((c) => c + 1);
      }
    }
  };

  const handleToggleSave = async () => {
    if (!poll || !requireAuth()) return;
    const nextSaved = !saved;
    setSaved(nextSaved);

    if (nextSaved) {
      const { error } = await supabase
        .from('saved_polls')
        .insert({ user_id: user.id, poll_id: poll.id });
      if (error) setSaved(!nextSaved);
    } else {
      const { error } = await supabase
        .from('saved_polls')
        .delete()
        .eq('user_id', user.id)
        .eq('poll_id', poll.id);
      if (error) setSaved(!nextSaved);
    }
  };

  const handleReport = async () => {
    if (!poll || !requireAuth() || reported || reporting) return;

    const reasonInput = window.prompt(
      'Why are you reporting this poll? (e.g., Spam, 18+ / NSFW, Hate speech, Harassment)'
    );
    if (!reasonInput || !reasonInput.trim()) return;

    setReporting(true);
    setVoteError('');

    const { error } = await supabase.from('reports').insert({
      user_id: user.id,
      poll_id: poll.id,
      reason: reasonInput.trim(),
    });

    if (error) {
      if (error.code === '23505') {
        setReported(true);
      } else {
        setVoteError('Could not submit report. Please try again.');
      }
    } else {
      setReported(true);
    }
    setReporting(false);
  };

  const handleShare = async () => {
    if (!poll) return;
    const url = `${window.location.origin}/poll/${poll.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore if clipboard is blocked
    }
    const { error } = await supabase.rpc('increment_poll_share_count', {
      target_poll_id: poll.id,
    });
    if (!error) setShareCount((c) => c + 1);
  };

  const handleClosePoll = async () => {
    if (!isOwner || isClosed || closingPoll) return;
    if (!window.confirm('Close this poll? No one will be able to vote after closing.')) return;

    setClosingPoll(true);
    setVoteError('');

    const { error } = await supabase
      .from('polls')
      .update({ is_closed: true })
      .eq('id', poll.id);

    if (error) {
      setVoteError('Could not close poll. Please try again.');
    } else {
      setPoll((prev) => (prev ? { ...prev, is_closed: true } : prev));
    }
    setClosingPoll(false);
  };

  const handleDeletePoll = async () => {
    if (!isOwner) return;
    if (!window.confirm('Delete this poll?')) return;

    const { error } = await supabase.from('polls').delete().eq('id', poll.id);
    if (!error) {
      navigate('/');
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!requireAuth()) return;
    const text = commentText.trim();
    if (!text || submittingComment) return;

    setSubmittingComment(true);
    setCommentError('');

    const { data, error } = await supabase
      .from('comments')
      .insert({
        poll_id: poll.id,
        user_id: user.id,
        content: text,
      })
      .select()
      .single();

    if (error) {
      setCommentError(error.message || 'Could not post your comment. Please try again.');
      setSubmittingComment(false);
      return;
    }

    setComments((prev) => [...prev, data]);
    setCommentsCount((c) => c + 1);
    setCommentText('');
    setSubmittingComment(false);
  };

  const handleDeleteComment = async (commentId) => {
    if (!user || deletingCommentId) return;
    if (!window.confirm('Delete this reply?')) return;

    setDeletingCommentId(commentId);
    setCommentError('');

    const { error } = await supabase
      .from('comments')
      .delete()
      .eq('id', commentId)
      .eq('user_id', user.id);

    if (error) {
      setCommentError('Could not delete reply. Please try again.');
    } else {
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      setCommentsCount((c) => Math.max(0, c - 1));
    }
    setDeletingCommentId(null);
  };

  const formatDate = (dateStr) =>
    dateStr
      ? new Date(dateStr).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        })
      : '';

  return (
    <Layout>
      <div className="min-h-screen bg-white">
        {/* Frosted sticky top header */}
        <div className="sticky top-14 lg:top-0 z-10 dn-frosted border-b border-zinc-200/80 px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 min-w-0">
            <Link
              to="/"
              className="h-11 w-11 -ml-2 rounded-full inline-flex items-center justify-center text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors dn-focus-ring"
              aria-label="Back to feed"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <h1 className="text-[17px] font-bold text-zinc-900 truncate">Poll</h1>
          </div>

          {isOwner && (
            <div className="flex items-center gap-2 shrink-0">
              <Link
                to={`/edit/${poll.id}`}
                className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-700 hover:text-zinc-950 px-3.5 py-2 rounded-full border border-zinc-200 hover:bg-zinc-50 transition-colors dn-focus-ring"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit</span>
              </Link>
              {!isClosed && (
                <button
                  type="button"
                  onClick={handleClosePoll}
                  disabled={closingPoll}
                  className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hover:text-amber-800 px-3.5 py-2 rounded-full border border-amber-200 bg-amber-50 hover:bg-amber-100 disabled:opacity-50 transition-colors dn-focus-ring"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>{closingPoll ? 'Closing...' : 'Close'}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {loading ? (
          <div aria-label="Loading poll" className="px-4 py-6 space-y-4 animate-pulse">
            <div className="flex items-center gap-2">
              <div className="h-5 w-16 rounded-full bg-zinc-200" />
              <div className="h-4 w-24 rounded bg-zinc-100" />
            </div>
            <div className="h-7 w-4/5 rounded bg-zinc-200" />
            <div className="space-y-2.5 pt-2">
              <div className="h-12 w-full rounded-xl bg-zinc-100" />
              <div className="h-12 w-full rounded-xl bg-zinc-100" />
              <div className="h-12 w-full rounded-xl bg-zinc-100" />
            </div>
          </div>
        ) : errorMsg || !poll ? (
          <div className="px-4 py-12 text-center space-y-2">
            <p className="text-sm text-zinc-600">{errorMsg || 'Poll not found.'}</p>
            <Link to="/" className="text-xs font-semibold text-[#0f294a] hover:underline">
              Back to Home
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-zinc-200">
            {/* Main poll section */}
            <article className="px-4 py-5">
              {/* Meta row */}
              <div className="flex items-center justify-between gap-2 text-[13px] text-zinc-500 mb-2">
                <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                  {poll.category && (
                    <Link
                      to={`/?category=${encodeURIComponent(poll.category)}`}
                      className="font-semibold text-zinc-900 hover:underline truncate"
                    >
                      {poll.category}
                    </Link>
                  )}
                  {poll.city && (
                    <>
                      <span>·</span>
                      <Link
                        to={`/?city=${encodeURIComponent(poll.city)}`}
                        className="inline-flex items-center gap-0.5 hover:underline"
                      >
                        <MapPin className="h-3 w-3 text-zinc-400" />
                        {poll.city}
                      </Link>
                    </>
                  )}
                  {poll.created_at && (
                    <>
                      <span>·</span>
                      <span>{formatDate(poll.created_at)}</span>
                    </>
                  )}
                </div>

                <span
                  className={`text-[11px] font-medium ${
                    isClosed ? 'text-zinc-400' : 'text-emerald-700'
                  }`}
                >
                  {isClosed ? 'Closed' : 'Active'}
                </span>
              </div>

              {/* Question */}
              <h2 className="text-[20px] font-bold text-zinc-950 leading-snug mb-3">
                {poll.question}
              </h2>

              {/* Optional image */}
              {poll.image_url && (
                <img
                  src={poll.image_url}
                  alt={poll.question}
                  className="w-full max-h-96 object-cover rounded-xl border border-zinc-200 mb-4"
                />
              )}

              {/* Voting options — smooth hover lift, selected contrast, GPU-animated vote bar */}
              <div className="space-y-2.5 mb-3">
                {options.map((opt, idx) => {
                  const label = typeof opt === 'string' ? opt : opt?.text || `Option ${idx + 1}`;
                  const count = voteCountsByOption[idx] || 0;
                  const pct = voteCount > 0 ? Math.round((count / voteCount) * 100) : 0;
                  const isSelected = selectedOption === idx;

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleVote(idx)}
                      disabled={isClosed || voting}
                      aria-pressed={isSelected}
                      className={`dn-poll-option dn-focus-ring w-full min-h-[48px] text-left px-4 py-3 rounded-xl border text-[14px] overflow-hidden bg-white ${
                        isSelected
                          ? 'border-[#0f294a] ring-1 ring-[#0f294a]/20 text-zinc-950 font-semibold'
                          : 'border-zinc-200/90 text-zinc-800 hover:border-zinc-300 hover:bg-zinc-50/40'
                      } ${isClosed ? 'cursor-default opacity-90' : 'cursor-pointer'}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`dn-vote-bar pointer-events-none absolute inset-0 w-full ${
                          isSelected ? 'bg-[#0f294a]/[0.13]' : 'bg-zinc-100/95'
                        }`}
                        style={{
                          transform: `scaleX(${showResults ? pct / 100 : 0})`,
                          opacity: showResults ? 1 : 0,
                        }}
                      />
                      <span className="relative flex items-center justify-between gap-3">
                        <span className="inline-flex items-center gap-2 min-w-0">
                          {isSelected && (
                            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#0f294a] text-white">
                              <Check className="h-2.5 w-2.5" strokeWidth={3} />
                            </span>
                          )}
                          <span className="leading-snug">{label}</span>
                        </span>
                        <span
                          className={`min-w-[4.75rem] text-right text-[12px] font-semibold tabular-nums shrink-0 transition-opacity duration-200 ${
                            showResults ? 'opacity-100' : 'opacity-0'
                          } ${isSelected ? 'text-[#0f294a]' : 'text-zinc-600'}`}
                        >
                          {showResults ? `${pct}% (${count})` : ''}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {voteError && <p className="text-xs text-red-600 mb-3">{voteError}</p>}

              {/* Action bar — 44x44px minimum touch targets */}
              <div className="flex items-center justify-between pt-2 text-[13px] text-zinc-500">
                <div className="flex items-center gap-1 sm:gap-2">
                  <button
                    type="button"
                    onClick={handleToggleLike}
                    className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 -ml-2 rounded-full hover:bg-rose-50 hover:text-[#b91c3c] transition-colors dn-focus-ring ${
                      liked ? 'text-[#b91c3c] font-semibold' : ''
                    }`}
                    aria-label="Like poll"
                    aria-pressed={liked}
                  >
                    <Heart className="h-4 w-4 shrink-0" fill={liked ? 'currentColor' : 'none'} />
                    <span className="tabular-nums">{likesCount}</span>
                  </button>

                  <span className="min-h-[44px] inline-flex items-center gap-1.5 px-2">
                    <MessageCircle className="h-4 w-4 shrink-0" />
                    <span className="tabular-nums">{commentsCount}</span>
                  </span>

                  <button
                    type="button"
                    onClick={handleShare}
                    className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 rounded-full transition-colors dn-focus-ring ${
                      copied
                        ? 'text-emerald-700 bg-emerald-50 font-medium'
                        : 'hover:bg-zinc-100 hover:text-zinc-900'
                    }`}
                    aria-label="Share poll"
                  >
                    {copied ? <Check className="h-4 w-4 shrink-0" /> : <Share2 className="h-4 w-4 shrink-0" />}
                    <span className="tabular-nums">
                      {copied ? 'Copied' : shareCount}
                    </span>
                  </button>

                  <span className="text-[12px] text-zinc-400 tabular-nums pl-1">
                    {voteCount} {voteCount === 1 ? 'vote' : 'votes'}
                  </span>
                </div>

                <div className="flex items-center gap-0.5 -mr-1.5">
                  <button
                    type="button"
                    onClick={handleReport}
                    disabled={reported || reporting}
                    className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1 px-2 rounded-full text-[12px] hover:bg-red-50 hover:text-red-600 transition-colors dn-focus-ring ${
                      reported ? 'text-red-600 cursor-default' : ''
                    }`}
                    aria-label={reported ? 'Reported' : 'Report poll'}
                    title={reported ? 'You reported this poll' : 'Report poll'}
                  >
                    <Flag className="h-4 w-4 shrink-0" fill={reported ? 'currentColor' : 'none'} />
                    {reported && <span>Reported</span>}
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleSave}
                    className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full hover:bg-zinc-100 hover:text-zinc-900 transition-colors dn-focus-ring ${
                      saved ? 'text-[#0f294a]' : ''
                    }`}
                    aria-label="Save poll"
                    aria-pressed={saved}
                  >
                    <Bookmark className="h-4 w-4 shrink-0" fill={saved ? 'currentColor' : 'none'} />
                  </button>

                  {isOwner && (
                    <button
                      type="button"
                      onClick={handleDeletePoll}
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full hover:bg-red-50 hover:text-red-600 transition-colors dn-focus-ring"
                      aria-label="Delete poll"
                    >
                      <Trash2 className="h-4 w-4 shrink-0" />
                    </button>
                  )}
                </div>
              </div>
            </article>

            {/* Comment composer */}
            <section className="px-4 py-4">
              {user ? (
                <form onSubmit={handleAddComment} className="space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Write a reply..."
                      className="flex-1 min-h-[44px] text-sm bg-zinc-100 rounded-full px-4 py-2.5 border border-transparent focus:bg-white focus:border-zinc-300 focus:outline-none transition-colors"
                    />
                    <button
                      type="submit"
                      disabled={submittingComment || !commentText.trim()}
                      className="h-11 w-11 shrink-0 inline-flex items-center justify-center rounded-full bg-[#0f294a] text-white hover:bg-[#0a1d36] disabled:opacity-40 transition-colors dn-focus-ring"
                      aria-label="Post reply"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </div>
                  {commentError && (
                    <p role="alert" className="text-xs text-red-600 pl-2">{commentError}</p>
                  )}
                </form>
              ) : (
                <p className="text-sm text-zinc-600">
                  <Link to="/login" className="font-semibold text-[#0f294a] hover:underline">
                    Log in
                  </Link>{' '}
                  to join the conversation.
                </p>
              )}
            </section>

            {/* Comments list */}
            <section>
              <div className="px-4 py-2.5 border-b border-zinc-100 text-xs font-semibold text-zinc-500">
                Replies ({commentsCount})
              </div>

              {comments.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-zinc-500">
                  No replies yet. Be the first to comment.
                </div>
              ) : (
                <div className="divide-y divide-zinc-100">
                  {comments.map((comment) => {
                    const isCommentOwner = Boolean(user && user.id === comment.user_id);
                    return (
                      <div key={comment.id} className="px-4 py-3.5 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
                          <span>{formatDate(comment.created_at)}</span>
                          {isCommentOwner && (
                            <button
                              type="button"
                              onClick={() => handleDeleteComment(comment.id)}
                              disabled={deletingCommentId === comment.id}
                              className="h-11 w-11 -mr-2 inline-flex items-center justify-center rounded-full text-zinc-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40 transition-colors dn-focus-ring"
                              aria-label="Delete reply"
                              title="Delete reply"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                        <p className="text-[14px] text-zinc-800 leading-relaxed whitespace-pre-wrap">
                          {comment.content || comment.text}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </Layout>
  );
}
