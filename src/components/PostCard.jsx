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
  MoreHorizontal,
  AlertCircle,
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import UserAvatar from './UserAvatar';
import CommentsThread from './CommentsThread';
import ShareModal from './ShareModal';
import { removeStorageUrls } from '../lib/storageHelpers';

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
  variant = 'feed',
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const copyTimerRef = useRef(null);
  const menuRef = useRef(null);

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
  const [menuOpen, setMenuOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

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
    const mediaUrls = post.media_url ? [post.media_url] : [];
    const { error } = await supabase
      .from('posts')
      .delete()
      .eq('id', post.id)
      .eq('user_id', user.id);

    if (error) {
      setErrorMsg(error.message || 'Could not delete post.');
    } else {
      await removeStorageUrls(supabase, mediaUrls);
      onDelete?.(post.id);
    }
  };

  const profileSlug = author?.username
    ? encodeURIComponent(author.username)
    : post.user_id;

  const containerClass =
    variant === 'card'
      ? 'group/card relative dn-card p-4 sm:p-5'
      : 'group/card relative px-4 py-4 sm:px-5 border-b border-slate-200/80 dark:border-slate-800/90 bg-white dark:bg-[#0B1120] hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors';

  return (
    <article className={containerClass}>
      {/* Uncluttered single top row: Author · Topic · City · Time + ••• overflow menu */}
      <div className="flex items-start justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 min-w-0 flex-wrap text-[12.5px] text-slate-500 dark:text-slate-400">
          <Link
            to={`/profile/${profileSlug}`}
            className="inline-flex items-center gap-2 group/author rounded-full dn-focus-ring max-w-full"
          >
            <UserAvatar
              src={author?.avatar_url}
              name={author?.full_name}
              username={author?.username}
              size="xs"
            />
            <span className="font-bold text-[#1E293B] dark:text-slate-100 group-hover/author:underline truncate">
              {author?.full_name || author?.username || 'Community Member'}
            </span>
            {author?.username && (
              <span className="text-slate-500 dark:text-slate-400 truncate hidden sm:inline">
                @{author.username}
              </span>
            )}
          </Link>
          {post.topic && (
            <>
              <span className="text-slate-300 dark:text-slate-600">·</span>
              <Link
                to={`/?category=${encodeURIComponent(post.topic)}`}
                className="font-semibold text-[#526FF0] dark:text-[#8EA2FF] hover:underline truncate dn-focus-ring rounded"
              >
                {post.topic}
              </Link>
            </>
          )}
          {post.city && (
            <>
              <span className="text-slate-300 dark:text-slate-600">·</span>
              <Link
                to={`/?city=${encodeURIComponent(post.city)}`}
                className="inline-flex items-center gap-0.5 hover:text-[#1E293B] dark:hover:text-white hover:underline dn-focus-ring rounded"
              >
                <MapPin className="h-3 w-3 text-[#526FF0] shrink-0" />
                <span>{post.city}</span>
              </Link>
            </>
          )}
          {post.created_at && (
            <>
              <span className="text-slate-300 dark:text-slate-600">·</span>
              <span className="dn-tabular">{formatRelativeDate(post.created_at)}</span>
            </>
          )}
        </div>

        {/* ••• Overflow Menu (Copy link, Delete) */}
        <div ref={menuRef} className="relative shrink-0 -mr-2 -mt-2">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="More post options"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full text-slate-400 hover:text-[#1E293B] dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors dn-focus-ring"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              aria-label="Post actions"
              className="absolute right-0 top-11 z-30 w-44 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#111827] py-1 shadow-lg"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  handleCopyLink();
                }}
                className="w-full min-h-[44px] px-3.5 py-2 text-left text-xs font-semibold text-[#1E293B] dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#1E293B] inline-flex items-center gap-2.5 transition-colors dn-focus-ring"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Link2 className="h-4 w-4 text-slate-400" />}
                <span>{copied ? 'Link copied' : 'Copy link'}</span>
              </button>

              {user && user.id === post.user_id && (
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
                  <span>Delete post</span>
                </button>
              )}
            </div>
          )}
        </div>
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

      {/* X-style evenly spaced inline action bar (minimum 44x44px touch targets) */}
      <div className="flex items-center justify-between -mx-2 pt-1 text-[13px] text-slate-500 dark:text-slate-400">
        <button
          type="button"
          onClick={handleToggleLike}
          disabled={liking}
          className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 rounded-full hover:bg-[#EEF2FF] dark:hover:bg-[#526FF0]/16 hover:text-[#526FF0] dark:hover:text-[#93A8FF] transition-colors disabled:opacity-60 dn-focus-ring ${
            liked ? 'text-[#526FF0] dark:text-[#93A8FF] font-semibold' : ''
          }`}
          aria-label="Like post"
          aria-pressed={liked}
        >
          <Heart className="h-[18px] w-[18px] shrink-0" fill={liked ? 'currentColor' : 'none'} />
          <span className="dn-tabular text-xs">{likesCount}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowComments((v) => !v)}
          className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 rounded-full hover:bg-[#526FF0]/10 hover:text-[#526FF0] dark:hover:text-[#8EA2FF] transition-colors dn-focus-ring ${
            showComments ? 'text-[#526FF0] dark:text-[#8EA2FF] bg-[#526FF0]/10 font-semibold' : ''
          }`}
          aria-label="Toggle comments"
          aria-expanded={showComments}
        >
          <MessageCircle className="h-[18px] w-[18px] shrink-0" />
          <span className="dn-tabular text-xs">{commentsCount}</span>
        </button>

        <button
          type="button"
          onClick={() => setShareOpen(true)}
          className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 rounded-full transition-colors dn-focus-ring ${
            shareOpen
              ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 font-semibold'
              : 'hover:bg-emerald-50 dark:hover:bg-emerald-500/15 hover:text-emerald-600 dark:hover:text-emerald-400'
          }`}
          aria-label="Share post"
          aria-haspopup="dialog"
          aria-expanded={shareOpen}
          title="Share post"
        >
          <Share2 className="h-[18px] w-[18px] shrink-0" />
          <span className="text-xs">Share</span>
        </button>

        <button
          type="button"
          onClick={handleToggleSave}
          disabled={saving}
          className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full hover:bg-[#526FF0]/10 hover:text-[#526FF0] dark:hover:text-[#8EA2FF] transition-colors disabled:opacity-60 dn-focus-ring ${
            saved ? 'text-[#526FF0] dark:text-[#8EA2FF]' : ''
          }`}
          aria-label="Save post"
          aria-pressed={saved}
        >
          <Bookmark className="h-[18px] w-[18px] shrink-0" fill={saved ? 'currentColor' : 'none'} />
        </button>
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
