import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  SlidersHorizontal,
  Users,
  AlertCircle,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import Layout from '../components/Layout';
import PollCard from '../components/PollCard';
import PostCard from '../components/PostCard';
import PostComposer from '../components/PostComposer';
import { FOLLOW_CHANGED_EVENT } from '../components/FollowButton';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { CATEGORIES, CITIES } from '../data/constants';

const PAGE_SIZE = 15;

export default function Home({ mode = 'feed' }) {
  const isExplore = mode === 'explore';
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [polls, setPolls] = useState([]);
  const [posts, setPosts] = useState([]);
  const [followingIds, setFollowingIds] = useState(null);
  const [followingLoading, setFollowingLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMorePolls, setHasMorePolls] = useState(false);
  const [hasMorePosts, setHasMorePosts] = useState(false);
  const [pollPage, setPollPage] = useState(0);
  const [postPage, setPostPage] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const [feedScope, setFeedScope] = useState('all'); // 'all' | 'following'
  const [sortBy, setSortBy] = useState(isExplore ? 'top' : 'trending'); // trending | latest | top
  const [selectedCategory, setSelectedCategory] = useState(
    () => searchParams.get('category') || 'All'
  );
  const [selectedCity, setSelectedCity] = useState(
    () => searchParams.get('city') || 'All'
  );
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setSortBy(isExplore ? 'top' : 'trending');
    if (isExplore) setFeedScope('all');
  }, [isExplore]);

  useEffect(() => {
    const paramCat = searchParams.get('category');
    const paramCity = searchParams.get('city');
    if (paramCat) setSelectedCategory(paramCat);
    if (paramCity) setSelectedCity(paramCity);
  }, [searchParams]);

  const fetchFollowingIds = useCallback(async (uid) => {
    if (!uid) {
      setFollowingIds(new Set());
      setFollowingLoading(false);
      return;
    }

    setFollowingLoading(true);
    const { data, error } = await supabase
      .from('follows')
      .select('following_id')
      .eq('follower_id', uid);

    if (error) {
      console.error('Error loading following list:', error);
      setFollowingIds((prev) => prev ?? new Set());
    } else {
      setFollowingIds(new Set((data || []).map((r) => r.following_id).filter(Boolean)));
    }
    setFollowingLoading(false);
  }, []);

  // Load current user's following list & stay in sync with FOLLOW_CHANGED_EVENT
  useEffect(() => {
    fetchFollowingIds(user?.id);
  }, [user?.id, fetchFollowingIds]);

  useEffect(() => {
    if (!user?.id) return;

    const handleGlobalFollowChange = (event) => {
      const detail = event?.detail;
      if (!detail || detail.followerId !== user.id) return;
      setFollowingIds((prev) => {
        const next = new Set(prev || []);
        if (detail.isFollowing) {
          next.add(detail.followingId);
        } else {
          next.delete(detail.followingId);
        }
        return next;
      });
    };

    window.addEventListener(FOLLOW_CHANGED_EVENT, handleGlobalFollowChange);
    return () => {
      window.removeEventListener(FOLLOW_CHANGED_EVENT, handleGlobalFollowChange);
    };
  }, [user?.id]);

  const fetchPollsPage = useCallback(async (pageIndex, currentSort) => {
    const from = pageIndex * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    if (currentSort === 'trending') {
      const limitCount = (pageIndex + 1) * PAGE_SIZE + 1;
      const res = await supabase.rpc('get_trending_polls', {
        limit_count: limitCount,
      });
      if (res.error) return { data: [], hasMore: false, error: res.error };
      const allRows = res.data || [];
      return {
        data: allRows.slice(from, from + PAGE_SIZE),
        hasMore: allRows.length > from + PAGE_SIZE,
        error: null,
      };
    }

    let query = supabase.from('polls_with_meta').select('*');
    if (currentSort === 'top') {
      query = query
        .order('vote_count', { ascending: false })
        .order('created_at', { ascending: false });
    } else {
      query = query.order('created_at', { ascending: false });
    }

    const res = await query.range(from, to + 1);
    if (res.error) return { data: [], hasMore: false, error: res.error };
    const rows = res.data || [];
    return {
      data: rows.slice(0, PAGE_SIZE),
      hasMore: rows.length > PAGE_SIZE,
      error: null,
    };
  }, []);

  const fetchPostsPage = useCallback(async (pageIndex) => {
    const from = pageIndex * PAGE_SIZE;
    const to = from + PAGE_SIZE; // fetch 1 extra to detect hasMore
    const res = await supabase
      .from('posts')
      .select('*')
      .order('created_at', { ascending: false })
      .range(from, to);

    if (res.error) return { data: [], hasMore: false, error: res.error };
    const rows = res.data || [];
    return {
      data: rows.slice(0, PAGE_SIZE),
      hasMore: rows.length > PAGE_SIZE,
      error: null,
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadInitialFeed = async () => {
      setLoading(true);
      setErrorMsg('');
      setPollPage(0);
      setPostPage(0);

      try {
        const [pollsResult, postsResult] = await Promise.all([
          fetchPollsPage(0, sortBy),
          fetchPostsPage(0),
        ]);

        if (cancelled) return;

        const errors = [];
        if (pollsResult.error) errors.push(pollsResult.error.message || 'Could not load polls.');
        if (postsResult.error) errors.push(postsResult.error.message || 'Could not load posts.');

        if (errors.length > 0) {
          setErrorMsg(errors.join(' '));
        }

        setPolls(pollsResult.data);
        setHasMorePolls(pollsResult.hasMore);
        setPosts(postsResult.data);
        setHasMorePosts(postsResult.hasMore);
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err?.message || 'Could not load feed right now.');
          setPolls([]);
          setPosts([]);
          setHasMorePolls(false);
          setHasMorePosts(false);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadInitialFeed();
    return () => {
      cancelled = true;
    };
  }, [sortBy, isExplore, reloadTick, fetchPollsPage, fetchPostsPage]);

  const handleLoadMore = async () => {
    if (loadingMore || (!hasMorePolls && !hasMorePosts)) return;
    setLoadingMore(true);
    setErrorMsg('');

    try {
      const nextPollPage = pollPage + 1;
      const nextPostPage = postPage + 1;

      const [pollsResult, postsResult] = await Promise.all([
        hasMorePolls
          ? fetchPollsPage(nextPollPage, sortBy)
          : Promise.resolve({ data: [], hasMore: false, error: null }),
        !isExplore && hasMorePosts
          ? fetchPostsPage(nextPostPage)
          : Promise.resolve({ data: [], hasMore: false, error: null }),
      ]);

      if (pollsResult.error || postsResult.error) {
        setErrorMsg(
          pollsResult.error?.message ||
            postsResult.error?.message ||
            'Could not load more items.'
        );
      }

      if (pollsResult.data.length > 0) {
        setPolls((prev) => {
          const seen = new Set(prev.map((p) => p.id));
          return [...prev, ...pollsResult.data.filter((p) => !seen.has(p.id))];
        });
        setPollPage(nextPollPage);
      }
      setHasMorePolls(pollsResult.hasMore);

      if (postsResult.data.length > 0) {
        setPosts((prev) => {
          const seen = new Set(prev.map((p) => p.id));
          return [...prev, ...postsResult.data.filter((p) => !seen.has(p.id))];
        });
        setPostPage(nextPostPage);
      }
      setHasMorePosts(postsResult.hasMore);
    } catch (err) {
      setErrorMsg(err?.message || 'Could not load more items.');
    } finally {
      setLoadingMore(false);
    }
  };

  const handleCategoryChange = (value) => {
    setSelectedCategory(value);
    const next = new URLSearchParams(searchParams);
    if (value === 'All') next.delete('category');
    else next.set('category', value);
    setSearchParams(next, { replace: true });
  };

  const handleCityChange = (value) => {
    setSelectedCity(value);
    const next = new URLSearchParams(searchParams);
    if (value === 'All') next.delete('city');
    else next.set('city', value);
    setSearchParams(next, { replace: true });
  };

  const handleDeletePoll = (deletedId) => {
    setPolls((prev) => prev.filter((p) => p.id !== deletedId));
  };

  const handleDeletePost = (deletedId) => {
    setPosts((prev) => prev.filter((p) => p.id !== deletedId));
  };

  const handlePostCreated = (newPost) => {
    setPosts((prev) => [newPost, ...prev.filter((p) => p.id !== newPost.id)]);
  };

  const handlePollCreated = (newPoll) => {
    setPolls((prev) => [newPoll, ...prev.filter((p) => p.id !== newPoll.id)]);
  };

  const unifiedFeed = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const isFollowingFilter = feedScope === 'following';

    const matchUser = (ownerId) => {
      if (!isFollowingFilter) return true;
      if (!user?.id) return false;
      if (ownerId === user.id) return true;
      return followingIds ? followingIds.has(ownerId) : false;
    };

    const seenPollIds = new Set();
    const filteredPolls = polls
      .filter((poll) => {
        if (!poll?.id || seenPollIds.has(poll.id)) return false;
        seenPollIds.add(poll.id);
        if (!matchUser(poll.user_id)) return false;
        if (selectedCategory !== 'All' && poll.category !== selectedCategory) return false;
        if (selectedCity !== 'All' && poll.city !== selectedCity) return false;
        if (q) {
          const hay = `${poll.question || ''} ${poll.category || ''} ${poll.city || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map((item, idx) => ({
        kind: 'poll',
        id: `poll-${item.id}`,
        createdAt: item.created_at ? new Date(item.created_at).getTime() : 0,
        rank: idx,
        item,
      }));

    const seenPostIds = new Set();
    const filteredPosts =
      isExplore && sortBy !== 'discussions'
        ? []
        : posts
            .filter((post) => {
              if (!post?.id || seenPostIds.has(post.id)) return false;
              seenPostIds.add(post.id);
              if (!matchUser(post.user_id)) return false;
              if (selectedCategory !== 'All' && post.topic !== selectedCategory) return false;
              if (selectedCity !== 'All' && post.city !== selectedCity) return false;
              if (q) {
                const hay = `${post.content || ''} ${post.topic || ''} ${post.city || ''}`.toLowerCase();
                if (!hay.includes(q)) return false;
              }
              return true;
            })
            .map((item, idx) => ({
              kind: 'post',
              id: `post-${item.id}`,
              createdAt: item.created_at ? new Date(item.created_at).getTime() : 0,
              rank: idx,
              item,
            }));

    if (isExplore && sortBy === 'discussions') {
      return filteredPosts.sort((a, b) => b.createdAt - a.createdAt);
    }

    if (sortBy === 'latest' || feedScope === 'following') {
      return [...filteredPosts, ...filteredPolls].sort((a, b) => b.createdAt - a.createdAt);
    }

    if (filteredPosts.length === 0) return filteredPolls;
    if (filteredPolls.length === 0) return filteredPosts;

    const merged = [];
    let pIdx = 0;
    let sIdx = 0;
    const now = Date.now();
    while (sIdx < filteredPosts.length && now - filteredPosts[sIdx].createdAt < 15 * 60 * 1000) {
      merged.push(filteredPosts[sIdx++]);
    }
    while (pIdx < filteredPolls.length || sIdx < filteredPosts.length) {
      if (pIdx < filteredPolls.length) merged.push(filteredPolls[pIdx++]);
      if (sIdx < filteredPosts.length) merged.push(filteredPosts[sIdx++]);
      if (pIdx < filteredPolls.length) merged.push(filteredPolls[pIdx++]);
    }
    return merged;
  }, [
    polls,
    posts,
    selectedCategory,
    selectedCity,
    searchQuery,
    sortBy,
    feedScope,
    isExplore,
    user?.id,
    followingIds,
  ]);

  const showFeedSkeleton =
    loading || (feedScope === 'following' && Boolean(user?.id) && followingLoading && followingIds === null);
  const canLoadMore = hasMorePolls || (!isExplore && hasMorePosts);

  return (
    <Layout>
      <div className="min-h-screen bg-white dark:bg-[#0A1120]">
        {/* Flat Sticky Frosted X-Style Header & Underline Tabs */}
        <div className="sticky top-14 lg:top-0 z-10 dn-frosted border-b border-slate-200/85 dark:border-slate-800/90">
          <div className="px-4 pt-3 pb-2 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h1 className="font-display text-[19px] font-extrabold tracking-tight text-[#101F3A] dark:text-white leading-tight truncate">
                {isExplore ? 'Explore' : 'Decide Nepal'}
              </h1>
              <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate">
                {isExplore
                  ? 'Trending polls, popular discussions, topics & local hubs'
                  : 'Discover · Vote · Discuss · Decide'}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <Link
                to="/discover"
                className="lg:hidden dn-btn-secondary !px-3 !rounded-full text-xs"
              >
                <Users className="h-4 w-4 text-[#526FF0]" />
                <span>People</span>
              </Link>
              <Link
                to="/create"
                className="lg:hidden dn-btn-coral !px-3.5 text-xs"
              >
                <Plus className="h-4 w-4" />
                <span>New poll</span>
              </Link>
            </div>
          </div>

          {/* Primary Underline Tabs: For You / Following (Home) */}
          {!isExplore && (
            <div
              role="tablist"
              aria-label="Feed stream"
              className="grid grid-cols-2 border-b border-slate-200/75 dark:border-slate-800/80"
            >
              {[
                { id: 'all', label: 'For You' },
                { id: 'following', label: 'Following' },
              ].map((tab) => {
                const active = feedScope === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFeedScope(tab.id)}
                    className={`relative min-h-[44px] flex items-center justify-center text-[13.5px] transition-colors hover:bg-slate-100/70 dark:hover:bg-white/[0.04] dn-focus-ring ${
                      active
                        ? 'font-bold text-[#101F3A] dark:text-white'
                        : 'font-medium text-slate-500 dark:text-slate-400 hover:text-[#101F3A] dark:hover:text-slate-200'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-1/2 -translate-x-1/2 h-[3px] w-14 rounded-full bg-[#526FF0]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Sort Underline Tabs: Trending / Latest / Most voted (+ Discussions on Explore) */}
          <div
            role="tablist"
            aria-label="Sort stream"
            className="flex items-center px-2 overflow-x-auto border-b border-slate-200/70 dark:border-slate-800/70"
          >
            {(isExplore
              ? [
                  { id: 'trending', label: 'Trending' },
                  { id: 'latest', label: 'Latest' },
                  { id: 'top', label: 'Most voted' },
                  { id: 'discussions', label: 'Discussions' },
                ]
              : [
                  { id: 'trending', label: 'Trending' },
                  { id: 'latest', label: 'Latest' },
                  { id: 'top', label: 'Most voted' },
                ]
            ).map((tab) => {
              const active = sortBy === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSortBy(tab.id)}
                  className={`relative min-h-[44px] flex-1 sm:flex-none px-3.5 flex items-center justify-center text-[13px] shrink-0 transition-colors hover:bg-slate-100/60 dark:hover:bg-white/[0.03] dn-focus-ring ${
                    active
                      ? 'font-bold text-[#101F3A] dark:text-white'
                      : 'font-medium text-slate-500 dark:text-slate-400 hover:text-[#101F3A] dark:hover:text-slate-200'
                  }`}
                >
                  <span>{tab.label}</span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-1/2 -translate-x-1/2 h-[3px] w-10 rounded-full bg-[#E33B55]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Search & Compact Filters */}
          <div className="px-4 py-2.5 flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isExplore ? 'Search polls...' : 'Search posts & polls...'}
                className="w-full min-h-[44px] text-sm sm:text-xs bg-[#F7F9FC] dark:bg-[#121D33] border border-slate-200/90 dark:border-slate-700/80 rounded-full pl-9 pr-3.5 py-2 focus:bg-white dark:focus:bg-[#0E172A] focus:border-[#526FF0] focus:outline-none focus:ring-2 focus:ring-[#526FF0]/20 transition-all"
              />
            </div>
            <div className="grid grid-cols-2 sm:flex gap-2">
              <select
                value={selectedCategory}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="min-w-0 min-h-[44px] text-xs font-medium bg-[#F7F9FC] dark:bg-[#121D33] border border-slate-200/90 dark:border-slate-700/80 rounded-full px-3 py-2 text-slate-700 dark:text-slate-200 focus:bg-white dark:focus:bg-[#0E172A] focus:border-[#526FF0] focus:outline-none focus:ring-2 focus:ring-[#526FF0]/20 transition-all"
                aria-label="Filter by category"
              >
                <option value="All">All topics</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <select
                value={selectedCity}
                onChange={(e) => handleCityChange(e.target.value)}
                className="min-w-0 min-h-[44px] text-xs font-medium bg-[#F7F9FC] dark:bg-[#121D33] border border-slate-200/90 dark:border-slate-700/80 rounded-full px-3 py-2 text-slate-700 dark:text-slate-200 focus:bg-white dark:focus:bg-[#0E172A] focus:border-[#526FF0] focus:outline-none focus:ring-2 focus:ring-[#526FF0]/20 transition-all"
                aria-label="Filter by city"
              >
                <option value="All">All cities</option>
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isExplore && (
            <div className="px-4 pb-2.5 flex items-center gap-1.5 overflow-x-auto">
              {['All', ...CATEGORIES].map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleCategoryChange(cat)}
                    className={`min-h-[44px] sm:min-h-[36px] px-3.5 py-1 rounded-full text-xs font-semibold border shrink-0 transition-colors dn-focus-ring ${
                      active
                        ? 'bg-[#101F3A] dark:bg-[#526FF0] text-white border-transparent'
                        : 'bg-transparent text-slate-600 dark:text-slate-300 border-slate-200/90 dark:border-slate-700 hover:border-[#526FF0]/50 hover:text-[#526FF0]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Flush Hairline Feed Stream — Zero "Boxes Inside Boxes" */}
        <div className="bg-white dark:bg-[#0A1120] min-h-[calc(100vh-11rem)]">
          {!isExplore && (
            <PostComposer
              onPostCreated={handlePostCreated}
              onPollCreated={handlePollCreated}
            />
          )}

          {errorMsg && (
            <div className="p-4 border-b border-slate-200/80 dark:border-slate-800/90">
              <div
                role="alert"
                className="dn-alert-error justify-between items-center flex-wrap"
              >
                <span className="inline-flex items-center gap-2 font-medium">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setReloadTick((n) => n + 1)}
                  className="min-h-[44px] px-3.5 py-1.5 rounded-xl border border-rose-200 bg-white dark:bg-[#192845] text-xs font-semibold text-rose-700 dark:text-rose-200 hover:bg-rose-100 inline-flex items-center gap-1.5 dn-focus-ring"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Retry</span>
                </button>
              </div>
            </div>
          )}

          {showFeedSkeleton ? (
            <div aria-label="Loading feed">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="px-4 py-5 sm:px-5 border-b border-slate-200/80 dark:border-slate-800/90 space-y-3 animate-pulse"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-full dn-skeleton" />
                      <div className="h-3.5 w-36 dn-skeleton" />
                    </div>
                    <div className="h-4 w-6 dn-skeleton" />
                  </div>
                  <div className="h-5 w-4/5 dn-skeleton" />
                  <div className="space-y-2 pt-1">
                    <div className="h-11 w-full rounded-xl dn-skeleton" />
                    <div className="h-11 w-full rounded-xl dn-skeleton" />
                  </div>
                  <div className="flex items-center gap-8 pt-1">
                    <div className="h-4 w-10 dn-skeleton" />
                    <div className="h-4 w-10 dn-skeleton" />
                    <div className="h-4 w-10 dn-skeleton" />
                  </div>
                </div>
              ))}
            </div>
          ) : feedScope === 'following' && !user ? (
            <div className="px-6 py-14 text-center space-y-3 border-b border-slate-200/80 dark:border-slate-800/90">
              <div className="w-12 h-12 rounded-full bg-[#526FF0]/10 text-[#526FF0] flex items-center justify-center mx-auto">
                <Users className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-[#101F3A] dark:text-white">
                Sign in to view your Following feed
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                Follow neighbors, civic organizers, and friends to see their posts and polls here.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <Link
                  to="/login"
                  className="dn-btn-primary !rounded-full !px-5 text-xs"
                >
                  Sign in
                </Link>
                <button
                  type="button"
                  onClick={() => setFeedScope('all')}
                  className="dn-btn-secondary !rounded-full !px-4 text-xs"
                >
                  Switch to For You
                </button>
              </div>
            </div>
          ) : unifiedFeed.length === 0 ? (
            <div className="px-6 py-14 text-center border-b border-slate-200/80 dark:border-slate-800/90">
              <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto mb-3">
                {feedScope === 'following' ? (
                  <Users className="h-5 w-5" />
                ) : (
                  <SlidersHorizontal className="h-5 w-5" />
                )}
              </div>
              <p className="text-sm font-semibold text-[#101F3A] dark:text-white">
                {feedScope === 'following'
                  ? 'Your Following feed is quiet'
                  : 'No posts or polls match your filters'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs mx-auto">
                {feedScope === 'following'
                  ? 'Follow people across Nepal to see their latest posts and polls here.'
                  : 'Try broadening your search or switching topics.'}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                {feedScope === 'following' && (
                  <Link
                    to="/discover"
                    className="dn-btn-primary !rounded-full !px-5 text-xs"
                  >
                    <Users className="h-4 w-4" />
                    <span>Discover People</span>
                  </Link>
                )}
                {(selectedCategory !== 'All' || selectedCity !== 'All' || searchQuery) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('All');
                      setSelectedCity('All');
                      setSearchQuery('');
                      setSearchParams({}, { replace: true });
                    }}
                    className="dn-btn-secondary !rounded-full !px-5 text-xs"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              {unifiedFeed.map((entry) =>
                entry.kind === 'post' ? (
                  <PostCard
                    key={entry.id}
                    post={entry.item}
                    onDelete={handleDeletePost}
                  />
                ) : (
                  <PollCard
                    key={entry.id}
                    poll={entry.item}
                    onDelete={handleDeletePoll}
                  />
                )
              )}

              {canLoadMore && (
                <div className="py-5 px-4 flex justify-center">
                  <button
                    type="button"
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                    className="dn-btn-secondary !rounded-full !px-6 text-xs"
                  >
                    {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>{loadingMore ? 'Loading more...' : 'Load more'}</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}
