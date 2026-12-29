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
  AlertCircle,
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import UserAvatar from './UserAvatar';
import CommentsThread from './CommentsThread';
import ShareModal from './ShareModal';

function formatRelativeDate(dateStr) {
  if (!dateStr) return '';
  const diffSec = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export default function PostCard({
  post,
  onDelete,
  defaultShowComments = false,
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const copyTimerRef = useRef(null);

  const [author, setAuthor] = useState(post.author || null);
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [liking, setLiking] = useState(false);
  const [commentsCount, setCommentsCount] = useState(0);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showComments, setShowComments] = useState(defaultShowComments);
  const [copied, setCopied] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadMeta = async () => {
      const [likesRes, commentsRes] = await Promise.all([
        supabase
          .from('post_likes')
          .select('user_id')
          .eq('post_id', post.id),
        supabase
          .from('comments')
          .select('*', { count: 'exact', head: true })
          .eq('post_id', post.id),
      ]);

      if (!cancelled) {
        if (!likesRes.error && Array.isArray(likesRes.data)) {
          setLikesCount(likesRes.data.length);
          if (user) {
            setLiked(likesRes.data.some((row) => row.user_id === user.id));
          } else {
            setLiked(false);
          }
        }
        if (!commentsRes.error) {
          setCommentsCount(commentsRes.count ?? 0);
        }
      }

      if (user) {
        const { data: saveRow } = await supabase
          .from('saved_posts')
          .select('id')
          .eq('post_id', post.id)
          .eq('user_id', user.id)
          .maybeSingle();

        if (!cancelled) {
          setSaved(Boolean(saveRow));
        }
      } else if (!cancelled) {
        setSaved(false);
      }

      if (!post.author && post.user_id) {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('id, username, full_name, avatar_url')
          .eq('id', post.user_id)
          .maybeSingle();

        if (!cancelled && profileData) {
          setAuthor(profileData);
        }
      }
    };

    loadMeta();
    return () => {
      cancelled = true;
    };
  }, [post.id, post.user_id, post.author, user]);

  const requireAuth = () => {
    if (!user) {
      navigate('/login');
      return false;
    }
    return true;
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
          .from('post_likes')
          .insert({ post_id: post.id, user_id: user.id });
        if (error && error.code !== '23505') {
          setLiked(!nextLiked);
          setLikesCount((c) => Math.max(0, c - 1));
          setErrorMsg('Could not like this post. Please try again.');
        } else if (error?.code === '23505') {
          // Already liked in DB; re-sync exact count without rolling back state
          setLikesCount((c) => Math.max(1, c - 1));
        }
      } else {
        const { error } = await supabase
          .from('post_likes')
          .delete()
          .eq('post_id', post.id)
          .eq('user_id', user.id);
        if (error) {
          setLiked(!nextLiked);
          setLikesCount((c) => c + 1);
          setErrorMsg('Could not remove like. Please try again.');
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
          .from('saved_posts')
          .insert({ post_id: post.id, user_id: user.id });
        if (error && error.code !== '23505') {
          setSaved(!nextSaved);
          setErrorMsg('Could not save this post. Please try again.');
        }
      } else {
        const { error } = await supabase
          .from('saved_posts')
          .delete()
          .eq('post_id', post.id)
          .eq('user_id', user.id);
        if (error) {
          setSaved(!nextSaved);
          setErrorMsg('Could not remove post from saved. Please try again.');
        }
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCopyLink = async () => {
    const url = `${window.location.origin}/post/${post.id}`;
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }

    if (ok) {
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2200);
    } else {
      setErrorMsg('Could not copy link automatically.');
    }
  };

  const handleDelete = async () => {
    if (!user || user.id !== post.user_id) return;
    if (!window.confirm('Delete this post?')) return;

    setErrorMsg('');
    const { error } = await supabase
      .from('posts')
      .delete()
      .eq('id', post.id)
      .eq('user_id', user.id);

    if (error) {
      setErrorMsg(error.message || 'Could not delete post.');
    } else {
      onDelete?.(post.id);
    }
  };

  const profileSlug = author?.username
    ? encodeURIComponent(author.username)
    : post.user_id;

  return (
    <article className="group/card relative dn-card dn-card-interactive p-4 sm:p-5">
      {/* Meta row */}
      <div className="flex items-center justify-between gap-2 text-[12px] text-zinc-500 mb-2.5">
        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
          {post.topic && (
            <Link
              to={`/?category=${encodeURIComponent(post.topic)}`}
              className="px-2.5 py-0.5 rounded-full bg-[#101F3A]/[0.07] dark:bg-[#526FF0]/20 text-[#101F3A] dark:text-[#B5C4FF] font-semibold hover:bg-[#101F3A]/15 dark:hover:bg-[#526FF0]/30 transition-colors truncate dn-focus-ring"
            >
              {post.topic}
            </Link>
          )}
          {post.city && (
            <Link
              to={`/?city=${encodeURIComponent(post.city)}`}
              className="inline-flex items-center gap-0.5 text-zinc-500 hover:text-[#101F3A] dark:hover:text-white hover:underline dn-focus-ring rounded"
            >
              <MapPin className="h-3 w-3 text-[#E33B55]" />
              {post.city}
            </Link>
          )}
          {post.created_at && (
            <>
              <span className="text-zinc-300">·</span>
              <span className="tabular-nums">{formatRelativeDate(post.created_at)}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <div className="hidden sm:flex items-center gap-0.5 opacity-0 group-hover/card:opacity-100 group-focus-within/card:opacity-100 transition-opacity duration-150">
            <button
              type="button"
              onClick={handleCopyLink}
              title={copied ? 'Link copied' : 'Copy link'}
              aria-label="Copy post link"
              className={`h-8 w-8 inline-flex items-center justify-center rounded-full transition-colors dn-focus-ring ${
                copied
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'text-zinc-400 hover:text-zinc-800 hover:bg-zinc-200/60'
              }`}
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleToggleSave}
              title={saved ? 'Remove from saved' : 'Save post'}
              aria-label="Quick save post"
              className={`h-8 w-8 inline-flex items-center justify-center rounded-full transition-colors dn-focus-ring ${
                saved
                  ? 'text-[#0f294a] bg-[#0f294a]/10'
                  : 'text-zinc-400 hover:text-zinc-800 hover:bg-zinc-200/60'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" fill={saved ? 'currentColor' : 'none'} />
            </button>
          </div>

          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600">
            Post
          </span>
        </div>
      </div>

      {/* Author row */}
      <div className="mb-2.5">
        <Link
          to={`/profile/${profileSlug}`}
          className="min-h-[40px] inline-flex items-center gap-2.5 py-0.5 group/author rounded-full dn-focus-ring"
        >
          <UserAvatar
            src={author?.avatar_url}
            name={author?.full_name}
            username={author?.username}
            size="sm"
          />
          <div className="min-w-0 leading-tight">
            <p className="text-sm font-bold text-zinc-900 group-hover/author:text-[#0f294a] group-hover/author:underline truncate">
              {author?.full_name || author?.username || 'Community Member'}
            </p>
            {author?.username && (
              <p className="text-xs text-zinc-500 truncate">@{author.username}</p>
            )}
          </div>
        </Link>
      </div>

      {/* Body text */}
      {post.content && (
        <Link to={`/post/${post.id}`} className="block mb-3 rounded-lg dn-focus-ring">
          <p className="text-[15px] text-zinc-900 leading-relaxed whitespace-pre-wrap break-words">
            {post.content}
          </p>
        </Link>
      )}

      {/* Optional image or video */}
      {post.media_url && (
        <div className="mb-3 overflow-hidden rounded-xl border border-zinc-200/80 bg-zinc-100">
          {post.media_type === 'video' ? (
            <video
              src={post.media_url}
              controls
              playsInline
              preload="metadata"
              className="w-full max-h-[28rem] bg-black"
            />
          ) : (
            <Link to={`/post/${post.id}`} className="block dn-focus-ring">
              <img
                src={post.media_url}
                alt={post.content ? post.content.slice(0, 80) : 'Post media'}
                loading="lazy"
                className="w-full max-h-[28rem] object-cover transition-transform duration-300 group-hover/card:scale-[1.01]"
              />
            </Link>
          )}
        </div>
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

      {/* Action bar (minimum 44x44px touch targets) */}
      <div className="flex flex-wrap items-center justify-between gap-y-1 pt-1 text-[13px] text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={handleToggleLike}
            disabled={liking}
            className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 -ml-2 rounded-full hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-[#E33B55] transition-colors disabled:opacity-60 dn-focus-ring ${
              liked ? 'text-[#E33B55] font-semibold' : ''
            }`}
            aria-label="Like post"
            aria-pressed={liked}
          >
            <Heart className="h-4 w-4 shrink-0" fill={liked ? 'currentColor' : 'none'} />
            <span className="tabular-nums">{likesCount}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowComments((v) => !v)}
            className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 rounded-full hover:bg-blue-50 dark:hover:bg-[#526FF0]/15 hover:text-[#526FF0] dark:hover:text-[#8197FF] transition-colors dn-focus-ring ${
              showComments ? 'text-[#526FF0] dark:text-[#8197FF] bg-[#526FF0]/10 font-semibold' : ''
            }`}
            aria-label="Toggle comments"
            aria-expanded={showComments}
          >
            <MessageCircle className="h-4 w-4 shrink-0" />
            <span className="tabular-nums">{commentsCount}</span>
          </button>

          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 rounded-full transition-colors dn-focus-ring ${
              shareOpen
                ? 'text-[#526FF0] dark:text-[#8197FF] bg-[#526FF0]/10 font-semibold'
                : 'hover:bg-zinc-100 dark:hover:bg-slate-800 hover:text-zinc-900 dark:hover:text-white'
            }`}
            aria-label="Share post"
            aria-haspopup="dialog"
            aria-expanded={shareOpen}
            title="Share post"
          >
            <Share2 className="h-4 w-4 shrink-0" />
            <span>Share</span>
          </button>
        </div>

        <div className="flex items-center gap-0.5 -mr-1.5">
          <button
            type="button"
            onClick={handleToggleSave}
            disabled={saving}
            className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full hover:bg-blue-50 dark:hover:bg-[#526FF0]/15 hover:text-[#526FF0] dark:hover:text-[#8197FF] transition-colors disabled:opacity-60 dn-focus-ring ${
              saved ? 'text-[#526FF0] dark:text-[#8197FF]' : ''
            }`}
            aria-label="Save post"
            aria-pressed={saved}
          >
            <Bookmark className="h-4 w-4 shrink-0" fill={saved ? 'currentColor' : 'none'} />
          </button>

          {user && user.id === post.user_id && (
            <button
              type="button"
              onClick={handleDelete}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full hover:bg-red-50 dark:hover:bg-rose-500/15 hover:text-red-600 dark:hover:text-rose-400 transition-colors dn-focus-ring"
              aria-label="Delete post"
            >
              <Trash2 className="h-4 w-4 shrink-0" />
            </button>
          )}
        </div>
      </div>

      {/* Expandable nested comments & replies */}
      {showComments && (
        <CommentsThread
          postId={post.id}
          compact
          onCountChange={setCommentsCount}
        />
      )}

      <ShareModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        url={`${window.location.origin}/post/${post.id}`}
        title="Decide Nepal"
        text={
          post.content
            ? post.content.slice(0, 140)
            : 'Join this discussion on Decide Nepal'
        }
        kind="post"
      />
    </article>
  );
}
