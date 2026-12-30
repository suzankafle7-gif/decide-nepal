import { useEffect, useState, useCallback } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  EyeOff,
  ShieldAlert,
  Trash2,
  XCircle,
  ExternalLink,
  RefreshCw,
  Flag,
  MessageSquare,
  FileText,
  AlertCircle,
} from 'lucide-react';
import Layout from '../components/Layout';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { collectPollMediaUrls, removeStorageUrls } from '../lib/storageHelpers';

const ADMIN_EMAILS = (import.meta.env.VITE_ADMIN_EMAILS || '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export default function AdminModeration() {
  const { user, loading: authLoading } = useAuth();
  const [section, setSection] = useState('reports'); // 'reports' | 'posts' | 'comments'
  const [filter, setFilter] = useState('all'); // 'all' | 'hidden' | 'approved'

  const [reports, setReports] = useState([]);
  const [posts, setPosts] = useState([]);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [busyId, setBusyId] = useState(null);

  const isAdmin = Boolean(
    user?.email && ADMIN_EMAILS.includes(user.email.trim().toLowerCase())
  );

  const fetchAll = useCallback(async () => {
    if (!supabase || !isAdmin) return;
    setLoading(true);
    setError('');

    const [reportsRes, postsRes, commentsRes] = await Promise.all([
      supabase
        .from('reports')
        .select(`
          id,
          poll_id,
          post_id,
          reason,
          details,
          created_at,
          user_id,
          polls (
            id,
            question,
            image_url,
            options,
            is_hidden,
            moderation_status,
            category,
            vote_count
          ),
          posts (
            id,
            content,
            media_url,
            media_type,
            is_hidden,
            moderation_status,
            topic,
            city
          )
        `)
        .order('created_at', { ascending: false })
        .limit(100),
      supabase
        .from('posts')
        .select('id, user_id, content, media_url, media_type, topic, city, is_hidden, moderation_status, created_at')
        .order('created_at', { ascending: false })
        .limit(60),
      supabase
        .from('comments')
        .select('id, user_id, poll_id, post_id, author, content, is_hidden, moderation_status, created_at')
        .order('created_at', { ascending: false })
        .limit(80),
    ]);

    const firstError = reportsRes.error || postsRes.error || commentsRes.error;
    if (firstError) {
      setError(firstError.message || 'Failed to load moderation queue.');
    }

    if (!reportsRes.error) setReports(reportsRes.data || []);
    if (!postsRes.error) setPosts(postsRes.data || []);
    if (!commentsRes.error) setComments(commentsRes.data || []);
    setLoading(false);
  }, [isAdmin]);

  useEffect(() => {
    if (!authLoading && isAdmin) {
      fetchAll();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, isAdmin, fetchAll]);

  if (authLoading) {
    return (
      <Layout>
        <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          Checking access...
        </div>
      </Layout>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin) {
    return (
      <Layout>
        <div className="mx-auto max-w-lg px-4 py-16 text-center">
          <div className="dn-card p-8">
            <ShieldAlert className="mx-auto h-10 w-10 text-rose-600 dark:text-rose-400" />
            <h1 className="mt-4 font-display text-xl font-extrabold text-[#1E293B] dark:text-white">
              Access Denied
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              This moderation dashboard is restricted to Decide Nepal administrators.
            </p>
            <Link to="/" className="mt-6 dn-btn-primary !rounded-full !px-6 text-sm">
              Back to Home
            </Link>
          </div>
        </div>
      </Layout>
    );
  }

  const updatePollModeration = async (keyId, pollId, updates, msg) => {
    if (!supabase) return;
    setBusyId(keyId);
    setError('');
    setActionMessage('');
    const { error: updateError } = await supabase
      .from('polls')
      .update(updates)
      .eq('id', pollId);

    if (updateError) {
      setError(updateError.message || 'Action blocked by permissions.');
    } else {
      setReports((prev) =>
        prev.map((r) =>
          r.poll_id === pollId
            ? { ...r, polls: r.polls ? { ...r.polls, ...updates } : r.polls }
            : r
        )
      );
      setActionMessage(msg);
    }
    setBusyId(null);
  };

  const deletePoll = async (keyId, poll) => {
    if (!supabase || !poll?.id) return;
    if (!window.confirm('Permanently delete this poll, its media, and its reports?')) return;
    setBusyId(keyId);
    setError('');
    setActionMessage('');

    const mediaUrls = collectPollMediaUrls(poll);
    const { error: deleteError } = await supabase
      .from('polls')
      .delete()
      .eq('id', poll.id);

    if (deleteError) {
      setError(deleteError.message || 'Failed to delete poll.');
    } else {
      await removeStorageUrls(supabase, mediaUrls);
      setReports((prev) => prev.filter((r) => r.poll_id !== poll.id));
      setActionMessage('Poll and any attached media deleted.');
    }
    setBusyId(null);
  };

  const updatePostModeration = async (keyId, postId, updates, msg) => {
    if (!supabase) return;
    setBusyId(keyId);
    setError('');
    setActionMessage('');
    const { error: updateError } = await supabase
      .from('posts')
      .update(updates)
      .eq('id', postId);

    if (updateError) {
      setError(updateError.message || 'Action blocked by permissions.');
    } else {
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, ...updates } : p))
      );
      setReports((prev) =>
        prev.map((r) =>
          r.post_id === postId
            ? { ...r, posts: r.posts ? { ...r.posts, ...updates } : r.posts }
            : r
        )
      );
      setActionMessage(msg);
    }
    setBusyId(null);
  };

  const deletePost = async (keyId, post) => {
    if (!supabase || !post?.id) return;
    if (!window.confirm('Permanently delete this post and its attached media?')) return;
    setBusyId(keyId);
    setError('');
    setActionMessage('');

    const mediaUrls = post.media_url ? [post.media_url] : [];
    const { error: deleteError } = await supabase
      .from('posts')
      .delete()
      .eq('id', post.id);

    if (deleteError) {
      setError(deleteError.message || 'Failed to delete post.');
    } else {
      await removeStorageUrls(supabase, mediaUrls);
      setPosts((prev) => prev.filter((p) => p.id !== post.id));
      setReports((prev) => prev.filter((r) => r.post_id !== post.id));
      setActionMessage('Post and any attached media deleted.');
    }
    setBusyId(null);
  };

  const updateCommentModeration = async (commentId, updates, msg) => {
    if (!supabase) return;
    setBusyId(commentId);
    setError('');
    setActionMessage('');
    const { error: updateError } = await supabase
      .from('comments')
      .update(updates)
      .eq('id', commentId);

    if (updateError) {
      setError(updateError.message || 'Action blocked by permissions.');
    } else {
      setComments((prev) =>
        prev.map((c) => (c.id === commentId ? { ...c, ...updates } : c))
      );
      setActionMessage(msg);
    }
    setBusyId(null);
  };

  const deleteComment = async (commentId) => {
    if (!supabase) return;
    if (!window.confirm('Permanently delete this comment?')) return;
    setBusyId(commentId);
    setError('');
    setActionMessage('');

    const { error: deleteError } = await supabase
      .from('comments')
      .delete()
      .eq('id', commentId);

    if (deleteError) {
      setError(deleteError.message || 'Failed to delete comment.');
    } else {
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      setActionMessage('Comment deleted.');
    }
    setBusyId(null);
  };

  const dismissReport = async (reportId) => {
    if (!supabase) return;
    setBusyId(reportId);
    setError('');
    setActionMessage('');

    const { error: deleteError } = await supabase
      .from('reports')
      .delete()
      .eq('id', reportId);

    if (deleteError) {
      setError(deleteError.message || 'Failed to dismiss report.');
    } else {
      setReports((prev) => prev.filter((r) => r.id !== reportId));
      setActionMessage('Report dismissed.');
    }
    setBusyId(null);
  };

  const matchesVisibilityFilter = (isHidden, exists = true) => {
    if (filter === 'hidden') return Boolean(isHidden);
    if (filter === 'approved') return exists && !isHidden;
    return true;
  };

  const filteredReports = reports.filter((r) => {
    const target = r.polls || r.posts;
    return matchesVisibilityFilter(target?.is_hidden, Boolean(target));
  });

  const filteredPosts = posts.filter((p) =>
    matchesVisibilityFilter(p.is_hidden, true)
  );

  const filteredComments = comments.filter((c) =>
    matchesVisibilityFilter(c.is_hidden, true)
  );

  const currentItems =
    section === 'reports'
      ? reports.map((r) => r.polls || r.posts)
      : section === 'posts'
      ? posts
      : comments;

  const hiddenCount = currentItems.filter((item) => item?.is_hidden).length;
  const visibleCount = currentItems.filter((item) => item && !item.is_hidden).length;

  return (
    <Layout>
      <div className="min-h-screen bg-white dark:bg-[#0B1120] overflow-x-clip">
        {/* Sticky Header */}
        <div className="sticky top-14 lg:top-0 z-10 dn-frosted border-b border-slate-200/85 dark:border-slate-800/90">
          <div className="px-4 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Link
                to="/"
                aria-label="Back to feed"
                className="min-h-[44px] min-w-[44px] -ml-2 rounded-full inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 dn-focus-ring"
              >
                <ArrowLeft className="h-5 w-5" />
              </Link>
              <div className="min-w-0">
                <h1 className="font-display text-[18px] font-extrabold text-[#1E293B] dark:text-white truncate">
                  Admin Moderation
                </h1>
                <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate">
                  Reports, posts, comments &amp; media cleanup
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={fetchAll}
              disabled={loading}
              className="dn-btn-secondary !px-3.5 text-xs shrink-0"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {/* Primary section underline tabs */}
          <div
            role="tablist"
            aria-label="Moderation queues"
            className="grid grid-cols-3 border-t border-slate-200/75 dark:border-slate-800/80"
          >
            {[
              { id: 'reports', label: 'Reports', count: reports.length, icon: Flag },
              { id: 'posts', label: 'Posts', count: posts.length, icon: FileText },
              { id: 'comments', label: 'Comments', count: comments.length, icon: MessageSquare },
            ].map((tab) => {
              const active = section === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setSection(tab.id);
                    setFilter('all');
                  }}
                  className={`relative min-h-[44px] flex items-center justify-center gap-1.5 text-xs sm:text-[13px] transition-colors hover:bg-slate-100/70 dark:hover:bg-white/[0.04] dn-focus-ring ${
                    active
                      ? 'font-bold text-[#1E293B] dark:text-white'
                      : 'font-medium text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <tab.icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{tab.label}</span>
                  <span className="dn-tabular text-[11px] opacity-75">({tab.count})</span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-1/2 -translate-x-1/2 h-[3px] w-12 rounded-full bg-[#526FF0]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-4 space-y-4">
          {/* Visibility sub-filters */}
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: `All (${currentItems.length})` },
              { id: 'hidden', label: `Hidden (${hiddenCount})` },
              { id: 'approved', label: `Visible (${visibleCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-[44px] sm:min-h-[38px] rounded-full px-4 py-1.5 text-xs font-semibold dn-tabular transition-colors dn-focus-ring ${
                  filter === tab.id
                    ? 'bg-[#526FF0] dark:bg-[#526FF0] text-white'
                    : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1E293B]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {error && (
            <div role="alert" className="dn-alert-error">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          {actionMessage && (
            <div role="status" aria-live="polite" className="dn-alert-success w-full">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{actionMessage}</span>
            </div>
          )}

          {loading ? (
            <div className="space-y-3" aria-label="Loading moderation queue">
              {[0, 1, 2].map((i) => (
                <div key={i} className="dn-card p-5 space-y-2.5">
                  <div className="h-4 w-1/3 dn-skeleton" />
                  <div className="h-4 w-3/4 dn-skeleton" />
                  <div className="h-9 w-1/2 dn-skeleton" />
                </div>
              ))}
            </div>
          ) : section === 'reports' ? (
            filteredReports.length === 0 ? (
              <div className="dn-empty-state">
                <p className="text-sm font-semibold text-[#1E293B] dark:text-white">
                  No reports in this queue.
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {filteredReports.map((report) => {
                  const poll = report.polls;
                  const post = report.posts;
                  const target = poll || post;
                  const isBusy = busyId === report.id;
                  return (
                    <div key={report.id} className="dn-card p-4 sm:p-5 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#526FF0]/12 dark:bg-[#526FF0]/22 px-2.5 py-0.5 text-[11px] font-bold text-[#526FF0] dark:text-[#9CB0FF] uppercase">
                          {post && !poll ? 'Post' : 'Poll'}
                        </span>
                        <span className="rounded-full bg-amber-100 dark:bg-amber-500/20 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-200">
                          {report.reason}
                        </span>
                        {target?.is_hidden ? (
                          <span className="rounded-full bg-rose-100 dark:bg-rose-500/20 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:text-rose-200">
                            Hidden
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-100 dark:bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-200">
                            Visible
                          </span>
                        )}
                        <span className="text-xs text-slate-400 dn-tabular">
                          {new Date(report.created_at).toLocaleString()}
                        </span>
                      </div>

                      <h3 className="text-sm sm:text-base font-bold text-[#1E293B] dark:text-white break-words">
                        {poll ? (
                          <Link
                            to={`/poll/${poll.id}`}
                            className="inline-flex items-center gap-1 hover:text-[#526FF0] hover:underline dn-focus-ring rounded"
                          >
                            <span>{poll.question}</span>
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                          </Link>
                        ) : post ? (
                          <Link
                            to={`/post/${post.id}`}
                            className="inline-flex items-center gap-1 hover:text-[#526FF0] hover:underline dn-focus-ring rounded"
                          >
                            <span>{post.content || '(Media post)'}</span>
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                          </Link>
                        ) : (
                          'Content unavailable'
                        )}
                      </h3>

                      {report.details && (
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                          {report.details}
                        </p>
                      )}
                      <p className="text-[11px] text-slate-400 break-all">
                        Reporter: {report.user_id || 'Anonymous'}
                      </p>

                      <div className="flex flex-wrap gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
                        {poll && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                updatePollModeration(
                                  report.id,
                                  poll.id,
                                  { is_hidden: false, moderation_status: 'approved' },
                                  'Poll approved and visible.'
                                )
                              }
                              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-500/35 bg-emerald-50 dark:bg-emerald-950/45 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 disabled:opacity-50 dn-focus-ring"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Approve / Restore</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                updatePollModeration(
                                  report.id,
                                  poll.id,
                                  { is_hidden: true, moderation_status: 'flagged' },
                                  'Poll hidden from public feed.'
                                )
                              }
                              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-amber-200 dark:border-amber-500/35 bg-amber-50 dark:bg-amber-950/45 px-3 py-2 text-xs font-semibold text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50 disabled:opacity-50 dn-focus-ring"
                            >
                              <EyeOff className="h-3.5 w-3.5" />
                              <span>Hide Poll</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => deletePoll(report.id, poll)}
                              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-500/35 bg-rose-50 dark:bg-rose-950/45 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-900/50 disabled:opacity-50 dn-focus-ring"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Delete Poll</span>
                            </button>
                          </>
                        )}

                        {post && !poll && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                updatePostModeration(
                                  report.id,
                                  post.id,
                                  { is_hidden: false, moderation_status: 'approved' },
                                  'Post approved and visible.'
                                )
                              }
                              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-500/35 bg-emerald-50 dark:bg-emerald-950/45 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 disabled:opacity-50 dn-focus-ring"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Approve / Restore</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                updatePostModeration(
                                  report.id,
                                  post.id,
                                  { is_hidden: true, moderation_status: 'flagged' },
                                  'Post hidden from public feed.'
                                )
                              }
                              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-amber-200 dark:border-amber-500/35 bg-amber-50 dark:bg-amber-950/45 px-3 py-2 text-xs font-semibold text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50 disabled:opacity-50 dn-focus-ring"
                            >
                              <EyeOff className="h-3.5 w-3.5" />
                              <span>Hide Post</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => deletePost(report.id, post)}
                              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-500/35 bg-rose-50 dark:bg-rose-950/45 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-900/50 disabled:opacity-50 dn-focus-ring"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Delete Post</span>
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => dismissReport(report.id)}
                          className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1E293B] disabled:opacity-50 dn-focus-ring"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>Dismiss Report</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : section === 'posts' ? (
            filteredPosts.length === 0 ? (
              <div className="dn-empty-state">
                <p className="text-sm font-semibold text-[#1E293B] dark:text-white">
                  No posts match this filter.
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {filteredPosts.map((post) => {
                  const isBusy = busyId === post.id;
                  return (
                    <div key={post.id} className="dn-card p-4 sm:p-5 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {post.is_hidden ? (
                          <span className="rounded-full bg-rose-100 dark:bg-rose-500/20 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:text-rose-200">
                            Hidden
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-100 dark:bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-200">
                            Visible
                          </span>
                        )}
                        {post.topic && (
                          <span className="text-xs font-semibold text-[#526FF0] dark:text-[#9CB0FF]">
                            {post.topic}
                          </span>
                        )}
                        {post.city && (
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            · {post.city}
                          </span>
                        )}
                        <span className="text-xs text-slate-400 dn-tabular">
                          {new Date(post.created_at).toLocaleString()}
                        </span>
                      </div>

                      <Link
                        to={`/post/${post.id}`}
                        className="block text-sm text-[#1E293B] dark:text-slate-100 hover:text-[#526FF0] break-words whitespace-pre-wrap dn-focus-ring rounded"
                      >
                        {post.content || '(Media-only post)'}
                      </Link>

                      {post.media_url && (
                        <p className="text-[11px] text-slate-400 truncate">
                          Attached media ({post.media_type || 'file'})
                        </p>
                      )}

                      <div className="flex flex-wrap gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            updatePostModeration(
                              post.id,
                              post.id,
                              { is_hidden: false, moderation_status: 'approved' },
                              'Post restored.'
                            )
                          }
                          className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-500/35 bg-emerald-50 dark:bg-emerald-950/45 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-200 hover:bg-emerald-100 disabled:opacity-50 dn-focus-ring"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Restore</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            updatePostModeration(
                              post.id,
                              post.id,
                              { is_hidden: true, moderation_status: 'flagged' },
                              'Post hidden.'
                            )
                          }
                          className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-amber-200 dark:border-amber-500/35 bg-amber-50 dark:bg-amber-950/45 px-3 py-2 text-xs font-semibold text-amber-800 dark:text-amber-200 hover:bg-amber-100 disabled:opacity-50 dn-focus-ring"
                        >
                          <EyeOff className="h-3.5 w-3.5" />
                          <span>Hide Post</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => deletePost(post.id, post)}
                          className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-500/35 bg-rose-50 dark:bg-rose-950/45 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-200 hover:bg-rose-100 disabled:opacity-50 dn-focus-ring"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete Post</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : filteredComments.length === 0 ? (
            <div className="dn-empty-state">
              <p className="text-sm font-semibold text-[#1E293B] dark:text-white">
                No comments match this filter.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredComments.map((comment) => {
                const isBusy = busyId === comment.id;
                const targetHref = comment.poll_id
                  ? `/poll/${comment.poll_id}`
                  : comment.post_id
                  ? `/post/${comment.post_id}`
                  : null;
                return (
                  <div key={comment.id} className="dn-card p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {comment.is_hidden ? (
                        <span className="rounded-full bg-rose-100 dark:bg-rose-500/20 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:text-rose-200">
                          Hidden
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-100 dark:bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-200">
                          Visible
                        </span>
                      )}
                      <span className="text-xs font-semibold text-[#1E293B] dark:text-slate-200">
                        {comment.author || 'Anonymous'}
                      </span>
                      <span className="text-xs text-slate-400 dn-tabular">
                        {new Date(comment.created_at).toLocaleString()}
                      </span>
                      {targetHref && (
                        <Link
                          to={targetHref}
                          className="text-xs font-semibold text-[#526FF0] hover:underline inline-flex items-center gap-1 dn-focus-ring rounded"
                        >
                          <span>View thread</span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      )}
                    </div>

                    <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words">
                      {comment.content}
                    </p>

                    <div className="flex flex-wrap gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          updateCommentModeration(
                            comment.id,
                            { is_hidden: false, moderation_status: 'approved' },
                            'Comment restored.'
                          )
                        }
                        className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-500/35 bg-emerald-50 dark:bg-emerald-950/45 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-200 hover:bg-emerald-100 disabled:opacity-50 dn-focus-ring"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Restore</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          updateCommentModeration(
                            comment.id,
                            { is_hidden: true, moderation_status: 'flagged' },
                            'Comment hidden.'
                          )
                        }
                        className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-amber-200 dark:border-amber-500/35 bg-amber-50 dark:bg-amber-950/45 px-3 py-2 text-xs font-semibold text-amber-800 dark:text-amber-200 hover:bg-amber-100 disabled:opacity-50 dn-focus-ring"
                      >
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>Hide Comment</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => deleteComment(comment.id)}
                        className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-500/35 bg-rose-50 dark:bg-rose-950/45 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-200 hover:bg-rose-100 disabled:opacity-50 dn-focus-ring"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete Comment</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
