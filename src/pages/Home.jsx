import { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search, SlidersHorizontal, Users, AlertCircle } from 'lucide-react';
import Layout from '../components/Layout';
import PollCard from '../components/PollCard';
import PostCard from '../components/PostCard';
import PostComposer from '../components/PostComposer';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { CATEGORIES, CITIES } from '../data/constants';

export default function Home({ mode = 'feed' }) {
  const isExplore = mode === 'explore';
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [polls, setPolls] = useState([]);
  const [posts, setPosts] = useState([]);
  const [followingIds, setFollowingIds] = useState(null); // Set of user IDs
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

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

  // Load current user's following list for the Following feed tab
  useEffect(() => {
    if (!user?.id) {
      setFollowingIds(new Set());
      return;
    }

    let cancelled = false;
    const loadFollowing = async () => {
      const { data, error } = await supabase
        .from('follows')
        .select('following_id')
        .eq('follower_id', user.id);

      if (!cancelled && !error) {
        setFollowingIds(new Set((data || []).map((r) => r.following_id)));
      }
    };

    loadFollowing();
    return () => {
      cancelled = true;
    };
  }, [user?.id, feedScope]);

  useEffect(() => {
    let cancelled = false;

    const loadFeed = async () => {
      setLoading(true);
      setErrorMsg('');

      try {
        const pollsPromise =
          sortBy === 'trending'
            ? supabase.rpc('get_trending_polls', { limit_count: 50 })
            : (() => {
                let query = supabase.from('polls_with_meta').select('*').limit(50);
                if (sortBy === 'top') {
                  query = query
                    .order('vote_count', { ascending: false })
                    .order('created_at', { ascending: false });
                } else {
                  query = query.order('created_at', { ascending: false });
                }
                return query;
              })();

        const postsPromise = supabase
          .from('posts')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(50);

        const [pollsRes, postsRes] = await Promise.all([pollsPromise, postsPromise]);

        if (pollsRes.error) throw pollsRes.error;
        if (!cancelled) {
          setPolls(pollsRes.data || []);
          setPosts(postsRes.error ? [] : postsRes.data || []);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err.message || 'Could not load feed right now.');
          setPolls([]);
          setPosts([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadFeed();
    return () => {
      cancelled = true;
    };
  }, [sortBy]);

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
    setPosts((prev) => [newPost, ...prev]);
  };

  const handlePollCreated = (newPoll) => {
    setPolls((prev) => [newPoll, ...prev]);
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

    const filteredPolls = polls
      .filter((poll) => {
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

    const filteredPosts = isExplore
      ? []
      : posts
          .filter((post) => {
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

    if (sortBy === 'latest' || feedScope === 'following') {
      return [...filteredPosts, ...filteredPolls].sort((a, b) => b.createdAt - a.createdAt);
    }

    // For You (trending / top): cleanly interleave posts and polls while preserving poll ranking
    if (filteredPosts.length === 0) return filteredPolls;
    if (filteredPolls.length === 0) return filteredPosts;

    const merged = [];
    let pIdx = 0;
    let sIdx = 0;
    // Always surface any very recent post (< 15 min old) first so newly published posts appear at top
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

  return (
    <Layout>
      <div className="min-h-screen bg-white">
        {/* Frosted editorial sticky header */}
        <div className="sticky top-14 lg:top-0 z-10 dn-frosted border-b border-zinc-200/80 px-4 py-3.5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="text-[20px] font-extrabold tracking-tight text-zinc-950 leading-tight">
                {isExplore ? 'Explore Polls' : 'Decide Nepal'}
              </h1>
              <p className="text-xs text-zinc-500 mt-0.5">
                {isExplore
                  ? 'Discover top topics and local voices across Nepal'
                  : 'Civic posts & community polls across Nepal'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                to="/discover"
                className="lg:hidden min-h-[44px] px-3 py-2 rounded-full border border-zinc-200 bg-white text-xs font-semibold text-zinc-700 hover:text-[#0f294a] inline-flex items-center gap-1.5 dn-focus-ring"
              >
                <Users className="h-4 w-4" />
                <span>People</span>
              </Link>
              <Link
                to="/create"
                className="min-h-[44px] inline-flex items-center gap-1.5 bg-[#0f294a] hover:bg-[#173b69] active:scale-[0.98] text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-sm transition-all dn-tactile-btn dn-focus-ring"
              >
                <Plus className="h-4 w-4" />
                <span>New poll</span>
              </Link>
            </div>
          </div>

          {/* For You / All vs Following tabs (Feed mode) + Sort tabs */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            {!isExplore && (
              <div
                role="tablist"
                aria-label="Feed stream"
                className="inline-flex items-center gap-1 bg-zinc-100/90 p-1 rounded-full"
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
                      className={`min-h-[40px] sm:min-h-[38px] px-4 py-1.5 rounded-full text-xs font-semibold transition-all dn-focus-ring ${
                        active
                          ? 'bg-[#0f294a] text-white shadow-sm'
                          : 'text-zinc-600 hover:text-zinc-950'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex items-center gap-1 bg-zinc-100/90 p-1 rounded-full w-fit">
              {[
                { id: 'trending', label: 'Trending' },
                { id: 'latest', label: 'Latest' },
                { id: 'top', label: 'Most voted' },
              ].map((tab) => {
                const active = sortBy === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSortBy(tab.id)}
                    className={`min-h-[40px] sm:min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all dn-focus-ring ${
                      active
                        ? 'bg-white text-[#0f294a] shadow-sm ring-1 ring-zinc-200/80'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search & Filters */}
          <div className="mt-3 flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isExplore ? 'Search polls...' : 'Search posts & polls...'}
                className="w-full min-h-[44px] text-sm sm:text-xs bg-zinc-50/90 border border-zinc-200/90 rounded-full pl-9 pr-3.5 py-2.5 focus:bg-white focus:border-[#0f294a] focus:outline-none focus:ring-2 focus:ring-[#0f294a]/15 transition-all"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={selectedCategory}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="flex-1 sm:flex-initial min-h-[44px] text-xs font-medium bg-zinc-50/90 border border-zinc-200/90 rounded-full px-3.5 py-2.5 text-zinc-700 focus:bg-white focus:border-[#0f294a] focus:outline-none focus:ring-2 focus:ring-[#0f294a]/15 transition-all"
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
                className="flex-1 sm:flex-initial min-h-[44px] text-xs font-medium bg-zinc-50/90 border border-zinc-200/90 rounded-full px-3.5 py-2.5 text-zinc-700 focus:bg-white focus:border-[#0f294a] focus:outline-none focus:ring-2 focus:ring-[#0f294a]/15 transition-all"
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
            <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
              {['All', ...CATEGORIES].map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleCategoryChange(cat)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-semibold border shrink-0 transition-colors dn-focus-ring ${
                      active
                        ? 'bg-[#0f294a] text-white border-[#0f294a]'
                        : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Central Stream */}
        <div className="p-3 sm:p-4 space-y-3.5 bg-zinc-50/70 min-h-[calc(100vh-11rem)]">
          {/* Post & Poll Composer at the top of the central feed */}
          {!isExplore && (
            <PostComposer
              onPostCreated={handlePostCreated}
              onPollCreated={handlePollCreated}
            />
          )}

          {loading ? (
            <div aria-label="Loading feed" className="space-y-3">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="dn-card p-4 sm:p-5 space-y-3 animate-pulse">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-5 w-16 rounded-full bg-zinc-200" />
                      <div className="h-3.5 w-24 rounded bg-zinc-100" />
                    </div>
                    <div className="h-4 w-12 rounded-full bg-zinc-100" />
                  </div>
                  <div className="h-5 w-4/5 rounded bg-zinc-200" />
                  <div className="space-y-2 pt-1">
                    <div className="h-11 w-full rounded-xl bg-zinc-100" />
                    <div className="h-11 w-full rounded-xl bg-zinc-100" />
                  </div>
                  <div className="flex items-center gap-5 pt-1">
                    <div className="h-4 w-10 rounded bg-zinc-100" />
                    <div className="h-4 w-10 rounded bg-zinc-100" />
                    <div className="h-4 w-14 rounded bg-zinc-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : errorMsg ? (
            <div
              role="alert"
              className="dn-card px-4 py-10 text-center text-sm text-red-700 bg-red-50/60 border-red-200 flex flex-col items-center gap-2"
            >
              <AlertCircle className="h-5 w-5" />
              <span>{errorMsg}</span>
            </div>
          ) : feedScope === 'following' && !user ? (
            <div className="dn-card px-6 py-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-[#0f294a]/10 text-[#0f294a] flex items-center justify-center mx-auto">
                <Users className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-zinc-900">
                Sign in to view your Following feed
              </p>
              <p className="text-xs text-zinc-500 max-w-xs mx-auto">
                Follow neighbors, civic organizers, and friends to see their posts and polls here.
              </p>
              <div className="flex items-center justify-center gap-2 pt-1">
                <Link
                  to="/login"
                  className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#0f294a] text-white text-xs font-semibold inline-flex items-center dn-focus-ring"
                >
                  Sign in
                </Link>
                <button
                  type="button"
                  onClick={() => setFeedScope('all')}
                  className="min-h-[44px] px-4 py-2.5 rounded-full border border-zinc-200 bg-white text-xs font-semibold text-zinc-700 dn-focus-ring"
                >
                  Switch to For You
                </button>
              </div>
            </div>
          ) : unifiedFeed.length === 0 ? (
            <div className="dn-card px-6 py-14 text-center">
              <div className="w-12 h-12 rounded-full bg-zinc-100 text-zinc-400 flex items-center justify-center mx-auto mb-3">
                {feedScope === 'following' ? (
                  <Users className="h-5 w-5" />
                ) : (
                  <SlidersHorizontal className="h-5 w-5" />
                )}
              </div>
              <p className="text-sm font-semibold text-zinc-900">
                {feedScope === 'following'
                  ? 'Your Following feed is quiet'
                  : 'No posts or polls match your filters'}
              </p>
              <p className="text-xs text-zinc-500 mt-1 max-w-xs mx-auto">
                {feedScope === 'following'
                  ? 'Follow people across Nepal to see their latest posts and polls here.'
                  : 'Try broadening your search or switching topics.'}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                {feedScope === 'following' && (
                  <Link
                    to="/discover"
                    className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#0f294a] text-white text-xs font-semibold inline-flex items-center gap-1.5 dn-focus-ring"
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
                    className="min-h-[44px] px-5 py-2 rounded-full text-xs font-semibold text-[#0f294a] bg-[#0f294a]/8 hover:bg-[#0f294a]/15 transition-colors dn-focus-ring"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            </div>
          ) : (
            unifiedFeed.map((entry) =>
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
            )
          )}
        </div>
      </div>
    </Layout>
  );
}
