import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  Trash2,
  MapPin,
  Check,
  Flag,
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import UserAvatar from './UserAvatar';

export default function PollCard({ poll, onDelete }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const isClosed = Boolean(poll.is_expired || poll.is_closed);
  const options = Array.isArray(poll.options) ? poll.options : [];

  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(poll.likes || 0);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareCount, setShareCount] = useState(poll.share_count || 0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [voteCount, setVoteCount] = useState(poll.vote_count || 0);
  const [voteCountsByOption, setVoteCountsByOption] = useState({});
  const [voting, setVoting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [reported, setReported] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [author, setAuthor] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const loadUserState = async () => {
      const [{ data: votesData }] = await Promise.all([
        supabase
          .from('poll_votes')
          .select('option_id, user_id')
          .eq('poll_id', poll.id),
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

      if (user) {
        const [{ data: likeRow }, { data: saveRow }, { data: reportRow }] = await Promise.all([
          supabase
            .from('poll_likes')
            .select('id')
            .eq('poll_id', poll.id)
            .eq('user_id', user.id)
            .maybeSingle(),
          supabase
            .from('saved_polls')
            .select('id')
            .eq('poll_id', poll.id)
            .eq('user_id', user.id)
            .maybeSingle(),
          supabase
            .from('reports')
            .select('id')
            .eq('poll_id', poll.id)
            .eq('user_id', user.id)
            .maybeSingle(),
        ]);

        if (!cancelled) {
          setLiked(Boolean(likeRow));
          setSaved(Boolean(saveRow));
          setReported(Boolean(reportRow));
        }
      }

      if (poll.user_id) {
        const { data: profileData, error } = await supabase
          .from('profiles')
          .select('username, full_name, avatar_url')
          .eq('id', poll.user_id)
          .maybeSingle();

        if (!cancelled && !error) {
          if (profileData) {
            setAuthor(profileData);
          } else {
            setAuthor({ id: poll.user_id, username: null, full_name: null, avatar_url: null });
          }
        }
      }
    };

    loadUserState();
    return () => {
      cancelled = true;
    };
  }, [poll.id, user]);

  const requireAuth = () => {
    if (!user) {
      navigate('/login');
      return false;
    }
    return true;
  };

  const handleVote = async (optionIndex) => {
    if (isClosed || voting) return;
    if (!requireAuth()) return;

    setVoting(true);
    setErrorMsg('');

    const { error } = await supabase.from('poll_votes').upsert(
      {
        poll_id: poll.id,
        user_id: user.id,
        option_id: optionIndex,
      },
      { onConflict: 'user_id,poll_id' }
    );

    if (error) {
      setErrorMsg(
        error.message?.toLowerCase().includes('closed') ||
          error.message?.toLowerCase().includes('expired')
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
    if (!requireAuth()) return;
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
    if (!requireAuth()) return;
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
    if (!requireAuth() || reported || reporting) return;

    const reasonInput = window.prompt(
      'Why are you reporting this poll? (e.g., Spam, 18+ / NSFW, Hate speech, Harassment)'
    );
    if (!reasonInput || !reasonInput.trim()) return;

    setReporting(true);
    setErrorMsg('');

    const { error } = await supabase.from('reports').insert({
      user_id: user.id,
      poll_id: poll.id,
      reason: reasonInput.trim(),
    });

    if (error) {
      if (error.code === '23505') {
        setReported(true);
      } else {
        setErrorMsg('Could not submit report. Please try again.');
      }
    } else {
      setReported(true);
    }
    setReporting(false);
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/poll/${poll.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored if blocked
    }
    const { error } = await supabase.rpc('increment_poll_share_count', {
      target_poll_id: poll.id,
    });
    if (!error) setShareCount((c) => c + 1);
  };

  const handleDelete = async () => {
    if (!user || user.id !== poll.user_id) return;
    const confirmed = window.confirm('Delete this poll?');
    if (!confirmed) return;

    const { error } = await supabase.from('polls').delete().eq('id', poll.id);
    if (!error && onDelete) {
      onDelete(poll.id);
    }
  };

  const showResults = selectedOption !== null || isClosed;
  const formattedDate = poll.created_at
    ? new Date(poll.created_at).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })
    : '';

  return (
    <article className="group/card relative dn-card dn-card-interactive p-4 sm:p-5">
      {/* Meta row + compact hover quick micro-actions */}
      <div className="flex items-center justify-between gap-2 text-[12px] text-zinc-500 mb-2">
        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
          {poll.category && (
            <Link
              to={`/?category=${encodeURIComponent(poll.category)}`}
              className="px-2 py-0.5 rounded-full bg-[#0f294a]/[0.07] text-[#0f294a] font-semibold hover:bg-[#0f294a]/15 transition-colors truncate dn-focus-ring"
            >
              {poll.category}
            </Link>
          )}
          {poll.city && (
            <Link
              to={`/?city=${encodeURIComponent(poll.city)}`}
              className="inline-flex items-center gap-0.5 text-zinc-500 hover:text-zinc-900 hover:underline dn-focus-ring rounded"
            >
              <MapPin className="h-3 w-3 text-[#b91c3c]/70" />
              {poll.city}
            </Link>
          )}
          {formattedDate && (
            <>
              <span className="text-zinc-300">·</span>
              <span>{formattedDate}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Compact hover/focus quick save & share micro-actions */}
          <div className="hidden sm:flex items-center gap-0.5 opacity-0 group-hover/card:opacity-100 group-focus-within/card:opacity-100 transition-opacity duration-150">
            <button
              type="button"
              onClick={handleShare}
              title={copied ? 'Link copied' : 'Copy poll link'}
              aria-label="Quick share poll"
              className={`p-1.5 rounded-full transition-colors dn-focus-ring ${
                copied
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'text-zinc-400 hover:text-zinc-800 hover:bg-zinc-200/60'
              }`}
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleToggleSave}
              title={saved ? 'Remove from saved' : 'Save poll'}
              aria-label="Quick save poll"
              className={`p-1.5 rounded-full transition-colors dn-focus-ring ${
                saved
                  ? 'text-[#0f294a] bg-[#0f294a]/10'
                  : 'text-zinc-400 hover:text-zinc-800 hover:bg-zinc-200/60'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" fill={saved ? 'currentColor' : 'none'} />
            </button>
          </div>

          <span
            className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
              isClosed
                ? 'bg-zinc-100 text-zinc-500'
                : 'bg-emerald-50 text-emerald-700'
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${
                isClosed ? 'bg-zinc-400' : 'bg-emerald-500'
              }`}
            />
            {isClosed ? 'Closed' : 'Active'}
          </span>
        </div>
      </div>

      {/* Author row */}
      {author && (
        <div className="mb-2">
          <Link
            to={
              author.username
                ? `/profile/${encodeURIComponent(author.username)}`
                : `/profile/${poll.user_id}`
            }
            className="min-h-[36px] inline-flex items-center gap-2 py-1 group/author rounded-full dn-focus-ring"
            onClick={(e) => e.stopPropagation()}
          >
            <UserAvatar
              src={author.avatar_url}
              name={author.full_name}
              username={author.username}
              size="xs"
            />
            <span className="text-[13px] font-semibold text-zinc-700 group-hover/author:text-[#0f294a] group-hover/author:underline transition-colors">
              {author.full_name || author.username || 'User'}
            </span>
          </Link>
        </div>
      )}

      {/* Editorial question headline */}
      <Link to={`/poll/${poll.id}`} className="block mb-3 group/title rounded-lg dn-focus-ring">
        <h2 className="text-[16.5px] font-bold text-zinc-950 leading-snug tracking-tight group-hover/title:text-[#0f294a] transition-colors">
          {poll.question}
        </h2>
      </Link>

      {/* Optional poll image */}
      {poll.image_url && (
        <Link to={`/poll/${poll.id}`} className="block mb-3 overflow-hidden rounded-xl border border-zinc-200/80 dn-focus-ring">
          <img
            src={poll.image_url}
            alt={poll.question}
            className="w-full max-h-80 object-cover transition-transform duration-300 group-hover/card:scale-[1.01]"
            loading="lazy"
          />
        </Link>
      )}

      {/* Poll options — smooth hover lift, selected contrast, GPU-animated vote bars without layout shift */}
      <div className="space-y-2 mb-3">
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
                  className={`min-w-[3rem] text-right text-[12px] font-semibold tabular-nums shrink-0 transition-opacity duration-200 ${
                    showResults ? 'opacity-100' : 'opacity-0'
                  } ${isSelected ? 'text-[#0f294a]' : 'text-zinc-600'}`}
                >
                  {showResults ? `${pct}%` : ''}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <p role="alert" className="text-xs text-red-600 mb-2">
          {errorMsg}
        </p>
      )}

      {/* Action bar — 44x44px minimum touch targets */}
      <div className="flex items-center justify-between pt-1 text-[13px] text-zinc-500">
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

          <Link
            to={`/poll/${poll.id}`}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 rounded-full hover:bg-zinc-100 hover:text-zinc-900 transition-colors dn-focus-ring"
            aria-label="Comments"
          >
            <MessageCircle className="h-4 w-4 shrink-0" />
            <span className="tabular-nums">{poll.comments_count || 0}</span>
          </Link>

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
            <span className="tabular-nums">{copied ? 'Copied' : shareCount}</span>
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
            {reported && <span className="text-[11px] font-medium">Reported</span>}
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

          {user && user.id === poll.user_id && (
            <button
              type="button"
              onClick={handleDelete}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full hover:bg-red-50 hover:text-red-600 transition-colors dn-focus-ring"
              aria-label="Delete poll"
            >
              <Trash2 className="h-4 w-4 shrink-0" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
