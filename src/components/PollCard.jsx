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
          .select('option_index, user_id')
          .eq('poll_id', poll.id),
      ]);

      if (!cancelled && votesData) {
        const counts = {};
        let myVote = null;
        votesData.forEach((v) => {
          counts[v.option_index] = (counts[v.option_index] || 0) + 1;
          if (user && v.user_id === user.id) {
            myVote = v.option_index;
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

      // Fetch author information
      if (poll.user_id) {
        const { data: profileData, error } = await supabase
          .from('profiles')
          .select('username, full_name')
          .eq('id', poll.user_id)
          .maybeSingle();

        if (!cancelled && !error && profileData) {
          setAuthor(profileData);
        }
        // Handle case where author fetch fails - we don't want to leave author as null
        // when we have a user_id but couldn't fetch profile
        else if (!cancelled && poll.user_id && !profileData && !error) {
          // Set a default author object with just the ID for display purposes
          setAuthor({ id: poll.user_id, username: null, full_name: null });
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
        option_index: optionIndex,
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
    <article className="px-4 py-4 bg-white hover:bg-zinc-50/60 transition-colors">
      {/* Meta row — flat text like X/Reddit */}
      <div className="flex items-center justify-between gap-2 text-[13px] text-zinc-500 mb-1.5">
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
          {formattedDate && (
            <>
              <span>·</span>
              <span>{formattedDate}</span>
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

      {/* Author information */}
      {author && (
        <div className="mb-2">
          <Link
            to={author.username
              ? `/profile/${author.username}`
              : `/profile/${poll.user_id}`}
            className="text-sm font-medium text-[#0f294a] hover:underline"
            onClick={(e) => e.stopPropagation()}
          >
            {author.full_name || author.username || 'User'}
          </Link>
        </div>
      )}

      {/* Question */}
      <Link to={`/poll/${poll.id}`} className="block mb-3 group">
        <h2 className="text-[16px] font-semibold text-zinc-950 leading-snug group-hover:underline">
          {poll.question}
        </h2>
      </Link>

      {/* Optional poll image */}
      {poll.image_url && (
        <Link to={`/poll/${poll.id}`} className="block mb-3">
          <img
            src={poll.image_url}
            alt={poll.question}
            className="w-full max-h-80 object-cover rounded-xl border border-zinc-200"
            loading="lazy"
          />
        </Link>
      )}

      {/* Poll options — clean flat bars */}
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
              className={`relative w-full text-left px-3.5 py-2 rounded-lg border text-[14px] overflow-hidden transition-colors ${
                isSelected
                  ? 'border-[#0f294a] text-zinc-950 font-medium'
                  : 'border-zinc-200 text-zinc-800 hover:border-zinc-400'
              } ${isClosed ? 'cursor-default opacity-85' : 'cursor-pointer'}`}
            >
              {showResults && (
                <span
                  className={`absolute inset-y-0 left-0 transition-all duration-300 ${
                    isSelected ? 'bg-[#0f294a]/15' : 'bg-zinc-100'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              )}
              <span className="relative flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5">
                  {isSelected && <Check className="h-3.5 w-3.5 text-[#0f294a]" />}
                  {label}
                </span>
                {showResults && (
                  <span className="text-[12px] text-zinc-600 tabular-nums">
                    {pct}%
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {errorMsg && <p className="text-xs text-red-600 mb-2">{errorMsg}</p>}

      {/* Action bar — minimal X/Reddit style */}
      <div className="flex items-center justify-between pt-1 text-[13px] text-zinc-500">
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={handleToggleLike}
            className={`inline-flex items-center gap-1.5 hover:text-[#b91c3c] transition-colors ${
              liked ? 'text-[#b91c3c] font-medium' : ''
            }`}
            aria-label="Like poll"
          >
            <Heart className="h-4 w-4" fill={liked ? 'currentColor' : 'none'} />
            <span className="tabular-nums">{likesCount}</span>
          </button>

          <Link
            to={`/poll/${poll.id}`}
            className="inline-flex items-center gap-1.5 hover:text-zinc-900 transition-colors"
            aria-label="Comments"
          >
            <MessageCircle className="h-4 w-4" />
            <span className="tabular-nums">{poll.comments_count || 0}</span>
          </Link>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 hover:text-zinc-900 transition-colors"
            aria-label="Share poll"
          >
            <Share2 className="h-4 w-4" />
            <span className="tabular-nums">
              {copied ? 'Copied' : shareCount}
            </span>
          </button>

          <span className="text-[12px] text-zinc-400 tabular-nums">
            {voteCount} {voteCount === 1 ? 'vote' : 'votes'}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleReport}
            disabled={reported || reporting}
            className={`inline-flex items-center gap-1 text-[12px] hover:text-red-600 transition-colors ${
              reported ? 'text-red-600 cursor-default' : ''
            }`}
            aria-label={reported ? 'Reported' : 'Report poll'}
            title={reported ? 'You reported this poll' : 'Report poll'}
          >
            <Flag className="h-3.5 w-3.5" fill={reported ? 'currentColor' : 'none'} />
            {reported && <span>Reported</span>}
          </button>

          <button
            type="button"
            onClick={handleToggleSave}
            className={`hover:text-zinc-900 transition-colors ${
              saved ? 'text-[#0f294a]' : ''
            }`}
            aria-label="Save poll"
          >
            <Bookmark className="h-4 w-4" fill={saved ? 'currentColor' : 'none'} />
          </button>

          {user && user.id === poll.user_id && (
            <button
              type="button"
              onClick={handleDelete}
              className="hover:text-red-600 transition-colors"
              aria-label="Delete poll"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
