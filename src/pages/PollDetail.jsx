import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Heart,
  MessageCircle,
  Bookmark,
  Link2,
  Trash2,
  MapPin,
  Check,
  Flag,
  Pencil,
  Lock,
  Clock,
  AlertCircle,
  FlaskConical,
  Users,
  EyeOff,
  Eye,
  Info,
} from 'lucide-react';
import Layout from '../components/Layout';
import UserAvatar from '../components/UserAvatar';
import PollOptionList from '../components/PollOptionList';
import CommentsThread from '../components/CommentsThread';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { getPollStatus } from '../lib/pollHelpers';

export default function PollDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const copyTimerRef = useRef(null);

  const [poll, setPoll] = useState(null);
  const [author, setAuthor] = useState(null);
  const [publicVoters, setPublicVoters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [liking, setLiking] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareCount, setShareCount] = useState(0);
  const [reported, setReported] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [closingPoll, setClosingPoll] = useState(false);

  const [selectedOption, setSelectedOption] = useState(null);
  const [voteCount, setVoteCount] = useState(0);
  const [voteCountsByOption, setVoteCountsByOption] = useState({});
  const [voting, setVoting] = useState(false);
  const [actionError, setActionError] = useState('');

  const [commentsCount, setCommentsCount] = useState(0);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadPoll = async () => {
      setLoading(true);
      setErrorMsg('');
      setActionError('');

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
      setPublicVoters([]);

      const isPublic = pollData.vote_visibility === 'public_voters';

      // Never request raw voter user_ids on anonymous polls
      const [tallyRes, myVoteRes] = await Promise.all([
        supabase
          .from('poll_votes')
          .select(isPublic ? 'option_id, user_id' : 'option_id')
          .eq('poll_id', id),
        user
          ? supabase
              .from('poll_votes')
              .select('option_id')
              .eq('poll_id', id)
              .eq('user_id', user.id)
              .maybeSingle()
          : Promise.resolve({ data: null, error: null }),
      ]);

      if (!cancelled && tallyRes.data) {
        const counts = {};
        tallyRes.data.forEach((v) => {
          const key = String(v.option_id);
          counts[key] = (counts[key] || 0) + 1;
        });
        setVoteCountsByOption(counts);
        setVoteCount(tallyRes.data.length);
        setSelectedOption(
          myVoteRes.data?.option_id !== undefined && myVoteRes.data?.option_id !== null
            ? String(myVoteRes.data.option_id)
            : null
        );

        if (isPublic) {
          const voterIds = [
            ...new Set(tallyRes.data.map((v) => v.user_id).filter(Boolean)),
          ].slice(0, 12);
          if (voterIds.length > 0) {
            const { data: voterProfiles } = await supabase
              .from('profiles')
              .select('id, username, full_name, avatar_url')
              .in('id', voterIds);
            if (!cancelled && Array.isArray(voterProfiles)) {
              setPublicVoters(voterProfiles);
            }
          }
        }
      }

      if (pollData.user_id) {
        const { data: authorData } = await supabase
          .from('profiles')
          .select('username, full_name, avatar_url')
          .eq('id', pollData.user_id)
          .maybeSingle();

        if (!cancelled && authorData) {
          setAuthor(authorData);
        }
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

  const pollStatus = getPollStatus(poll);
  const isClosed = pollStatus.isClosed;
  const isResearch = poll?.poll_kind === 'research';
  const isPublicVoters = poll?.vote_visibility === 'public_voters';
  const isOwner = Boolean(user && poll && user.id === poll.user_id);
  const options = Array.isArray(poll?.options) ? poll.options : [];
  const showResults = selectedOption !== null || isClosed;

  const handleVote = async (optionIndex) => {
    if (!poll || isClosed || voting) return;
    if (!requireAuth()) return;

    const optionKey = String(optionIndex);
    if (selectedOption === optionKey) return;

    setVoting(true);
    setActionError('');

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
        setPoll((prev) => (prev ? { ...prev, is_closed: true } : prev));
        setActionError('Voting is closed for this poll.');
      } else {
        setActionError(error.message || 'Could not save your vote. Please try again.');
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
    if (!poll || !requireAuth() || liking) return;
    setLiking(true);
    setActionError('');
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
          setActionError('Could not update like. Please try again.');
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
          setActionError('Could not update like. Please try again.');
        }
      }
    } finally {
      setLiking(false);
    }
  };

  const handleToggleSave = async () => {
    if (!poll || !requireAuth() || saving) return;
    setSaving(true);
    setActionError('');
    const nextSaved = !saved;
    setSaved(nextSaved);

    try {
      if (nextSaved) {
        const { error } = await supabase
          .from('saved_polls')
          .insert({ user_id: user.id, poll_id: poll.id });
        if (error && error.code !== '23505') {
          setSaved(!nextSaved);
          setActionError('Could not save poll. Please try again.');
        }
      } else {
        const { error } = await supabase
          .from('saved_polls')
          .delete()
          .eq('user_id', user.id)
          .eq('poll_id', poll.id);
        if (error) {
          setSaved(!nextSaved);
          setActionError('Could not remove saved poll. Please try again.');
        }
      }
    } finally {
      setSaving(false);
    }
  };

  const handleReport = async () => {
    if (!poll || !requireAuth() || reported || reporting) return;

    const reasonInput = window.prompt(
      'Why are you reporting this poll? (e.g., Spam, 18+ / NSFW, Hate speech, Harassment)'
    );
    if (!reasonInput || !reasonInput.trim()) return;

    setReporting(true);
    setActionError('');

    const { error } = await supabase.from('reports').insert({
      user_id: user.id,
      poll_id: poll.id,
      reason: reasonInput.trim(),
    });

    if (error) {
      if (error.code === '23505') {
        setReported(true);
      } else {
        setActionError(error.message || 'Could not submit report. Please try again.');
      }
    } else {
      setReported(true);
    }
    setReporting(false);
  };

  const handleShare = async () => {
    if (!poll) return;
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
    } else {
      setActionError('Could not copy link automatically.');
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
    setActionError('');

    const { error } = await supabase
      .from('polls')
      .update({ is_closed: true })
      .eq('id', poll.id);

    if (error) {
      setActionError(error.message || 'Could not close poll. Please try again.');
    } else {
      setPoll((prev) => (prev ? { ...prev, is_closed: true } : prev));
    }
    setClosingPoll(false);
  };

  const handleDeletePoll = async () => {
    if (!isOwner) return;
    if (!window.confirm('Delete this poll?')) return;

    setActionError('');
    const { error } = await supabase.from('polls').delete().eq('id', poll.id);
    if (error) {
      setActionError(error.message || 'Could not delete poll. Please try again.');
    } else {
      navigate('/');
    }
  };

  const formatDate = (dateStr) =>
    dateStr
      ? new Date(dateStr).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        })
      : '';

  const badgeToneClasses =
    pollStatus.tone === 'closed'
      ? 'bg-zinc-100 text-zinc-500'
      : pollStatus.tone === 'urgent'
      ? 'bg-amber-50 text-amber-800 border border-amber-200/80'
      : 'bg-emerald-50 text-emerald-700';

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
          <div role="alert" className="px-4 py-12 text-center space-y-3">
            <p className="text-sm font-medium text-zinc-700">{errorMsg || 'Poll not found.'}</p>
            <Link
              to="/"
              className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#0f294a] text-white text-xs font-semibold inline-flex items-center dn-focus-ring"
            >
              Back to Feed
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-zinc-200">
            {/* Main poll section */}
            <article className="px-4 py-5">
              {/* Meta row */}
              <div className="flex items-center justify-between gap-2 text-[13px] text-zinc-500 mb-2.5">
                <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                  {poll.category && (
                    <Link
                      to={`/?category=${encodeURIComponent(poll.category)}`}
                      className="px-2.5 py-0.5 rounded-full bg-[#0f294a]/[0.07] text-[#0f294a] text-xs font-semibold hover:bg-[#0f294a]/15 truncate dn-focus-ring"
                    >
                      {poll.category}
                    </Link>
                  )}
                  {poll.city && (
                    <Link
                      to={`/?city=${encodeURIComponent(poll.city)}`}
                      className="inline-flex items-center gap-0.5 hover:underline"
                    >
                      <MapPin className="h-3 w-3 text-[#b91c3c]/70" />
                      {poll.city}
                    </Link>
                  )}
                  {poll.created_at && (
                    <>
                      <span>·</span>
                      <span>{formatDate(poll.created_at)}</span>
                    </>
                  )}
                </div>

                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full tabular-nums shrink-0 ${badgeToneClasses}`}
                >
                  {pollStatus.tone === 'countdown' || pollStatus.tone === 'urgent' ? (
                    <Clock className="h-3 w-3 shrink-0" />
                  ) : (
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 rounded-full ${
                        isClosed ? 'bg-zinc-400' : 'bg-emerald-500'
                      }`}
                    />
                  )}
                  <span>{pollStatus.label}</span>
                </span>
              </div>

              {/* Author */}
              {author && (
                <div className="mb-2.5">
                  <Link
                    to={
                      author.username
                        ? `/profile/${encodeURIComponent(author.username)}`
                        : `/profile/${poll.user_id}`
                    }
                    className="min-h-[36px] inline-flex items-center gap-2 py-1 group rounded-full dn-focus-ring"
                  >
                    <UserAvatar
                      src={author.avatar_url}
                      name={author.full_name}
                      username={author.username}
                      size="xs"
                    />
                    <span className="text-[13px] font-semibold text-zinc-700 group-hover:text-[#0f294a] group-hover:underline">
                      {author.full_name || author.username || 'User'}
                    </span>
                  </Link>
                </div>
              )}

              {/* Trustworthiness badges: Poll Type + Vote Visibility */}
              <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                    isResearch
                      ? 'bg-indigo-50 text-indigo-800 border border-indigo-200/80'
                      : 'bg-zinc-100 text-zinc-600'
                  }`}
                >
                  {isResearch ? (
                    <FlaskConical className="h-3 w-3 shrink-0" />
                  ) : (
                    <Users className="h-3 w-3 shrink-0" />
                  )}
                  <span>{isResearch ? 'Research' : 'Community'}</span>
                </span>

                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-0.5 rounded-full ${
                    isPublicVoters
                      ? 'bg-sky-50 text-sky-800 border border-sky-200/70'
                      : 'bg-zinc-100/90 text-zinc-600'
                  }`}
                >
                  {isPublicVoters ? (
                    <Eye className="h-3 w-3 shrink-0" />
                  ) : (
                    <EyeOff className="h-3 w-3 shrink-0" />
                  )}
                  <span>{isPublicVoters ? 'Public Voters' : 'Anonymous'}</span>
                </span>
              </div>

              {/* Question */}
              <h2 className="text-[20px] font-bold text-zinc-950 leading-snug mb-3">
                {poll.question}
              </h2>

              {/* Optional single cover image */}
              {poll.image_url && (
                <img
                  src={poll.image_url}
                  alt={poll.question}
                  className="w-full max-h-96 object-cover rounded-xl border border-zinc-200 mb-4"
                />
              )}

              {/* Voting options (photo grid or text rows) */}
              <div className="mb-3">
                <PollOptionList
                  options={options}
                  selectedOption={selectedOption}
                  voteCount={voteCount}
                  voteCountsByOption={voteCountsByOption}
                  isClosed={isClosed}
                  voting={voting}
                  showResults={showResults}
                  showVoteCount
                  onVote={handleVote}
                />
              </div>

              {isResearch && poll.methodology_note && (
                <div className="mb-3 rounded-xl bg-indigo-50/60 border border-indigo-100 px-3.5 py-2.5 text-xs text-indigo-950 leading-relaxed">
                  <p className="font-semibold mb-0.5">Methodology Note</p>
                  <p>{poll.methodology_note}</p>
                </div>
              )}

              {showResults && (
                <p className="mb-3 flex items-start gap-1.5 text-xs text-zinc-500 leading-relaxed">
                  <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-zinc-400" />
                  <span>
                    {isResearch
                      ? 'Online self-selected responses — not a statistically representative national sample.'
                      : 'Community poll results reflect participants here, not a scientific or representative sample.'}
                  </span>
                </p>
              )}

              {isPublicVoters && showResults && publicVoters.length > 0 && (
                <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-zinc-600">
                  <span className="font-semibold text-zinc-700">Public voters:</span>
                  {publicVoters.map((voter) => {
                    const slug = voter.username
                      ? encodeURIComponent(voter.username)
                      : voter.id;
                    return (
                      <Link
                        key={voter.id}
                        to={`/profile/${slug}`}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-zinc-100 hover:bg-zinc-200/70 text-[11px] font-medium text-zinc-700 dn-focus-ring"
                      >
                        <UserAvatar
                          src={voter.avatar_url}
                          name={voter.full_name}
                          username={voter.username}
                          size="xs"
                        />
                        <span>{voter.full_name || voter.username || 'Member'}</span>
                      </Link>
                    );
                  })}
                </div>
              )}

              {isClosed && (
                <p className="mb-3 text-xs text-zinc-500 inline-flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5" />
                  <span>Voting is closed for this poll.</span>
                </p>
              )}

              {copied && (
                <div
                  role="status"
                  aria-live="polite"
                  className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-zinc-900 text-white px-3.5 py-1.5 text-xs font-semibold shadow-sm"
                >
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Poll link copied to clipboard</span>
                </div>
              )}

              {actionError && (
                <div
                  role="alert"
                  className="mb-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{actionError}</span>
                </div>
              )}

              {/* Action bar — 44x44px minimum touch targets */}
              <div className="flex flex-wrap items-center justify-between gap-y-1 pt-2 text-[13px] text-zinc-500">
                <div className="flex flex-wrap items-center gap-1 sm:gap-2">
                  <button
                    type="button"
                    onClick={handleToggleLike}
                    disabled={liking}
                    className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 -ml-2 rounded-full hover:bg-rose-50 hover:text-[#b91c3c] transition-colors disabled:opacity-60 dn-focus-ring ${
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
                    className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-3 rounded-full transition-colors dn-focus-ring ${
                      copied
                        ? 'text-emerald-700 bg-emerald-50 font-semibold'
                        : 'hover:bg-zinc-100 hover:text-zinc-900'
                    }`}
                    aria-label="Copy poll link"
                  >
                    {copied ? <Check className="h-4 w-4 shrink-0" /> : <Link2 className="h-4 w-4 shrink-0" />}
                    <span className="tabular-nums">
                      {copied ? 'Copied' : `Copy link${shareCount > 0 ? ` (${shareCount})` : ''}`}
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
                    disabled={saving}
                    className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full hover:bg-zinc-100 hover:text-zinc-900 transition-colors disabled:opacity-60 dn-focus-ring ${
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

            {/* Nested Comments & Replies */}
            <section className="px-4 py-4 space-y-3">
              <div className="text-xs font-semibold text-zinc-500 tabular-nums">
                Replies ({commentsCount})
              </div>
              <CommentsThread
                pollId={poll.id}
                onCountChange={setCommentsCount}
              />
            </section>
          </div>
        )}
      </div>
    </Layout>
  );
}
