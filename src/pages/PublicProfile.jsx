import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  ChevronRight,
  Home as HomeIcon,
  MapPin,
  User,
  BarChart3,
  FileText,
  MessageSquare,
  Image as ImageIcon,
  Film,
  Lock,
  Settings as SettingsIcon,
  Users,
  AlertCircle,
} from 'lucide-react';
import Layout from '../components/Layout';
import UserAvatar from '../components/UserAvatar';
import PostCard from '../components/PostCard';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabaseClient';
import FollowButton, { FOLLOW_CHANGED_EVENT } from '../components/FollowButton';
import FollowersModal from '../components/FollowersModal';
import { getPollStatus, normalizePollOptions } from '../lib/pollHelpers';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function PublicProfile() {
  const { user, refreshProfile } = useAuth();
  const { userId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [countError, setCountError] = useState(null);
  const [userPosts, setUserPosts] = useState([]);
  const [userPolls, setUserPolls] = useState([]);
  const [userReplies, setUserReplies] = useState([]);
  const [activeTab, setActiveTab] = useState('posts'); // posts | polls | replies | media
  const [followerCount, setFollowerCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [followModalTab, setFollowModalTab] = useState(null);
  const [followRefreshKey, setFollowRefreshKey] = useState(0);
  const countsRequestIdRef = useRef(0);

  const fetchFollowCounts = useCallback(async (targetProfileId) => {
    if (!targetProfileId) return;

    const requestId = ++countsRequestIdRef.current;

    const [followersRes, followingRes] = await Promise.all([
      supabase
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('following_id', targetProfileId),
      supabase
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('follower_id', targetProfileId),
    ]);

    if (requestId !== countsRequestIdRef.current) return;
    if (followersRes.error) throw followersRes.error;
    if (followingRes.error) throw followingRes.error;

    setFollowerCount(followersRes.count ?? 0);
    setFollowingCount(followingRes.count ?? 0);
    setCountError(null);
  }, []);

  useEffect(() => {
    if (!userId) return;

    let cancelled = false;
    const requestId = ++countsRequestIdRef.current;
    setFollowModalTab(null);
    setProfile(null);
    setUserPosts([]);
    setUserPolls([]);
    setUserReplies([]);
    setActiveTab('posts');
    setFollowerCount(0);
    setFollowingCount(0);

    const fetchProfileData = async () => {
      setLoading(true);
      setError(null);
      setCountError(null);

      try {
        const lookupColumn = UUID_REGEX.test(userId) ? 'id' : 'username';
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq(lookupColumn, userId)
          .maybeSingle();

        if (profileError) throw profileError;
        if (!profileData) throw new Error('Profile not found');
        if (cancelled) return;

        const targetUserId = profileData.id;

        const [postsRes, pollsRes, repliesRes, followersRes, followingRes] =
          await Promise.all([
            supabase
              .from('posts')
              .select('*')
              .eq('user_id', targetUserId)
              .order('created_at', { ascending: false }),
            supabase
              .from('polls_with_meta')
              .select('*')
              .eq('user_id', targetUserId)
              .order('created_at', { ascending: false }),
            supabase
              .from('comments')
              .select('id, poll_id, post_id, parent_id, content, created_at')
              .eq('user_id', targetUserId)
              .order('created_at', { ascending: false })
              .limit(40),
            supabase
              .from('follows')
              .select('*', { count: 'exact', head: true })
              .eq('following_id', targetUserId),
            supabase
              .from('follows')
              .select('*', { count: 'exact', head: true })
              .eq('follower_id', targetUserId),
          ]);

        if (cancelled) return;

        setProfile(profileData);
        const contentErrors = [];
        if (postsRes.error) contentErrors.push(postsRes.error.message || 'Could not load posts.');
        if (pollsRes.error) contentErrors.push(pollsRes.error.message || 'Could not load polls.');
        if (repliesRes.error) contentErrors.push(repliesRes.error.message || 'Could not load replies.');
        if (contentErrors.length > 0) {
          setCountError(contentErrors.join(' '));
        }

        const loadedPosts = postsRes.data || [];
        const loadedPolls = pollsRes.data || [];
        setUserPosts(loadedPosts);
        setUserPolls(loadedPolls);
        setUserReplies(repliesRes.data || []);

        // Default to Polls tab if user has polls but no posts yet
        if (loadedPosts.length === 0 && loadedPolls.length > 0) {
          setActiveTab('polls');
        }

        if (requestId === countsRequestIdRef.current) {
          if (followersRes.error || followingRes.error) {
            const countsErr = followersRes.error || followingRes.error;
            console.error('Error fetching follow counts:', countsErr);
            setFollowerCount(profileData.follower_count ?? 0);
            setFollowingCount(profileData.following_count ?? 0);
            setCountError(
              countsErr?.message || 'Could not load live follower counts.'
            );
          } else {
            setFollowerCount(followersRes.count ?? 0);
            setFollowingCount(followingRes.count ?? 0);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
          console.error('Error fetching profile:', err);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchProfileData();

    return () => {
      cancelled = true;
    };
  }, [userId, location.key]);

  useEffect(() => {
    if (!profile?.id) return;

    const refreshLiveCounts = () => {
      fetchFollowCounts(profile.id).catch((err) => {
        console.error('Error refreshing follow counts:', err);
      });
    };

    const handleGlobalFollowChange = (event) => {
      const detail = event?.detail;
      if (
        !detail ||
        detail.followingId === profile.id ||
        detail.followerId === profile.id
      ) {
        setFollowRefreshKey((prev) => prev + 1);
        refreshLiveCounts();
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshLiveCounts();
      }
    };

    const handlePageShow = (event) => {
      if (event.persisted) {
        setFollowRefreshKey((prev) => prev + 1);
        refreshLiveCounts();
      }
    };

    window.addEventListener(FOLLOW_CHANGED_EVENT, handleGlobalFollowChange);
    window.addEventListener('pageshow', handlePageShow);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener(FOLLOW_CHANGED_EVENT, handleGlobalFollowChange);
      window.removeEventListener('pageshow', handlePageShow);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [profile?.id, fetchFollowCounts]);

  const handleFollowChange = useCallback(
    async (isNowFollowing, targetId) => {
      if (!profile?.id) return;

      if (targetId === profile.id && typeof isNowFollowing === 'boolean') {
        setFollowerCount((prev) => Math.max(0, prev + (isNowFollowing ? 1 : -1)));
      }
      setFollowRefreshKey((prev) => prev + 1);

      try {
        await fetchFollowCounts(profile.id);
        if (refreshProfile) {
          await refreshProfile();
        }
      } catch (err) {
        console.error('Error refreshing follow counts:', err);
        setCountError(err?.message || 'Could not refresh follower counts.');
      }
    },
    [profile?.id, fetchFollowCounts, refreshProfile]
  );

  const isOwnProfile = Boolean(user?.id && profile?.id && user.id === profile.id);
  const hideFollowerLists = Boolean(profile?.hide_follower_lists) && !isOwnProfile;
  const isPrivateView = Boolean(profile?.is_private) && !isOwnProfile;

  const mediaItems = useMemo(() => {
    const items = [];
    userPosts.forEach((post) => {
      if (post.media_url) {
        items.push({
          key: `post-${post.id}`,
          url: post.media_url,
          type: post.media_type === 'video' ? 'video' : 'image',
          to: `/post/${post.id}`,
          caption: post.content || 'Post media',
          createdAt: post.created_at ? new Date(post.created_at).getTime() : 0,
        });
      }
    });
    userPolls.forEach((poll) => {
      if (poll.image_url) {
        items.push({
          key: `poll-cover-${poll.id}`,
          url: poll.image_url,
          type: 'image',
          to: `/poll/${poll.id}`,
          caption: poll.question,
          createdAt: poll.created_at ? new Date(poll.created_at).getTime() : 0,
        });
      }
      normalizePollOptions(poll.options).forEach((opt, idx) => {
        if (opt.image_url) {
          items.push({
            key: `poll-opt-${poll.id}-${idx}`,
            url: opt.image_url,
            type: 'image',
            to: `/poll/${poll.id}`,
            caption: `${poll.question} — ${opt.text}`,
            createdAt: poll.created_at ? new Date(poll.created_at).getTime() : 0,
          });
        }
      });
    });
    return items.sort((a, b) => b.createdAt - a.createdAt);
  }, [userPosts, userPolls]);

  if (loading) {
    return (
      <Layout>
        <div className="min-h-screen bg-zinc-50/70">
          <div className="px-4 py-5 space-y-5 animate-pulse" aria-label="Loading profile">
            <div className="dn-card overflow-hidden">
              <div className="h-24 bg-zinc-200" />
              <div className="px-6 pb-6">
                <div className="flex items-end justify-between -mt-10 mb-4">
                  <div className="w-20 h-20 rounded-full bg-zinc-300 border-4 border-white" />
                  <div className="h-11 w-28 rounded-xl bg-zinc-200" />
                </div>
                <div className="space-y-2">
                  <div className="h-5 w-40 rounded bg-zinc-200" />
                  <div className="h-3.5 w-24 rounded bg-zinc-100" />
                </div>
                <div className="grid grid-cols-3 gap-4 mt-5 pt-4 border-t border-zinc-100">
                  <div className="h-12 rounded-xl bg-zinc-100" />
                  <div className="h-12 rounded-xl bg-zinc-100" />
                  <div className="h-12 rounded-xl bg-zinc-100" />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="dn-card p-4 h-32 bg-white" />
              <div className="dn-card p-4 h-32 bg-white" />
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (error || !profile) {
    return (
      <Layout>
        <div className="min-h-[70vh] bg-zinc-50/70 flex items-center justify-center p-4">
          <div role="alert" className="w-full max-w-md dn-card p-8 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-red-50 text-red-600 flex items-center justify-center">
              <User className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-bold text-zinc-900">Profile Not Found</h1>
            <p className="text-sm text-zinc-500">
              {error || 'The requested profile could not be found.'}
            </p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 bg-[#526FF0] hover:bg-[#3F5CE0] text-white rounded-xl text-sm font-semibold dn-focus-ring"
            >
              <HomeIcon className="h-4 w-4" />
              Back to Feed
            </button>
          </div>
        </div>
      </Layout>
    );
  }

  const displayName = profile.full_name || profile.username || 'User';

  const tabs = isPrivateView
    ? [
        { id: 'posts', label: 'Posts', count: userPosts.length },
        { id: 'polls', label: 'Polls', count: userPolls.length },
      ]
    : [
        { id: 'posts', label: 'Posts', count: userPosts.length },
        { id: 'polls', label: 'Polls', count: userPolls.length },
        { id: 'replies', label: 'Replies', count: userReplies.length },
        { id: 'media', label: 'Media', count: mediaItems.length },
      ];

  return (
    <Layout>
      <div className="min-h-screen bg-zinc-50/70">
        {/* Sticky Editorial Breadcrumb Bar */}
        <div className="sticky top-14 lg:top-0 z-10 dn-frosted border-b border-zinc-200/80 px-4 py-3">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 mb-1"
          >
            <Link
              to="/"
              className="inline-flex items-center gap-1 min-h-[32px] px-1.5 -ml-1.5 rounded-lg hover:text-[#526FF0] hover:bg-zinc-100/80 transition-colors dn-focus-ring"
            >
              <HomeIcon className="h-3.5 w-3.5" />
              <span>Feed</span>
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-zinc-400" />
            <span className="text-zinc-900 font-semibold truncate px-1">
              {profile.username ? `@${profile.username}` : displayName}
            </span>
          </nav>

          <div className="flex items-center justify-between gap-2">
            <h1 className="text-lg font-extrabold tracking-tight text-zinc-950 truncate">
              {displayName}
            </h1>
            <div className="flex items-center gap-1.5 shrink-0">
              <Link
                to="/discover"
                className="min-h-[44px] px-3 py-2 rounded-xl border border-zinc-200 bg-white text-xs font-semibold text-zinc-700 hover:text-[#526FF0] hover:bg-zinc-50 inline-flex items-center gap-1.5 dn-focus-ring"
              >
                <Users className="h-4 w-4" />
                <span className="hidden sm:inline">Discover</span>
              </Link>
              <Link
                to="/"
                className="min-h-[44px] px-3 py-2 rounded-xl border border-zinc-200 bg-white text-xs font-semibold text-zinc-700 hover:text-[#526FF0] hover:bg-zinc-50 inline-flex items-center gap-1.5 dn-focus-ring"
              >
                <HomeIcon className="h-4 w-4" />
                <span>Feed</span>
              </Link>
              {isOwnProfile && (
                <Link
                  to="/settings"
                  className="min-h-[44px] px-3 py-2 rounded-xl border border-zinc-200 bg-white text-xs font-semibold text-zinc-700 hover:text-[#526FF0] hover:bg-zinc-50 inline-flex items-center gap-1.5 dn-focus-ring"
                >
                  <SettingsIcon className="h-4 w-4" />
                  <span className="hidden sm:inline">Settings</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        <div className="px-4 py-5 space-y-5">
          {/* Profile Header Card */}
          <section className="dn-card overflow-hidden">
            <div className="relative h-28 sm:h-32 dn-midnight-surface overflow-hidden">
              {profile.cover_url && (
                <img
                  src={profile.cover_url}
                  alt={`${displayName} cover`}
                  className="h-full w-full object-cover"
                />
              )}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-[#526FF0]"
              />
            </div>
            <div className="px-5 sm:px-6 pb-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-10 mb-4">
                <UserAvatar
                  src={profile.avatar_url}
                  name={displayName}
                  username={profile.username}
                  size="xl"
                  className="border-4 border-white shadow-md"
                />
                <div className="flex items-start gap-2">
                  {!isOwnProfile && (
                    <FollowButton
                      userId={profile.id}
                      username={profile.username}
                      refreshKey={followRefreshKey}
                      onFollowChange={handleFollowChange}
                    />
                  )}
                  {isOwnProfile && (
                    <Link
                      to="/profile"
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#526FF0] bg-[#526FF0]/[0.06] hover:bg-[#526FF0]/12 border border-[#526FF0]/15 rounded-xl transition-colors dn-focus-ring"
                    >
                      Manage Profile
                    </Link>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold text-zinc-900">{displayName}</h2>
                  {profile.city && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-100 text-zinc-700">
                      <MapPin className="h-3 w-3 text-[#526FF0]" />
                      {profile.city}
                    </span>
                  )}
                  {profile.is_private && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-100 text-zinc-600">
                      <Lock className="h-3 w-3" />
                      Private
                    </span>
                  )}
                </div>
                {profile.username && (
                  <p className="text-sm text-zinc-500">@{profile.username}</p>
                )}
                {profile.bio && (
                  <p className="text-sm text-zinc-700 pt-1 leading-relaxed">{profile.bio}</p>
                )}
              </div>

              {countError && (
                <div role="alert" className="mt-4 dn-alert-error">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{countError}</span>
                </div>
              )}

              {/* Stats */}
              <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-zinc-100">
                {hideFollowerLists ? (
                  <>
                    <div className="text-center py-2.5 rounded-xl bg-zinc-50/70">
                      <div className="text-lg font-bold text-zinc-900 tabular-nums">
                        {followerCount}
                      </div>
                      <div className="text-xs text-zinc-500">Followers</div>
                    </div>
                    <div className="text-center py-2.5 rounded-xl bg-zinc-50/70">
                      <div className="text-lg font-bold text-zinc-900 tabular-nums">
                        {followingCount}
                      </div>
                      <div className="text-xs text-zinc-500">Following</div>
                    </div>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setFollowModalTab('followers')}
                      className="dn-tactile-btn min-h-[56px] text-center py-2 rounded-xl border border-transparent hover:border-zinc-200/80 hover:bg-zinc-50 dn-focus-ring"
                    >
                      <div className="text-lg font-bold text-zinc-900 tabular-nums">
                        {followerCount}
                      </div>
                      <div className="text-xs text-zinc-500">Followers</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFollowModalTab('following')}
                      className="dn-tactile-btn min-h-[56px] text-center py-2 rounded-xl border border-transparent hover:border-zinc-200/80 hover:bg-zinc-50 dn-focus-ring"
                    >
                      <div className="text-lg font-bold text-zinc-900 tabular-nums">
                        {followingCount}
                      </div>
                      <div className="text-xs text-zinc-500">Following</div>
                    </button>
                  </>
                )}
                <div className="min-h-[56px] flex flex-col justify-center text-center py-2">
                  <div className="text-lg font-bold text-zinc-900 tabular-nums">
                    {userPosts.length + userPolls.length}
                  </div>
                  <div className="text-xs text-zinc-500">Posts &amp; Polls</div>
                </div>
              </div>
              {hideFollowerLists && (
                <p className="mt-2 text-[11px] text-zinc-500 flex items-center gap-1">
                  <Lock className="h-3 w-3" />
                  <span>This user hides their follower and following lists.</span>
                </p>
              )}
            </div>
          </section>

          {/* Tabs: Posts, Polls, Replies, Media */}
          <section className="space-y-4">
            <div
              role="tablist"
              aria-label="User content tabs"
              className="flex gap-1 bg-zinc-200/65 p-1 rounded-xl overflow-x-auto max-w-full sm:w-fit"
            >
              {tabs.map((tab) => {
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={isSelected}
                    onClick={() => setActiveTab(tab.id)}
                    className={`min-h-[44px] shrink-0 px-3.5 sm:px-4 py-2 rounded-lg text-xs font-semibold transition-all inline-flex items-center justify-center gap-1.5 dn-focus-ring ${
                      isSelected
                        ? 'bg-[#526FF0] text-white shadow-sm'
                        : 'text-slate-600 hover:text-[#1E293B]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`tabular-nums text-[11px] ${
                        isSelected ? 'text-[#93c5fd]' : 'text-slate-400'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {isPrivateView && (
              <div className="rounded-xl border border-zinc-200/80 bg-white px-4 py-3 text-xs text-zinc-600 flex items-center gap-2">
                <Lock className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                <span>
                  This profile is private — replies and media tabs are hidden.
                </span>
              </div>
            )}

            {activeTab === 'posts' ? (
              userPosts.length === 0 ? (
                <div className="dn-card p-10 text-center flex flex-col items-center">
                  <div className="w-12 h-12 rounded-full bg-zinc-100 text-zinc-400 flex items-center justify-center mb-3">
                    <FileText className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-semibold text-zinc-900">No posts yet</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    This user hasn&apos;t shared any posts yet.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {userPosts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={{
                        ...post,
                        author: {
                          id: profile.id,
                          full_name: profile.full_name,
                          username: profile.username,
                          avatar_url: profile.avatar_url,
                        },
                      }}
                      onDelete={(deletedId) =>
                        setUserPosts((prev) => prev.filter((p) => p.id !== deletedId))
                      }
                    />
                  ))}
                </div>
              )
            ) : activeTab === 'polls' ? (
              userPolls.length === 0 ? (
                <div className="dn-card p-10 text-center flex flex-col items-center">
                  <div className="w-12 h-12 rounded-full bg-zinc-100 text-zinc-400 flex items-center justify-center mb-3">
                    <BarChart3 className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-semibold text-zinc-900">No polls yet</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    This user hasn&apos;t created any polls yet.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {userPolls.map((poll) => {
                    const status = getPollStatus(poll);
                    return (
                      <Link
                        key={poll.id}
                        to={`/poll/${poll.id}`}
                        className="dn-card dn-card-interactive p-4 flex flex-col justify-between gap-3 dn-focus-ring"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#526FF0]/10 text-[#526FF0] truncate">
                              {poll.category || 'General'}
                            </span>
                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums shrink-0 ${
                                status.tone === 'closed'
                                  ? 'bg-zinc-100 text-zinc-500'
                                  : status.tone === 'urgent'
                                  ? 'bg-amber-50 text-amber-800'
                                  : 'bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              {status.label}
                            </span>
                          </div>
                          <h3 className="text-sm font-semibold text-zinc-900 line-clamp-2 leading-snug">
                            {poll.question}
                          </h3>
                        </div>
                        <div className="flex items-center justify-between text-xs text-zinc-500 pt-2 border-t border-zinc-100">
                          <span>{poll.city || 'Nepal'}</span>
                          <span className="font-semibold text-zinc-700 tabular-nums">
                            {poll.vote_count || 0} votes
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )
            ) : activeTab === 'replies' ? (
              userReplies.length === 0 ? (
                <div className="dn-card p-10 text-center flex flex-col items-center">
                  <div className="w-12 h-12 rounded-full bg-zinc-100 text-zinc-400 flex items-center justify-center mb-3">
                    <MessageSquare className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-semibold text-zinc-900">No replies yet</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    This user hasn&apos;t replied to any posts or polls yet.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {userReplies.map((reply) => {
                    const targetLink = reply.poll_id
                      ? `/poll/${reply.poll_id}`
                      : reply.post_id
                      ? `/post/${reply.post_id}`
                      : '/';
                    return (
                      <Link
                        key={reply.id}
                        to={targetLink}
                        className="block dn-card dn-card-interactive p-4 space-y-1.5 dn-focus-ring"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
                          <span className="font-semibold text-[#526FF0]">
                            {reply.poll_id ? 'Reply on Poll' : 'Reply on Post'}
                          </span>
                          <span className="tabular-nums">
                            {reply.created_at
                              ? new Date(reply.created_at).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                })
                              : ''}
                          </span>
                        </div>
                        <p className="text-sm text-zinc-800 leading-relaxed whitespace-pre-wrap break-words">
                          {reply.content}
                        </p>
                      </Link>
                    );
                  })}
                </div>
              )
            ) : mediaItems.length === 0 ? (
              <div className="dn-card p-10 text-center flex flex-col items-center">
                <div className="w-12 h-12 rounded-full bg-zinc-100 text-zinc-400 flex items-center justify-center mb-3">
                  <ImageIcon className="h-5 w-5" />
                </div>
                <p className="text-sm font-semibold text-zinc-900">No media yet</p>
                <p className="mt-1 text-xs text-zinc-500">
                  Photos and videos shared by this user will appear here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {mediaItems.map((media) => (
                  <Link
                    key={media.key}
                    to={media.to}
                    className="group relative aspect-square rounded-xl overflow-hidden border border-zinc-200/90 bg-zinc-100 dn-focus-ring"
                  >
                    {media.type === 'video' ? (
                      <>
                        <video
                          src={media.url}
                          preload="metadata"
                          muted
                          playsInline
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute top-2 right-2 h-7 w-7 rounded-full bg-zinc-900/75 text-white inline-flex items-center justify-center">
                          <Film className="h-3.5 w-3.5" />
                        </span>
                      </>
                    ) : (
                      <img
                        src={media.url}
                        alt={media.caption}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    )}
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Followers / Following Modal */}
        {!hideFollowerLists && (
          <FollowersModal
            isOpen={followModalTab !== null}
            onClose={() => setFollowModalTab(null)}
            userId={profile.id}
            initialTab={followModalTab || 'followers'}
            followerCount={followerCount}
            followingCount={followingCount}
            refreshKey={followRefreshKey}
            onFollowChange={handleFollowChange}
          />
        )}
      </div>
    </Layout>
  );
}
