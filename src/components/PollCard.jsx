import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  Link2,
  Trash2,
  MapPin,
  Check,
  Flag,
  MoreHorizontal,
  AlertCircle,
  Info,
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import UserAvatar from './UserAvatar';
import PollOptionList from './PollOptionList';
import ShareModal from './ShareModal';
import {
  getPollStatus,
  buildPollVoteTallies,
  resolveOptionIndex,
} from '../lib/pollHelpers';
import { collectPollMediaUrls, removeStorageUrls } from '../lib/storageHelpers';

export default function PollCard({ poll, onDelete, variant = 'feed' }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const copyTimerRef = useRef(null);
  const menuRef = useRef(null);

  const [localClosed, setLocalClosed] = useState(false);
  const pollStatus = getPollStatus(
    localClosed ? { ...poll, is_closed: true } : poll
  );
  const isClosed = pollStatus.isClosed;
  const isResearch = poll.poll_kind === 'research';
  const isPublicVoters = poll.vote_visibility === 'public_voters';
  const options = Array.isArray(poll.options) ? poll.options : [];

  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(poll.likes || 0);
  const [liking, setLiking] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareCount, setShareCount] = useState(poll.share_count || 0);
  const initialTallies = buildPollVoteTallies(options, [], poll.vote_count || 0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [voteCount, setVoteCount] = useState(initialTallies.total);
  const [voteCountsByOption, setVoteCountsByOption] = useState(initialTallies.counts);
  const [voting, setVoting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [reported, setReported] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [author, setAuthor] = useState(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  useEffect(() => {
    let cancelled = false;

    const loadUserState = async () => {
      // Never select raw voter user_ids on anonymous polls
      const [tallyRes, myVoteRes] = await Promise.all([
        supabase
          .from('poll_votes')
          .select('option_id')
          .eq('poll_id', poll.id),
        user
          ? supabase
              .from('poll_votes')
              .select('option_id')
              .eq('poll_id', poll.id)
              .eq('user_id', user.id)
              .maybeSingle()
          : Promise.resolve({ data: null, error: null }),
      ]);

      if (!cancelled && tallyRes.data) {
        const { counts, total } = buildPollVoteTallies(
          poll.options,
          tallyRes.data,
          poll.vote_count || 0
        );
        setVoteCountsByOption(counts);
        setVoteCount(total);
        setSelectedOption(
          myVoteRes.data?.option_id !== undefined && myVoteRes.data?.option_id !== null
            ? resolveOptionIndex(poll.options, myVoteRes.data.option_id)
            : null
        );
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
  }, [poll.id, poll.user_id, user]);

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

    const optionKey = String(optionIndex);
    if (selectedOption === optionKey) return;

    setVoting(true);
    setErrorMsg('');

    const { error } = await supabase.from('poll_votes').upsert(
      {
        poll_id: poll.id,
        user_id: user.id,
        option_id: optionKey,
      },
      { onConflict: 'poll_id,user_id' }
    );

    if (error) {
      const msg = error.message?.toLowerCase() || '';
      if (msg.includes('closed') || msg.includes('expired')) {
        setLocalClosed(true);
        setErrorMsg('Voting is closed for this poll.');
      } else {
        setErrorMsg(error.message || 'Could not save your vote. Please try again.');
      }
      setVoting(false);
      return;
    }

    setVoteCountsByOption((prev) => {
      const next = { ...prev };
      if (selectedOption !== null && selectedOption !== optionKey) {
        next[selectedOption] = Math.max(0, (next[selectedOption] || 1) - 1);
      }
      if (selectedOption !== optionKey) {
        next[optionKey] = (next[optionKey] || 0) + 1;
      }
      return next;
    });
    if (selectedOption === null) {
      setVoteCount((c) => c + 1);
    }
    setSelectedOption(optionKey);
    setVoting(false);
  };

  const handleToggleLike = async () => {
    if (!requireAuth() || liking) return;
    setLiking(true);
    setErrorMsg('');
    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikesCount((c) => Math.max(0, c + (nextLiked ? 1 : -1)));

    try {
      if (nextLiked) {
        const { error } = await supabase
          .from('poll_likes')
          .insert({ user_id: user.id, poll_id: poll.id });
        if (error && error.code !== '23505') {
          setLiked(!nextLiked);
          setLikesCount((c) => Math.max(0, c - 1));
          setErrorMsg('Could not update like. Please try again.');
        } else if (error?.code === '23505') {
          setLikesCount((c) => Math.max(1, c - 1));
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
          setErrorMsg('Could not update like. Please try again.');
        }
      }
    } finally {
      setLiking(false);
    }
  };

  const handleToggleSave = async () => {
    if (!requireAuth() || saving) return;
    setSaving(true);
    setErrorMsg('');
    const nextSaved = !saved;
    setSaved(nextSaved);

    try {
      if (nextSaved) {
        const { error } = await supabase
          .from('saved_polls')
          .insert({ user_id: user.id, poll_id: poll.id });
        if (error && error.code !== '23505') {
          setSaved(!nextSaved);
          setErrorMsg('Could not save this poll. Please try again.');
        }
      } else {
        const { error } = await supabase
          .from('saved_polls')
          .delete()
          .eq('user_id', user.id)
          .eq('poll_id', poll.id);
        if (error) {
          setSaved(!nextSaved);
          setErrorMsg('Could not remove poll from saved list. Please try again.');
        }
      }
    } finally {
      setSaving(false);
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
        setErrorMsg(error.message || 'Could not submit report. Please try again.');
      }
    } else {
      setReported(true);
    }
    setReporting(false);
  };

  const recordPollShare = async () => {
    const { error } = await supabase.rpc('increment_poll_share_count', {
      target_poll_id: poll.id,
    });
    if (!error) setShareCount((c) => c + 1);
  };

  const handleQuickCopy = async () => {
    const url = `${window.location.origin}/poll/${poll.id}`;
    let copiedOk = false;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        copiedOk = true;
      }
    } catch {
      copiedOk = false;
    }

    if (!copiedOk) {
      try {
        const tempInput = document.createElement('textarea');
        tempInput.value = url;
        tempInput.setAttribute('readonly', '');
        tempInput.style.position = 'fixed';
        tempInput.style.opacity = '0';
        document.body.appendChild(tempInput);
        tempInput.select();
        copiedOk = document.execCommand('copy');
        document.body.removeChild(tempInput);
      } catch {
        copiedOk = false;
      }
    }

    if (copiedOk) {
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2200);
      await recordPollShare();
    } else {
      setErrorMsg('Could not copy poll link automatically.');
    }
  };

  const handleDelete = async () => {
    if (!user || user.id !== poll.user_id) return;
    const confirmed = window.confirm('Delete this poll?');
    if (!confirmed) return;

    setErrorMsg('');
    const mediaUrls = collectPollMediaUrls(poll);
    const { error } = await supabase.from('polls').delete().eq('id', poll.id);
    if (error) {
      setErrorMsg(error.message || 'Could not delete poll. Please try again.');
    } else {
      await removeStorageUrls(supabase, mediaUrls);
      if (onDelete) onDelete(poll.id);
    }
  };

  const showResults = selectedOption !== null || isClosed;
  const formattedDate = poll.created_at
    ? new Date(poll.created_at).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })
    : '';

  const containerClass =
    variant === 'card'
      ? 'group/card relative dn-card p-4 sm:p-5'
      : 'group/card relative px-4 py-4 sm:px-5 border-b border-slate-200/80 dark:border-slate-800/90 bg-white dark:bg-[#0B1120] hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors';

  const authorSlug = author?.username
    ? `/profile/${encodeURIComponent(author.username)}`
    : `/profile/${poll.user_id}`;

  return (
    <article className={containerClass}>
      {/* Uncluttered single top row: Author · Category · City · Time + ••• overflow menu */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0 flex-wrap text-[12.5px] text-slate-500 dark:text-slate-400">
          {author && (
            <Link
              to={authorSlug}
              className="inline-flex items-center gap-1.5 group/author rounded-full dn-focus-ring max-w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <UserAvatar
                src={author.avatar_url}
                name={author.full_name}
                username={author.username}
                size="xs"
              />
              <span className="font-bold text-[#1E293B] dark:text-slate-100 group-hover/author:underline truncate">
                {author.full_name || author.username || 'User'}
              </span>
            </Link>
          )}
          {author && (poll.category || poll.city || formattedDate) && (
            <span className="text-slate-300 dark:text-slate-600">·</span>
          )}
          {poll.category && (
            <Link
              to={`/?category=${encodeURIComponent(poll.category)}`}
              className="font-semibold text-[#526FF0] dark:text-[#8EA2FF] hover:underline truncate dn-focus-ring rounded"
            >
              {poll.category}
            </Link>
          )}
          {poll.city && (
            <>
              {poll.category && <span className="text-slate-300 dark:text-slate-600">·</span>}
              <Link
                to={`/?city=${encodeURIComponent(poll.city)}`}
                className="inline-flex items-center gap-0.5 hover:text-[#1E293B] dark:hover:text-white hover:underline dn-focus-ring rounded"
              >
                <MapPin className="h-3 w-3 text-[#526FF0] shrink-0" />
                <span>{poll.city}</span>
              </Link>
            </>
          )}
          {formattedDate && (
            <>
              {(poll.category || poll.city) && (
                <span className="text-slate-300 dark:text-slate-600">·</span>
              )}
              <span className="dn-tabular">{formattedDate}</span>
            </>
          )}
        </div>

        {/* ••• Overflow Menu (Copy link, Report, Delete) */}
        <div ref={menuRef} className="relative shrink-0 -mr-2 -mt-2">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="More poll options"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full text-slate-400 hover:text-[#1E293B] dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors dn-focus-ring"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              aria-label="Poll actions"
              className="absolute right-0 top-11 z-30 w-44 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#111827] py-1 shadow-lg"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  handleQuickCopy();
                }}
                className="w-full min-h-[44px] px-3.5 py-2 text-left text-xs font-semibold text-[#1E293B] dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#1E293B] inline-flex items-center gap-2.5 transition-colors dn-focus-ring"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Link2 className="h-4 w-4 text-slate-400" />}
                <span>{copied ? 'Link copied' : 'Copy link'}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                disabled={reported || reporting}
                onClick={() => {
                  setMenuOpen(false);
                  handleReport();
                }}
                className={`w-full min-h-[44px] px-3.5 py-2 text-left text-xs font-semibold inline-flex items-center gap-2.5 transition-colors dn-focus-ring ${
                  reported
                    ? 'text-slate-400 cursor-default'
                    : 'text-[#1E293B] dark:text-slate-100 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-400'
                }`}
              >
                <Flag className="h-4 w-4 shrink-0" fill={reported ? 'currentColor' : 'none'} />
                <span>{reported ? 'Reported' : 'Report poll'}</span>
              </button>

              {user && user.id === poll.user_id && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    handleDelete();
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 text-left text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 inline-flex items-center gap-2.5 transition-colors dn-focus-ring"
                >
                  <Trash2 className="h-4 w-4 shrink-0" />
                  <span>Delete poll</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Editorial question headline */}
      <Link to={`/poll/${poll.id}`} className="block mb-3 group/title rounded-lg dn-focus-ring">
        <h2 className="font-display text-[18px] sm:text-[19.5px] font-bold text-[#1E293B] dark:text-slate-50 leading-[1.3] tracking-[-0.02em] group-hover/title:text-[#526FF0] dark:group-hover/title:text-[#8EA2FF] transition-colors">
          {poll.question}
        </h2>
      </Link>

      {/* Optional single cover photo */}
      {poll.image_url && (
        <Link
          to={`/poll/${poll.id}`}
          className="block mb-3 overflow-hidden rounded-xl border border-zinc-200/80 dn-focus-ring"
        >
          <img
            src={poll.image_url}
            alt={poll.question}
            className="w-full max-h-80 object-cover transition-transform duration-300 group-hover/card:scale-[1.01]"
            loading="lazy"
          />
        </Link>
      )}

      {/* Poll options (visual photo grid or compact text rows) */}
      <div className="mb-3">
        <PollOptionList
          options={options}
          selectedOption={selectedOption}
          voteCount={voteCount}
          voteCountsByOption={voteCountsByOption}
          isClosed={isClosed}
          voting={voting}
          showResults={showResults}
          onVote={handleVote}
        />
      </div>

      {isResearch && poll.methodology_note && (
        <p className="mb-2.5 rounded-xl bg-indigo-50/60 dark:bg-[#526FF0]/10 border border-indigo-100 dark:border-[#526FF0]/30 px-3 py-2 text-[11.5px] text-indigo-950 dark:text-slate-200 leading-relaxed">
          <span className="font-semibold">Methodology:</span> {poll.methodology_note}
        </p>
      )}

      {showResults && (
        <p className="mb-2.5 flex items-start gap-1.5 text-[11px] text-zinc-500 leading-relaxed">
          <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-zinc-400" />
          <span>
            {isResearch
              ? 'Online self-selected responses — not a statistically representative national sample.'
              : 'Community poll results reflect participants here, not a scientific or representative sample.'}
          </span>
        </p>
      )}

      {copied && (
        <div
          role="status"
          aria-live="polite"
          className="mb-2 dn-toast"
        >
          <Check className="h-3.5 w-3.5 text-emerald-400" />
          <span>Link copied</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="mb-2 dn-alert-error"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Single-line quiet metadata summary below options */}
      <p className="text-[12px] text-slate-500 dark:text-slate-400 dn-tabular mb-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
        <span className="font-medium text-slate-700 dark:text-slate-300">
          {voteCount} {voteCount === 1 ? 'vote' : 'votes'}
        </span>
        <span className="text-slate-300 dark:text-slate-600">·</span>
        <span
          className={
            pollStatus.tone === 'urgent'
              ? 'text-amber-700 dark:text-amber-300 font-medium'
              : ''
          }
        >
          {pollStatus.label}
        </span>
        <span className="text-slate-300 dark:text-slate-600">·</span>
        <span className={isResearch ? 'text-[#526FF0] dark:text-[#9CB0FF] font-medium' : ''}>
          {isResearch ? 'Research' : 'Community'}
        </span>
        <span className="text-slate-300 dark:text-slate-600">·</span>
        <span>{isPublicVoters ? 'Public Voters' : 'Anonymous'}</span>
      </p>

      {/* X-style evenly spaced quiet inline action row */}
      <div className="flex items-center justify-between -mx-2 pt-0.5 text-[13px] text-slate-500 dark:text-slate-400">
        <button
          type="button"
          onClick={handleToggleLike}
          disabled={liking}
          className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 rounded-full hover:bg-[#EEF2FF] dark:hover:bg-[#526FF0]/16 hover:text-[#526FF0] dark:hover:text-[#93A8FF] transition-colors disabled:opacity-60 dn-focus-ring ${
            liked ? 'text-[#526FF0] dark:text-[#93A8FF] font-semibold' : ''
          }`}
          aria-label="Like poll"
          aria-pressed={liked}
        >
          <Heart className="h-[18px] w-[18px] shrink-0" fill={liked ? 'currentColor' : 'none'} />
          <span className="dn-tabular text-xs">{likesCount}</span>
        </button>

        <Link
          to={`/poll/${poll.id}`}
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 rounded-full hover:bg-[#526FF0]/10 hover:text-[#526FF0] dark:hover:text-[#8EA2FF] transition-colors dn-focus-ring"
          aria-label="Comments"
        >
          <MessageCircle className="h-[18px] w-[18px] shrink-0" />
          <span className="dn-tabular text-xs">{poll.comments_count || 0}</span>
        </Link>

        <button
          type="button"
          onClick={() => setShareOpen(true)}
          className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 rounded-full transition-colors dn-focus-ring ${
            shareOpen
              ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 font-semibold'
              : 'hover:bg-emerald-50 dark:hover:bg-emerald-500/15 hover:text-emerald-600 dark:hover:text-emerald-400'
          }`}
          aria-label="Share poll"
          aria-haspopup="dialog"
          aria-expanded={shareOpen}
          title="Share poll"
        >
          <Share2 className="h-[18px] w-[18px] shrink-0" />
          <span className="dn-tabular text-xs">{shareCount}</span>
        </button>

        <button
          type="button"
          onClick={handleToggleSave}
          disabled={saving}
          className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full hover:bg-[#526FF0]/10 hover:text-[#526FF0] dark:hover:text-[#8EA2FF] transition-colors disabled:opacity-60 dn-focus-ring ${
            saved ? 'text-[#526FF0] dark:text-[#8EA2FF]' : ''
          }`}
          aria-label="Save poll"
          aria-pressed={saved}
        >
          <Bookmark className="h-[18px] w-[18px] shrink-0" fill={saved ? 'currentColor' : 'none'} />
        </button>
      </div>

      <ShareModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        url={`${window.location.origin}/poll/${poll.id}`}
        title={poll.question || 'Decide Nepal Poll'}
        text={
          poll.question
            ? `Vote on Decide Nepal: ${poll.question}`
            : 'Vote on this poll on Decide Nepal'
        }
        kind="poll"
        onShareComplete={recordPollShare}
      />
    </article>
  );
}
