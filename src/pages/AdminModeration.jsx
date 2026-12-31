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
} from 'lucide-react';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Stack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import DecideNepalLogo from '../components/DecideNepalLogo';
import HairlineEmptyState from '../components/HairlineEmptyState';
import Layout from '../components/Layout';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { collectPollMediaUrls, removeStorageUrls } from '../lib/storageHelpers';

// Astryx Button renders `href` links through a custom component; adapt it to React Router.
function RouterLink({ href, ...props }) {
  return <Link to={href} {...props} />;
}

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
          <Card padding={8} elevation="low">
            <Stack gap={4} align="center">
              <DecideNepalLogo variant="compact" />
              <ShieldAlert className="h-9 w-9 text-rose-600 dark:text-rose-400" aria-hidden="true" strokeWidth={1.75} />
              <Heading level={1} type="display-3" justify="center">
                Access denied
              </Heading>
              <Text color="secondary" justify="center">
                This moderation dashboard is restricted to Decide Nepal administrators
              </Text>
              <Button as={RouterLink} href="/" label="Back to home" variant="primary" />
            </Stack>
          </Card>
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
            <Button
              label="Refresh"
              variant="secondary"
              icon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
              isLoading={loading}
              onClick={fetchAll}
            />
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
            <div role="alert">
              <Banner status="error" title={error} />
            </div>
          )}
          {actionMessage && (
            <div role="status" aria-live="polite">
              <Banner status="success" title={actionMessage} />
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
              <HairlineEmptyState
                bordered
                title="No reports in this queue"
                description="Submitted reports on polls and posts will appear here for review"
              />
            ) : (
              <div className="space-y-3.5">
                {filteredReports.map((report) => {
                  const poll = report.polls;
                  const post = report.posts;
                  const target = poll || post;
                  const isBusy = busyId === report.id;
                  return (
                    <Card key={report.id} padding={5}>
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant="blue"
                            label={post && !poll ? 'Post' : 'Poll'}
                          />
                          <Badge variant="warning" label={report.reason} />
                          <Badge
                            variant={target?.is_hidden ? 'error' : 'success'}
                            label={target?.is_hidden ? 'Hidden' : 'Visible'}
                          />
                          <span className="text-xs text-[#64748B] dark:text-[#94A3B8] dn-tabular">
                            {new Date(report.created_at).toLocaleString()}
                          </span>
                        </div>

                        <h3 className="text-sm sm:text-base font-semibold text-[#1E293B] dark:text-[#F8FAFC] break-words">
                          {poll ? (
                            <Link
                              to={`/poll/${poll.id}`}
                              className="inline-flex items-center gap-1 hover:text-[#3F5CE0] dark:hover:text-[#8FA2F6] hover:underline dn-focus-ring rounded"
                            >
                              <span>{poll.question}</span>
                              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                            </Link>
                          ) : post ? (
                            <Link
                              to={`/post/${post.id}`}
                              className="inline-flex items-center gap-1 hover:text-[#3F5CE0] dark:hover:text-[#8FA2F6] hover:underline dn-focus-ring rounded"
                            >
                              <span>{post.content || '(Media post)'}</span>
                              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                            </Link>
                          ) : (
                            'Content unavailable'
                          )}
                        </h3>

                        {report.details && (
                          <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1]">
                            {report.details}
                          </p>
                        )}
                        <p className="text-xs text-[#64748B] dark:text-[#94A3B8] break-all">
                          Reporter: {report.user_id || 'Anonymous'}
                        </p>

                        <div className="flex flex-wrap gap-2 border-t border-[#E2E8F0] dark:border-[#1E293B] pt-3">
                          {poll && (
                            <>
                              <Button
                                label="Approve"
                                variant="secondary"
                                size="sm"
                                isDisabled={isBusy}
                                icon={<CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                                onClick={() =>
                                  updatePollModeration(
                                    report.id,
                                    poll.id,
                                    { is_hidden: false, moderation_status: 'approved' },
                                    'Poll approved and visible.'
                                  )
                                }
                              />
                              <Button
                                label="Hide poll"
                                variant="secondary"
                                size="sm"
                                isDisabled={isBusy}
                                icon={<EyeOff className="h-3.5 w-3.5" aria-hidden="true" />}
                                onClick={() =>
                                  updatePollModeration(
                                    report.id,
                                    poll.id,
                                    { is_hidden: true, moderation_status: 'flagged' },
                                    'Poll hidden from public feed.'
                                  )
                                }
                              />
                              <Button
                                label="Delete poll"
                                variant="destructive"
                                size="sm"
                                isDisabled={isBusy}
                                icon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                                onClick={() => deletePoll(report.id, poll)}
                              />
                            </>
                          )}

                          {post && !poll && (
                            <>
                              <Button
                                label="Approve"
                                variant="secondary"
                                size="sm"
                                isDisabled={isBusy}
                                icon={<CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                                onClick={() =>
                                  updatePostModeration(
                                    report.id,
                                    post.id,
                                    { is_hidden: false, moderation_status: 'approved' },
                                    'Post approved and visible.'
                                  )
                                }
                              />
                              <Button
                                label="Hide post"
                                variant="secondary"
                                size="sm"
                                isDisabled={isBusy}
                                icon={<EyeOff className="h-3.5 w-3.5" aria-hidden="true" />}
                                onClick={() =>
                                  updatePostModeration(
                                    report.id,
                                    post.id,
                                    { is_hidden: true, moderation_status: 'flagged' },
                                    'Post hidden from public feed.'
                                  )
                                }
                              />
                              <Button
                                label="Delete post"
                                variant="destructive"
                                size="sm"
                                isDisabled={isBusy}
                                icon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                                onClick={() => deletePost(report.id, post)}
                              />
                            </>
                          )}

                          <Button
                            label="Dismiss report"
                            variant="ghost"
                            size="sm"
                            isDisabled={isBusy}
                            icon={<XCircle className="h-3.5 w-3.5" aria-hidden="true" />}
                            onClick={() => dismissReport(report.id)}
                          />
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )
          ) : section === 'posts' ? (
            filteredPosts.length === 0 ? (
              <HairlineEmptyState
                bordered
                title="No posts match this filter"
                description="Switch visibility filters to view other posts"
              />
            ) : (
              <div className="space-y-3.5">
                {filteredPosts.map((post) => {
                  const isBusy = busyId === post.id;
                  return (
                    <Card key={post.id} padding={5}>
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant={post.is_hidden ? 'error' : 'success'}
                            label={post.is_hidden ? 'Hidden' : 'Visible'}
                          />
                          {post.topic && (
                            <span className="text-xs font-semibold text-[#3F5CE0] dark:text-[#8FA2F6]">
                              {post.topic}
                            </span>
                          )}
                          {post.city && (
                            <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                              {post.city}
                            </span>
                          )}
                          <span className="text-xs text-[#64748B] dark:text-[#94A3B8] dn-tabular">
                            {new Date(post.created_at).toLocaleString()}
                          </span>
                        </div>

                        <Link
                          to={`/post/${post.id}`}
                          className="block text-sm text-[#1E293B] dark:text-[#F8FAFC] hover:text-[#3F5CE0] dark:hover:text-[#8FA2F6] break-words whitespace-pre-wrap dn-focus-ring rounded"
                        >
                          {post.content || '(Media-only post)'}
                        </Link>

                        {post.media_url && (
                          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                            Attached media ({post.media_type || 'file'})
                          </p>
                        )}

                        <div className="flex flex-wrap gap-2 border-t border-[#E2E8F0] dark:border-[#1E293B] pt-3">
                          <Button
                            label="Restore"
                            variant="secondary"
                            size="sm"
                            isDisabled={isBusy}
                            icon={<CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                            onClick={() =>
                              updatePostModeration(
                                post.id,
                                post.id,
                                { is_hidden: false, moderation_status: 'approved' },
                                'Post restored.'
                              )
                            }
                          />
                          <Button
                            label="Hide post"
                            variant="secondary"
                            size="sm"
                            isDisabled={isBusy}
                            icon={<EyeOff className="h-3.5 w-3.5" aria-hidden="true" />}
                            onClick={() =>
                              updatePostModeration(
                                post.id,
                                post.id,
                                { is_hidden: true, moderation_status: 'flagged' },
                                'Post hidden.'
                              )
                            }
                          />
                          <Button
                            label="Delete post"
                            variant="destructive"
                            size="sm"
                            isDisabled={isBusy}
                            icon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                            onClick={() => deletePost(post.id, post)}
                          />
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )
          ) : filteredComments.length === 0 ? (
            <HairlineEmptyState
              bordered
              title="No comments match this filter"
              description="Switch visibility filters to review other comments"
            />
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
                  <Card key={comment.id} padding={5}>
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={comment.is_hidden ? 'error' : 'success'}
                          label={comment.is_hidden ? 'Hidden' : 'Visible'}
                        />
                        <span className="text-xs font-semibold text-[#1E293B] dark:text-[#F8FAFC]">
                          {comment.author || 'Anonymous'}
                        </span>
                        <span className="text-xs text-[#64748B] dark:text-[#94A3B8] dn-tabular">
                          {new Date(comment.created_at).toLocaleString()}
                        </span>
                        {targetHref && (
                          <Link
                            to={targetHref}
                            className="text-xs font-semibold text-[#3F5CE0] dark:text-[#8FA2F6] hover:underline inline-flex items-center gap-1 dn-focus-ring rounded"
                          >
                            <span>View thread</span>
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        )}
                      </div>

                      <p className="text-sm text-[#1E293B] dark:text-[#E2E8F0] whitespace-pre-wrap break-words">
                        {comment.content}
                      </p>

                      <div className="flex flex-wrap gap-2 border-t border-[#E2E8F0] dark:border-[#1E293B] pt-3">
                        <Button
                          label="Restore"
                          variant="secondary"
                          size="sm"
                          isDisabled={isBusy}
                          icon={<CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                          onClick={() =>
                            updateCommentModeration(
                              comment.id,
                              { is_hidden: false, moderation_status: 'approved' },
                              'Comment restored.'
                            )
                          }
                        />
                        <Button
                          label="Hide comment"
                          variant="secondary"
                          size="sm"
                          isDisabled={isBusy}
                          icon={<EyeOff className="h-3.5 w-3.5" aria-hidden="true" />}
                          onClick={() =>
                            updateCommentModeration(
                              comment.id,
                              { is_hidden: true, moderation_status: 'flagged' },
                              'Comment hidden.'
                            )
                          }
                        />
                        <Button
                          label="Delete comment"
                          variant="destructive"
                          size="sm"
                          isDisabled={isBusy}
                          icon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                          onClick={() => deleteComment(comment.id)}
                        />
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
