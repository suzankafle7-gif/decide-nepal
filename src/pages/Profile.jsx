import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  ChevronRight,
  User,
  MapPin,
  LogOut,
  Save,
  Plus,
  Check,
  Edit3,
  X,
  Bookmark,
  Vote,
  BarChart3,
  Settings as SettingsIcon,
  Home as HomeIcon,
} from 'lucide-react';
import Layout from '../components/Layout';
import AvatarUploader from '../components/AvatarUploader';
import UserAvatar from '../components/UserAvatar';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabaseClient';
import { FOLLOW_CHANGED_EVENT } from '../components/FollowButton';
import FollowersModal from '../components/FollowersModal';
import { getPollStatus } from '../lib/pollHelpers';

export default function Profile() {
  const { user, profile, loading, refreshProfile, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [activeTab, setActiveTab] = useState('polls');
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [city, setCity] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  const [myPolls, setMyPolls] = useState([]);
  const [votedPolls, setVotedPolls] = useState([]);
  const [savedPolls, setSavedPolls] = useState([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [followModalTab, setFollowModalTab] = useState(null);
  const [followRefreshKey, setFollowRefreshKey] = useState(0);
  const [followerCount, setFollowerCount] = useState(null);
  const [followingCount, setFollowingCount] = useState(null);
  const countsRequestIdRef = useRef(0);
  const lastUserIdRef = useRef(null);

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setUsername(profile.username || '');
      setCity(profile.city || '');
      setBio(profile.bio || '');
      setAvatarUrl(profile.avatar_url || '');
    } else if (user?.user_metadata?.full_name) {
      setFullName(user.user_metadata.full_name);
    }
  }, [profile, user]);

  const fetchFollowCounts = useCallback(async (uid) => {
    if (!uid) return;

    const requestId = ++countsRequestIdRef.current;

    const [followersRes, followingRes] = await Promise.all([
      supabase
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('following_id', uid),
      supabase
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('follower_id', uid),
    ]);

    if (requestId !== countsRequestIdRef.current) return;
    if (followersRes.error) throw followersRes.error;
    if (followingRes.error) throw followingRes.error;

    setFollowerCount(followersRes.count ?? 0);
    setFollowingCount(followingRes.count ?? 0);
  }, []);

  useEffect(() => {
    if (!user?.id) {
      countsRequestIdRef.current += 1;
      lastUserIdRef.current = null;
      setFollowerCount(null);
      setFollowingCount(null);
      setFollowModalTab(null);
      return;
    }

    if (lastUserIdRef.current !== user.id) {
      lastUserIdRef.current = user.id;
      setFollowerCount(null);
      setFollowingCount(null);
    }

    let cancelled = false;
    setFollowModalTab(null);

    const loadProfileData = async () => {
      setDataLoading(true);

      const countsPromise = fetchFollowCounts(user.id).catch((err) => {
        if (!cancelled) {
          console.error('Error fetching follow counts:', err);
          setError(err?.message || 'Could not load follower counts.');
          setFollowerCount((prev) => (prev === null ? 0 : prev));
          setFollowingCount((prev) => (prev === null ? 0 : prev));
        }
      });

      try {
        const [{ data: createdData }, { data: votesData }, { data: savedData }] =
          await Promise.all([
            supabase
              .from('polls_with_meta')
              .select('*')
              .eq('user_id', user.id)
              .order('created_at', { ascending: false }),
            supabase
              .from('poll_votes')
              .select('poll_id')
              .eq('user_id', user.id),
            supabase
              .from('saved_polls')
              .select('poll_id')
              .eq('user_id', user.id),
          ]);

        if (cancelled) return;
        setMyPolls(createdData || []);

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

        await countsPromise;

        if (cancelled) return;
        setVotedPolls(votedRes.data || []);
        setSavedPolls(savedRes.data || []);
      } catch (err) {
        if (!cancelled) {
          console.error('Error loading profile data:', err);
          setError(err?.message || 'Could not load profile data.');
        }
      } finally {
        if (!cancelled) {
          setDataLoading(false);
        }
      }
    };

    loadProfileData();

    return () => {
      cancelled = true;
    };
  }, [user?.id, location.key, fetchFollowCounts]);

  useEffect(() => {
    if (!user?.id) return;

    const refreshLiveCounts = () => {
      fetchFollowCounts(user.id).catch((err) => {
        console.error('Error refreshing follow counts:', err);
      });
    };

    const handleGlobalFollowChange = (event) => {
      const detail = event?.detail;
      if (
        !detail ||
        detail.followerId === user.id ||
        detail.followingId === user.id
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
  }, [user?.id, fetchFollowCounts]);

  const handleFollowChange = useCallback(
    async (isNowFollowing) => {
      if (!user?.id) return;
      if (typeof isNowFollowing === 'boolean') {
        setFollowingCount((prev) =>
          typeof prev === 'number'
            ? Math.max(0, prev + (isNowFollowing ? 1 : -1))
            : prev
        );
      }
      setFollowRefreshKey((prev) => prev + 1);
      try {
        await fetchFollowCounts(user.id);
        await refreshProfile();
      } catch (err) {
        console.error('Error refreshing follow counts:', err);
        setError(err?.message || 'Could not refresh follower counts.');
      }
    },
    [user?.id, fetchFollowCounts, refreshProfile]
  );

  const handleSave = async (e) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setError(null);
    setSaved(false);

    const { error: upsertError } = await supabase.from('profiles').upsert({
      id: user.id,
      full_name: fullName.trim() || null,
      username: username.trim() || null,
      city: city.trim() || null,
      bio: bio.trim() || null,
      avatar_url: avatarUrl || null,
      updated_at: new Date().toISOString(),
    });

    if (upsertError) {
      setError(upsertError.message);
    } else {
      await refreshProfile();
      setSaved(true);
      setEditing(false);
      setTimeout(() => setSaved(false), 2000);
    }
    setSaving(false);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  if (loading) {
    return (
      <Layout>
        <div className="min-h-screen bg-zinc-50/70 p-4 sm:p-6 space-y-5 animate-pulse">
          <div className="dn-card overflow-hidden">
            <div className="h-24 bg-zinc-200" />
            <div className="p-6 space-y-3">
              <div className="h-20 w-20 -mt-14 rounded-full bg-zinc-300 border-4 border-white" />
              <div className="h-5 w-44 rounded bg-zinc-200" />
              <div className="h-3.5 w-32 rounded bg-zinc-100" />
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (!user) {
    return (
      <Layout>
        <div className="min-h-[70vh] bg-zinc-50/70 flex items-center justify-center p-4">
          <div className="w-full max-w-md dn-card p-8 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#0f294a]/10 text-[#0f294a] flex items-center justify-center">
              <User className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-bold text-zinc-900">Sign in to view your profile</h1>
            <p className="text-sm text-zinc-500">
              Manage your details and track the polls you’ve created, voted on, and saved.
            </p>
            <div className="flex gap-3 pt-2">
              <Link
                to="/login"
                className="flex-1 min-h-[44px] inline-flex items-center justify-center py-2.5 bg-[#0f294a] hover:bg-[#173b69] text-white rounded-xl text-sm font-semibold dn-focus-ring"
              >
                Sign In
              </Link>
              <Link
                to="/signup"
                className="flex-1 min-h-[44px] inline-flex items-center justify-center py-2.5 border border-zinc-200 hover:bg-zinc-50 text-zinc-800 rounded-xl text-sm font-semibold dn-focus-ring"
              >
                Sign Up
              </Link>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  const displayName = fullName || user.user_metadata?.full_name || 'Decide Nepal Member';
  const currentList =
    activeTab === 'polls' ? myPolls : activeTab === 'votes' ? votedPolls : savedPolls;

  return (
    <Layout>
      <div className="min-h-screen bg-zinc-50/70">
        {/* Sticky Editorial Breadcrumb Header */}
        <div className="sticky top-14 lg:top-0 z-10 dn-frosted border-b border-zinc-200/80 px-4 py-3">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 mb-1"
          >
            <Link
              to="/"
              className="inline-flex items-center gap-1 min-h-[32px] px-1.5 -ml-1.5 rounded-lg hover:text-[#0f294a] hover:bg-zinc-100/80 transition-colors dn-focus-ring"
            >
              <HomeIcon className="h-3.5 w-3.5" />
              <span>Feed</span>
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-zinc-400" />
            <span className="text-zinc-900 font-semibold px-1">Profile</span>
          </nav>

          <div className="flex items-center justify-between gap-2">
            <h1 className="text-lg font-extrabold tracking-tight text-zinc-950 truncate">
              {displayName}
            </h1>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                to="/settings"
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-zinc-200 bg-white text-xs font-semibold text-zinc-700 hover:text-[#0f294a] hover:bg-zinc-50 inline-flex items-center gap-1.5 transition-colors dn-focus-ring"
              >
                <SettingsIcon className="h-4 w-4" />
                <span>Settings</span>
              </Link>
              <Link
                to="/create"
                className="min-h-[44px] px-3.5 py-2 bg-[#b91c3c] hover:bg-[#9f1733] text-white rounded-full text-xs font-semibold shadow-sm inline-flex items-center gap-1.5 transition-all dn-tactile-btn dn-focus-ring"
              >
                <Plus className="h-4 w-4" />
                <span>New Poll</span>
              </Link>
            </div>
          </div>
        </div>

        <div className="px-4 py-5 space-y-5">
          {/* Profile Header Card */}
          <section className="dn-card overflow-hidden">
            <div className="h-24 bg-gradient-to-r from-[#0f294a] via-[#1c3d6e] to-[#b91c3c]" />
            <div className="px-5 sm:px-6 pb-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-10 mb-4">
                <UserAvatar
                  src={avatarUrl}
                  name={displayName}
                  username={username}
                  size="xl"
                  className="border-4 border-white shadow-md"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing((prev) => !prev)}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0f294a] bg-[#0f294a]/[0.06] hover:bg-[#0f294a]/12 border border-[#0f294a]/15 rounded-xl transition-colors dn-tactile-btn dn-focus-ring"
                  >
                    {editing ? <X className="h-4 w-4" /> : <Edit3 className="h-4 w-4" />}
                    <span>{editing ? 'Cancel' : 'Edit Profile'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-zinc-600 hover:text-red-600 border border-zinc-200 rounded-xl hover:bg-red-50 transition-colors dn-focus-ring"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold text-zinc-900">{displayName}</h2>
                  {city && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-100 text-zinc-700">
                      <MapPin className="h-3 w-3 text-[#b91c3c]" />
                      {city}
                    </span>
                  )}
                </div>
                {username && (
                  <p className="text-sm text-zinc-500">@{username}</p>
                )}
                <p className="text-xs text-zinc-500">{user.email}</p>
                {bio && <p className="text-sm text-zinc-700 pt-1 leading-relaxed">{bio}</p>}
              </div>

              {saved && (
                <div
                  role="status"
                  className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-medium"
                >
                  <Check className="h-3.5 w-3.5" />
                  Profile updated
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm"
                >
                  {error}
                </div>
              )}

              {editing && (
                <form onSubmit={handleSave} className="mt-5 pt-5 border-t border-zinc-100 space-y-5">
                  <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 space-y-2">
                    <p className="text-xs font-semibold text-zinc-700">Profile Picture</p>
                    <AvatarUploader
                      avatarUrl={avatarUrl}
                      displayName={displayName}
                      username={username}
                      onAvatarChange={(url) => setAvatarUrl(url)}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                        Display Name
                      </label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Your name"
                        className="w-full min-h-[44px] px-3.5 py-2.5 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-[#0f294a]/25 focus:border-[#0f294a] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                        Username
                      </label>
                      <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Username (optional)"
                        className="w-full min-h-[44px] px-3.5 py-2.5 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-[#0f294a]/25 focus:border-[#0f294a] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                      City
                    </label>
                    <div className="relative">
                      <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Kathmandu, Chitwan, Pokhara..."
                        className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-[#0f294a]/25 focus:border-[#0f294a] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                      Bio
                    </label>
                    <textarea
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      rows="2"
                      placeholder="Tell the community a bit about you..."
                      className="w-full px-3.5 py-2.5 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-[#0f294a]/25 focus:border-[#0f294a] focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="submit"
                      disabled={saving}
                      className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 bg-[#0f294a] hover:bg-[#173b69] text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-70 dn-tactile-btn dn-focus-ring"
                    >
                      <Save className="h-4 w-4" />
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                    <Link
                      to="/settings"
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-zinc-200 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dn-focus-ring"
                    >
                      <SettingsIcon className="h-3.5 w-3.5" />
                      More Settings
                    </Link>
                  </div>
                </form>
              )}
            </div>
          </section>

          {/* Compact Stats */}
          <section className="grid grid-cols-3 gap-3">
            <div className="dn-card p-4 text-center min-h-[84px] flex flex-col justify-center">
              <BarChart3 className="h-4 w-4 mx-auto text-[#0f294a] mb-1" />
              <div className="text-xl font-bold text-zinc-900 tabular-nums">{myPolls.length}</div>
              <div className="text-xs text-zinc-500">My Polls</div>
            </div>
            <button
              type="button"
              onClick={() => setFollowModalTab('followers')}
              className="dn-card dn-card-interactive p-4 text-center min-h-[84px] flex flex-col justify-center hover:bg-zinc-50/80 dn-focus-ring"
            >
              <User className="h-4 w-4 mx-auto text-[#0f294a] mb-1" />
              <div className="text-xl font-bold text-zinc-900 tabular-nums">
                {followerCount === null ? (
                  <span className="inline-block h-6 w-8 rounded bg-zinc-100 animate-pulse align-middle" />
                ) : (
                  followerCount
                )}
              </div>
              <div className="text-xs text-zinc-500">Followers</div>
            </button>
            <button
              type="button"
              onClick={() => setFollowModalTab('following')}
              className="dn-card dn-card-interactive p-4 text-center min-h-[84px] flex flex-col justify-center hover:bg-zinc-50/80 dn-focus-ring"
            >
              <User className="h-4 w-4 mx-auto text-[#0f294a] mb-1" />
              <div className="text-xl font-bold text-zinc-900 tabular-nums">
                {followingCount === null ? (
                  <span className="inline-block h-6 w-8 rounded bg-zinc-100 animate-pulse align-middle" />
                ) : (
                  followingCount
                )}
              </div>
              <div className="text-xs text-zinc-500">Following</div>
            </button>
          </section>

          {/* Pill Tabs */}
          <section className="space-y-4">
            <div
              role="tablist"
              aria-label="Profile poll lists"
              className="flex gap-1 bg-zinc-200/65 p-1 rounded-xl w-full sm:w-fit"
            >
              {[
                { id: 'polls', label: 'My Polls', count: myPolls.length },
                { id: 'votes', label: 'My Votes', count: votedPolls.length },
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
                    className={`flex-1 sm:flex-initial min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-semibold transition-all inline-flex items-center justify-center gap-1.5 dn-focus-ring ${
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

            {dataLoading ? (
              <div aria-label="Loading polls" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="dn-card p-4 space-y-3 animate-pulse"
                  >
                    <div className="flex items-center justify-between">
                      <div className="h-4 w-16 rounded-full bg-zinc-200" />
                      <div className="h-4 w-12 rounded-full bg-zinc-100" />
                    </div>
                    <div className="space-y-1.5">
                      <div className="h-4 w-full rounded bg-zinc-200" />
                      <div className="h-4 w-2/3 rounded bg-zinc-100" />
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-zinc-100">
                      <div className="h-3 w-16 rounded bg-zinc-100" />
                      <div className="h-3 w-12 rounded bg-zinc-100" />
                    </div>
                  </div>
                ))}
              </div>
            ) : currentList.length === 0 ? (
              <div className="dn-card p-10 text-center flex flex-col items-center">
                <div className="w-12 h-12 rounded-full bg-zinc-100 text-zinc-400 flex items-center justify-center mb-3">
                  {activeTab === 'polls' && <BarChart3 className="h-5 w-5" />}
                  {activeTab === 'votes' && <Vote className="h-5 w-5" />}
                  {activeTab === 'saved' && <Bookmark className="h-5 w-5" />}
                </div>
                <p className="text-sm font-semibold text-zinc-900">
                  {activeTab === 'polls' && 'No polls created yet'}
                  {activeTab === 'votes' && 'No votes yet'}
                  {activeTab === 'saved' && 'No saved polls yet'}
                </p>
                <p className="mt-1 text-xs text-zinc-500 max-w-xs">
                  {activeTab === 'polls' &&
                    'Ask the community a question and see how Nepal votes.'}
                  {activeTab === 'votes' &&
                    'Polls you vote on across the feed will show up here.'}
                  {activeTab === 'saved' &&
                    'Bookmark polls to revisit their results anytime.'}
                </p>
                {activeTab === 'polls' ? (
                  <Link
                    to="/create"
                    className="mt-4 min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#0f294a] hover:bg-[#173b69] text-white text-xs font-semibold transition-colors dn-focus-ring"
                  >
                    <Plus className="h-4 w-4" />
                    Create your first poll
                  </Link>
                ) : (
                  <Link
                    to="/"
                    className="mt-4 min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#0f294a] hover:bg-[#173b69] text-white text-xs font-semibold transition-colors dn-focus-ring"
                  >
                    <HomeIcon className="h-4 w-4" />
                    Explore Feed
                  </Link>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentList.map((poll) => {
                  const status = getPollStatus(poll);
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
            )}
          </section>
        </div>

        {/* Followers / Following Modal */}
        <FollowersModal
          isOpen={followModalTab !== null}
          onClose={() => setFollowModalTab(null)}
          userId={user?.id}
          initialTab={followModalTab || 'followers'}
          followerCount={typeof followerCount === 'number' ? followerCount : undefined}
          followingCount={typeof followingCount === 'number' ? followingCount : undefined}
          refreshKey={followRefreshKey}
          onFollowChange={handleFollowChange}
        />
      </div>
    </Layout>
  );
}
