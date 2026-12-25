import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Share2, Flag, Heart, MessageCircle, MapPin, Users, Calendar, Pencil, Trash2, Check, Send } from 'lucide-react';
import ReportModal from '../components/ReportModal';
import Layout from '../components/Layout';
import { supabase } from '../lib/supabaseClient';

export default function PollDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [poll, setPoll] = useState(null);
  const [options, setOptions] = useState([]);
  const [voteCount, setVoteCount] = useState(0);
  const [likes, setLikes] = useState(0);
  const [hasLiked, setHasLiked] = useState(false);
  const [userVote, setUserVote] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentAuthor, setCommentAuthor] = useState('');
  const [commentText, setCommentText] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [copied, setCopied] = useState(false);

  const voteKey = `decide_vote_${id}`;
  const likeKey = `decide_like_${id}`;

  useEffect(() => {
    const savedVote = localStorage.getItem(voteKey);
    if (savedVote) setUserVote(savedVote);
    if (localStorage.getItem(likeKey)) setHasLiked(true);

    const fetchAll = async () => {
      try {
        const [{ data: pollData, error: pollErr }, { data: commentData }] = await Promise.all([
          supabase.from('polls').select('*').eq('id', id).single(),
          supabase.from('comments').select('*').eq('poll_id', id).order('created_at', { ascending: false })
        ]);

        if (pollErr || !pollData) throw new Error(pollErr?.message || 'Poll not found');

        setPoll(pollData);
        setOptions(pollData.options || []);
        setVoteCount(
          pollData.vote_count || (pollData.options || []).reduce((sum, o) => sum + (o.votes || 0), 0)
        );
        setLikes(pollData.likes || 0);
        setComments(commentData || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchAll();

    const pollChannel = supabase
      .channel(`poll:${id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'polls', filter: `id=eq.${id}` },
        (payload) => {
          setPoll(payload.new);
          setOptions(payload.new.options || []);
          setVoteCount(
            payload.new.vote_count || (payload.new.options || []).reduce((sum, o) => sum + (o.votes || 0), 0)
          );
          setLikes(payload.new.likes || 0);
        }
      )
      .subscribe();

    const commentsChannel = supabase
      .channel(`comments:${id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'comments', filter: `poll_id=eq.${id}` },
        (payload) => {
          setComments((prev) => {
            if (prev.some((c) => c.id === payload.new.id)) return prev;
            return [payload.new, ...prev];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(pollChannel);
      supabase.removeChannel(commentsChannel);
    };
  }, [id, voteKey, likeKey]);

  const handleVote = async (optionId) => {
    if (userVote === optionId) return;

    const updatedOptions = options.map((opt) => {
      if (opt.id === optionId) return { ...opt, votes: (opt.votes || 0) + 1 };
      if (userVote && opt.id === userVote) return { ...opt, votes: Math.max(0, (opt.votes || 0) - 1) };
      return opt;
    });
    const newTotal = userVote ? voteCount : voteCount + 1;

    setOptions(updatedOptions);
    setVoteCount(newTotal);
    setUserVote(optionId);
    localStorage.setItem(voteKey, optionId);

    await supabase.from('polls').update({ options: updatedOptions, vote_count: newTotal }).eq('id', id);
  };

  const handleLike = async () => {
    const nextLiked = !hasLiked;
    const nextLikes = Math.max(0, likes + (nextLiked ? 1 : -1));
    setHasLiked(nextLiked);
    setLikes(nextLikes);
    if (nextLiked) localStorage.setItem(likeKey, '1');
    else localStorage.removeItem(likeKey);

    await supabase.from('polls').update({ likes: nextLikes }).eq('id', id);
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setPostingComment(true);

    const { data, error: cErr } = await supabase
      .from('comments')
      .insert([{
        poll_id: id,
        author: commentAuthor.trim() || 'Anonymous',
        content: commentText.trim()
      }])
      .select()
      .single();

    if (!cErr && data) {
      setComments((prev) => (prev.some((c) => c.id === data.id) ? prev : [data, ...prev]));
      setCommentText('');
    }
    setPostingComment(false);
  };

  const handleDeletePoll = async () => {
    if (!window.confirm('Delete this poll permanently?')) return;
    const { error: delErr } = await supabase.from('polls').delete().eq('id', id);
    if (!delErr) navigate('/');
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      prompt('Copy this link:', url);
    }
  };

  const hasOptionImages = options.some((o) => o.image_url);
  const winningOption = options.reduce((max, o) => ((o.votes || 0) > (max.votes || 0) ? o : max), { votes: 0 });

  if (loading) {
    return (
      <Layout>
        <div className="max-w-2xl mx-auto p-4 animate-pulse space-y-4">
          <div className="h-6 bg-zinc-200 rounded w-1/3" />
          <div className="h-8 bg-zinc-200 rounded w-3/4" />
          <div className="grid grid-cols-2 gap-3">
            <div className="h-56 bg-zinc-200 rounded-xl" />
            <div className="h-56 bg-zinc-200 rounded-xl" />
          </div>
        </div>
      </Layout>
    );
  }

  if (error || !poll) {
    return (
      <Layout>
        <div className="max-w-2xl mx-auto p-4">
          <button onClick={() => navigate('/')} className="text-[#E14D2A] mb-4">← Back to feed</button>
          <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl">
            {error || 'Poll not found'}
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-2xl mx-auto p-4 space-y-6">
        <div className="flex justify-between items-center">
          <button onClick={() => navigate('/')} className="text-[#E14D2A] hover:text-[#d04526] font-medium text-sm">
            ← Back to feed
          </button>
          <div className="flex items-center gap-1">
            <button onClick={handleShare} className="p-2 text-zinc-500 hover:text-zinc-800 rounded-full hover:bg-zinc-100" title="Copy link">
              {copied ? <Check className="h-4 w-4 text-green-600" /> : <Share2 className="h-4 w-4" />}
            </button>
            <Link to={`/edit/${poll.id}`} className="p-2 text-zinc-500 hover:text-zinc-800 rounded-full hover:bg-zinc-100" title="Edit poll">
              <Pencil className="h-4 w-4" />
            </Link>
            <button onClick={handleDeletePoll} className="p-2 text-zinc-500 hover:text-red-600 rounded-full hover:bg-red-50" title="Delete poll">
              <Trash2 className="h-4 w-4" />
            </button>
            <button onClick={() => setShowReportModal(true)} className="p-2 text-zinc-500 hover:text-red-600 rounded-full hover:bg-red-50" title="Report poll">
              <Flag className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#E14D2A]/10 text-[#E14D2A]">
              {poll.category}
            </span>
            {poll.city && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-100 text-zinc-700">
                <MapPin className="h-3 w-3 mr-1" />
                {poll.city}
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold text-zinc-900">{poll.question}</h1>
        </div>

        {poll.image_url && !hasOptionImages && (
          <img loading="lazy" src={poll.image_url} alt="Poll" className="w-full max-h-96 object-cover rounded-2xl border border-zinc-200" />
        )}

        {hasOptionImages ? (
          <div className={`grid gap-3 ${options.length === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2'}`}>
            {options.map((option) => {
              const percentage = voteCount > 0 ? Math.round(((option.votes || 0) / voteCount) * 100) : 0;
              const isSelected = userVote === option.id;
              const isWinning = option.id === winningOption?.id && voteCount > 0;

              return (
                <button
                  key={option.id}
                  onClick={() => handleVote(option.id)}
                  className={`group text-left rounded-2xl border overflow-hidden transition-all flex flex-col ${
                    isSelected ? 'border-[#E14D2A] ring-2 ring-[#E14D2A]/20 bg-[#E14D2A]/5' : 'border-zinc-200 hover:border-zinc-900 bg-white'
                  }`}
                >
                  <div className="relative w-full aspect-square bg-zinc-100 overflow-hidden">
                    {option.image_url ? (
                      <img loading="lazy" src={option.image_url} alt={option.text} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-zinc-400 text-xs">No image</div>
                    )}
                    {isSelected && (
                      <div className="absolute top-2 right-2 bg-[#E14D2A] text-white rounded-full p-1 shadow">
                        <Check className="h-3.5 w-3.5" />
                      </div>
                    )}
                  </div>
                  <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                    <span className="font-semibold text-sm text-zinc-900">{option.text}</span>
                    <div>
                      <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${isSelected || isWinning ? 'bg-[#E14D2A]' : 'bg-zinc-400'}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <div className="flex justify-between mt-1 text-xs">
                        <span className="font-medium text-zinc-700">{percentage}%</span>
                        <span className="text-zinc-500">{option.votes || 0} votes</span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-3">
            {options.map((option) => {
              const percentage = voteCount > 0 ? Math.round(((option.votes || 0) / voteCount) * 100) : 0;
              const isSelected = userVote === option.id;
              const isWinning = option.id === winningOption?.id && voteCount > 0;

              return (
                <button
                  key={option.id}
                  onClick={() => handleVote(option.id)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                    isSelected ? 'border-[#E14D2A] bg-[#E14D2A]/10' : 'border-zinc-200 hover:border-zinc-900 bg-white'
                  }`}
                >
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-medium text-zinc-900">{option.text}</span>
                    {isSelected && <Check className="h-4 w-4 text-[#E14D2A]" />}
                  </div>
                  <div className="h-2.5 bg-zinc-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${isSelected || isWinning ? 'bg-[#E14D2A]' : 'bg-zinc-400'}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <div className="flex justify-between mt-1 text-xs text-zinc-600">
                    <span>{percentage}%</span>
                    <span>{option.votes || 0} votes</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-between text-sm text-zinc-500 border-y border-zinc-200 py-3">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4" />{voteCount} votes</span>
            <span className="inline-flex items-center gap-1.5"><MessageCircle className="h-4 w-4" />{comments.length} comments</span>
          </div>
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-4 w-4" />
            {new Date(poll.created_at).toLocaleDateString()}
          </span>
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleLike}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
              hasLiked ? 'border-[#E14D2A] bg-[#E14D2A]/10 text-[#E14D2A]' : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
            }`}
          >
            <Heart className={`h-4 w-4 ${hasLiked ? 'fill-[#E14D2A]' : ''}`} />
            {likes} {likes === 1 ? 'Like' : 'Likes'}
          </button>
          <button
            onClick={handleShare}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#E14D2A] hover:bg-[#d04526] text-white text-sm font-medium transition-colors"
          >
            {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
            {copied ? 'Link Copied!' : 'Share Poll'}
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200 p-4 space-y-4">
          <h2 className="font-bold text-zinc-900">Comments ({comments.length})</h2>

          <form onSubmit={handleAddComment} className="space-y-2">
            <input
              type="text"
              value={commentAuthor}
              onChange={(e) => setCommentAuthor(e.target.value)}
              placeholder="Your name (optional)"
              className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Share why you picked this option..."
                className="flex-1 px-3 py-2 border border-zinc-200 rounded-lg text-sm"
                required
              />
              <button
                type="submit"
                disabled={postingComment}
                className="px-4 py-2 bg-[#E14D2A] hover:bg-[#d04526] text-white rounded-lg text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                Post
              </button>
            </div>
          </form>

          <div className="space-y-3 pt-2">
            {comments.length === 0 ? (
              <p className="text-sm text-zinc-400 text-center py-3">No comments yet. Be the first to share your take!</p>
            ) : (
              comments.map((c) => (
                <div key={c.id} className="p-3 bg-zinc-50 rounded-xl border border-zinc-100">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-semibold text-xs text-zinc-900">{c.author}</span>
                    <span className="text-[11px] text-zinc-400">{new Date(c.created_at).toLocaleString()}</span>
                  </div>
                  <p className="text-sm text-zinc-700">{c.content}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {showReportModal && <ReportModal poll={poll} onClose={() => setShowReportModal(false)} />}
    </Layout>
  );
}
