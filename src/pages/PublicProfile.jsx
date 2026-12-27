import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, MapPin, User, BarChart3, Vote, Bookmark } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabaseClient';
import FollowButton, { FOLLOW_CHANGED_EVENT } from '../components/FollowButton';
import FollowersModal from '../components/FollowersModal';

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
  const [myPolls, setMyPolls] = useState([]);
  const [votedPolls, setVotedPolls] = useState([]);
  const [savedPolls, setSavedPolls] = useState([]);
  const [activeTab, setActiveTab] = useState('polls');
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
    setMyPolls([]);
    setVotedPolls([]);
    setSavedPolls([]);
    setActiveTab('polls');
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

        const [
          { data: createdData },
          { data: votesData },
          { data: savedData },
          followersRes,
          followingRes,
        ] = await Promise.all([
          supabase
            .from('polls_with_meta')
            .select('*')
            .eq('user_id', targetUserId)
            .order('created_at', { ascending: false }),
          supabase
            .from('poll_votes')
            .select('poll_id')
            .eq('user_id', targetUserId),
          supabase
            .from('saved_polls')
            .select('poll_id')
            .eq('user_id', targetUserId),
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
        setMyPolls(createdData || []);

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

        const votedIds = [
          ...new Set((votesData || []).map((v) => v.poll_id).filter(Boolean)),
        ];
        const savedIds = [
          ...new Set((savedData || []).map((s) => s.poll_id).filter(Boolean)),
        ];

        const [votedRes, savedRes] = await Promise.all([
          votedIds.length
            ? supabase
                .from('polls_with_meta')
                .select('*')
                .in('id', votedIds)
                .order('created_at', { ascending: false })
            : Promise.resolve({ data: [] }),
          savedIds.length
            ? supabase
                .from('polls_with_meta')
                .select('*')
                .in('id', savedIds)
                .order('created_at', { ascending: false })
            : Promise.resolve({ data: [] }),
        ]);

        if (cancelled) return;
        setVotedPolls(votedRes.data || []);
        setSavedPolls(savedRes.data || []);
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

      // Instant count feedback when toggling follow on this profile directly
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

  const currentList =
    activeTab === 'polls'
      ? myPolls
      : activeTab === 'votes'
      ? votedPolls
      : savedPolls;

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-50">
        <header className="sticky top-0 z-20 dn-frosted border-b border-zinc-200/80">
          <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
            <div className="h-4 w-14 rounded bg-zinc-200 animate-pulse" />
            <span className="text-sm font-bold text-[#0f294a]">Profile</span>
            <div className="w-6" />
          </div>
        </header>
        <main className="max-w-3xl mx-auto px-4 py-6 space-y-6 animate-pulse" aria-label="Loading profile">
          <div className="dn-card overflow-hidden">
            <div className="h-24 bg-zinc-200" />
            <div className="px-6 pb-6">
              <div className="flex items-end justify-between -mt-10 mb-4">
                <div className="w-20 h-20 rounded-full bg-zinc-300 border-4 border-white" />
                <div className="h-9 w-24 rounded-xl bg-zinc-200" />
              </div>
              <div className="space-y-2">
                <div className="h-5 w-40 rounded bg-zinc-200" />
                <div className="h-3.5 w-24 rounded bg-zinc-100" />
              </div>
              <div className="grid grid-cols-3 gap-4 mt-5 pt-4 border-t border-zinc-100">
                <div className="h-10 rounded-xl bg-zinc-100" />
                <div className="h-10 rounded-xl bg-zinc-100" />
                <div className="h-10 rounded-xl bg-zinc-100" />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="dn-card p-4 h-32 bg-white" />
            <div className="dn-card p-4 h-32 bg-white" />
          </div>
        </main>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl border border-zinc-200/80 p-8 text-center space-y-4 shadow-sm">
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
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0f294a] hover:bg-[#173b69] text-white rounded-xl text-sm font-medium"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Feed
          </button>
        </div>
      </div>
    );
  }

  const displayName = profile.full_name || profile.username || 'User';
  const initials = (displayName || profile.email || '?')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-zinc-50">
      {/* Dedicated Frosted Top Bar */}
      <header className="sticky top-0 z-20 dn-frosted border-b border-zinc-200/80">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 text-sm font-medium text-zinc-700 hover:text-[#0f294a] rounded-lg px-1 py-0.5 dn-focus-ring"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
          <span className="text-sm font-bold tracking-tight text-[#0f294a]">Profile</span>
          <div className="w-6" />
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {/* Profile Header Card */}
        <section className="dn-card overflow-hidden">
          <div className="h-24 bg-gradient-to-r from-[#0f294a] via-[#1c3d6e] to-[#b91c3c]" />
          <div className="px-6 pb-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-10 mb-4">
              <div className="w-20 h-20 rounded-full bg-[#0f294a] text-white border-4 border-white shadow-md flex items-center justify-center font-bold text-2xl">
                {initials}
              </div>
              <div className="flex items-start gap-2">
                {user?.id !== profile.id && (
                  <FollowButton
                    userId={profile.id}
                    username={profile.username}
                    refreshKey={followRefreshKey}
                    onFollowChange={handleFollowChange}
                  />
                )}
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium text-zinc-600 hover:text-[#0f294a] border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-colors"
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  Home
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-zinc-900">{displayName}</h1>
                {profile.city && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-100 text-zinc-700">
                    <MapPin className="h-3 w-3 text-[#b91c3c]" />
                    {profile.city}
                  </span>
                )}
              </div>
              {profile.username && (
                <p className="text-sm text-zinc-500">@{profile.username}</p>
              )}
              {profile.bio && (
                <p className="text-sm text-zinc-700 pt-1">{profile.bio}</p>
              )}
            </div>

            {countError && (
              <div
                role="alert"
                className="mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs"
              >
                {countError}
              </div>
            )}

            {/* Stats */}
            <div className="flex gap-4 mt-4 pt-4 border-t border-zinc-100">
              <button
                type="button"
                onClick={() => setFollowModalTab('followers')}
                className="dn-tactile-btn text-center flex-1 py-1.5 rounded-xl border border-transparent hover:border-zinc-200/80 hover:bg-zinc-50 dn-focus-ring"
              >
                <div className="text-lg font-bold text-zinc-900 tabular-nums">
                  {followerCount}
                </div>
                <div className="text-xs text-zinc-500">Followers</div>
              </button>
              <button
                type="button"
                onClick={() => setFollowModalTab('following')}
                className="dn-tactile-btn text-center flex-1 py-1.5 rounded-xl border border-transparent hover:border-zinc-200/80 hover:bg-zinc-50 dn-focus-ring"
              >
                <div className="text-lg font-bold text-zinc-900 tabular-nums">
                  {followingCount}
                </div>
                <div className="text-xs text-zinc-500">Following</div>
              </button>
              <div className="text-center flex-1 py-1.5">
                <div className="text-lg font-bold text-zinc-900 tabular-nums">
                  {myPolls.length}
                </div>
                <div className="text-xs text-zinc-500">Polls</div>
              </div>
            </div>
          </div>
        </section>

        {/* Pill Tabs */}
        <section className="space-y-4">
          <div
            role="tablist"
            aria-label="User poll lists"
            className="flex gap-1 bg-zinc-200/65 p-1 rounded-xl w-fit"
          >
            {[
              { id: 'polls', label: 'Polls', count: myPolls.length },
              { id: 'votes', label: 'Votes', count: votedPolls.length },
              { id: 'saved', label: 'Saved', count: savedPolls.length },
            ].map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1.5 dn-focus-ring ${
                    isSelected
                      ? 'bg-white text-[#0f294a] shadow-sm ring-1 ring-zinc-200/80'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`tabular-nums text-[11px] ${
                      isSelected ? 'text-[#0f294a]/75' : 'text-zinc-400'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {currentList.length === 0 ? (
            <div className="dn-card p-10 text-center flex flex-col items-center">
              <div className="w-12 h-12 rounded-full bg-zinc-100 text-zinc-400 flex items-center justify-center mb-3">
                {activeTab === 'polls' && <BarChart3 className="h-5 w-5" />}
                {activeTab === 'votes' && <Vote className="h-5 w-5" />}
                {activeTab === 'saved' && <Bookmark className="h-5 w-5" />}
              </div>
              <p className="text-sm font-semibold text-zinc-900">
                {activeTab === 'polls' && 'No polls yet'}
                {activeTab === 'votes' && 'No votes yet'}
                {activeTab === 'saved' && 'No saved polls yet'}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {activeTab === 'polls' && "This user hasn't created any polls yet."}
                {activeTab === 'votes' && "This user hasn't voted on any polls yet."}
                {activeTab === 'saved' && "This user hasn't saved any polls yet."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentList.map((poll) => {
                const isClosed = poll.is_expired || poll.is_closed;
                return (
                  <Link
                    key={poll.id}
                    to={`/poll/${poll.id}`}
                    className="dn-card dn-card-interactive p-4 flex flex-col justify-between gap-3 dn-focus-ring"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#0f294a]/10 text-[#0f294a] truncate">
                          {poll.category || 'General'}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                            isClosed
                              ? 'bg-zinc-100 text-zinc-500'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {isClosed ? 'Closed' : 'Active'}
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
          )}
        </section>
      </main>

      {/* Followers / Following Modal */}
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
    </div>
  );
}
