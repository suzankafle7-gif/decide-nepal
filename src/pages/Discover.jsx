import { useEffect, useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Users,
  MapPin,
  ChevronRight,
  Home as HomeIcon,
  AlertCircle,
} from 'lucide-react';
import Layout from '../components/Layout';
import UserAvatar from '../components/UserAvatar';
import FollowButton, { FOLLOW_CHANGED_EVENT } from '../components/FollowButton';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { CITIES } from '../data/constants';

export default function Discover() {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState([]);
  const [followedIds, setFollowedIds] = useState(new Set());
  const [followerCountsById, setFollowerCountsById] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('All');

  const loadPeople = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [profilesRes, followsRes] = await Promise.all([
        supabase
          .from('profiles')
          .select('id, username, full_name, avatar_url, city, bio, follower_count')
          .order('follower_count', { ascending: false })
          .limit(60),
        supabase.from('follows').select('follower_id, following_id'),
      ]);

      if (profilesRes.error) throw profilesRes.error;
      if (followsRes.error) throw followsRes.error;

      const myFollowed = new Set();
      const liveCounts = {};
      (followsRes.data || []).forEach((row) => {
        if (row.following_id) {
          liveCounts[row.following_id] = (liveCounts[row.following_id] || 0) + 1;
        }
        if (user?.id && row.follower_id === user.id && row.following_id) {
          myFollowed.add(row.following_id);
        }
      });

      const seen = new Set();
      const uniqueProfiles = (profilesRes.data || []).filter((p) => {
        if (!p?.id || seen.has(p.id)) return false;
        seen.add(p.id);
        return true;
      });

      setProfiles(uniqueProfiles);
      setFollowedIds(myFollowed);
      setFollowerCountsById(liveCounts);
    } catch (err) {
      setError(err?.message || 'Could not load community members.');
      setProfiles([]);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadPeople();
  }, [loadPeople]);

  useEffect(() => {
    if (!user?.id) return;

    const handleFollowChanged = (event) => {
      const detail = event?.detail;
      if (!detail || detail.followerId !== user.id) return;

      setFollowerCountsById((prev) => ({
        ...prev,
        [detail.followingId]: Math.max(
          0,
          (prev[detail.followingId] ?? 0) + (detail.isFollowing ? 1 : -1)
        ),
      }));

      setFollowedIds((prev) => {
        const next = new Set(prev);
        if (detail.isFollowing) {
          next.add(detail.followingId);
        } else {
          next.delete(detail.followingId);
        }
        return next;
      });
    };

    window.addEventListener(FOLLOW_CHANGED_EVENT, handleFollowChanged);
    return () => {
      window.removeEventListener(FOLLOW_CHANGED_EVENT, handleFollowChanged);
    };
  }, [user?.id]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return profiles.filter((p) => {
      if (user?.id && p.id === user.id) return false; // Exclude self
      if (followedIds.has(p.id)) return false; // Exclude already-followed
      if (!p.full_name && !p.username) return false;
      if (selectedCity !== 'All' && (p.city || '').toLowerCase() !== selectedCity.toLowerCase()) {
        return false;
      }
      if (q) {
        const hay = `${p.full_name || ''} ${p.username || ''} ${p.city || ''} ${p.bio || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [profiles, user?.id, followedIds, query, selectedCity]);

  const quickCities = ['All', ...CITIES.slice(0, 6)];

  return (
    <Layout>
      <div className="min-h-screen bg-zinc-50/70">
        {/* Sticky Editorial Breadcrumb Header */}
        <div className="sticky top-14 lg:top-0 z-10 dn-frosted border-b border-zinc-200/80 px-4 py-3 space-y-3">
          <div>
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
              <span className="text-zinc-900 font-semibold px-1">Discover People</span>
            </nav>
            <h1 className="text-lg font-extrabold tracking-tight text-zinc-950">
              Discover People
            </h1>
            <p className="text-xs text-zinc-500">
              Find new community voices across Nepal to follow.
            </p>
          </div>

          <div className="relative">
            <Search className="h-4 w-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, @username, city, or bio..."
              aria-label="Search people"
              className="w-full min-h-[44px] text-sm bg-white border border-zinc-200/90 rounded-full pl-10 pr-4 py-2 focus:border-[#0f294a] focus:ring-2 focus:ring-[#0f294a]/15 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {quickCities.map((c) => {
              const active = selectedCity === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setSelectedCity(c)}
                  className={`min-h-[44px] px-3.5 py-1.5 rounded-full text-xs font-semibold border shrink-0 transition-colors dn-focus-ring ${
                    active
                      ? 'bg-[#0f294a] text-white border-[#0f294a]'
                      : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-4 space-y-3">
          {loading ? (
            <div className="space-y-3 animate-pulse" aria-label="Loading people">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="dn-card p-4 flex items-center gap-3">
                  <div className="h-12 w-12 rounded-full bg-zinc-200 shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-36 rounded bg-zinc-200" />
                    <div className="h-3 w-48 rounded bg-zinc-100" />
                  </div>
                  <div className="h-10 w-24 rounded-xl bg-zinc-100 shrink-0" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div
              role="alert"
              className="dn-card p-5 flex items-center gap-2.5 text-sm text-red-700 bg-red-50/70 border-red-200"
            >
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{error}</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="dn-card p-10 text-center flex flex-col items-center">
              <div className="h-12 w-12 rounded-full bg-zinc-100 text-zinc-400 flex items-center justify-center mb-3">
                <Users className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-zinc-900">
                {query || selectedCity !== 'All'
                  ? 'No matching people found'
                  : "You're following everyone suggested so far"}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {query || selectedCity !== 'All'
                  ? 'Try clearing your search or switching cities.'
                  : 'Check back as more members join Decide Nepal.'}
              </p>
              {(query || selectedCity !== 'All') && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setSelectedCity('All');
                  }}
                  className="mt-4 min-h-[44px] px-4 py-2 rounded-full bg-[#0f294a]/10 text-[#0f294a] text-xs font-semibold hover:bg-[#0f294a]/15 dn-focus-ring"
                >
                  Reset filters
                </button>
              )}
            </div>
          ) : (
            filtered.map((person) => {
              const slug = person.username
                ? encodeURIComponent(person.username)
                : person.id;
              const liveFollowers =
                followerCountsById[person.id] ?? person.follower_count ?? 0;

              return (
                <div
                  key={person.id}
                  className="dn-card dn-card-interactive p-4 flex items-start justify-between gap-3"
                >
                  <Link
                    to={`/profile/${slug}`}
                    className="flex items-start gap-3 min-w-0 flex-1 group rounded-xl dn-focus-ring"
                  >
                    <UserAvatar
                      src={person.avatar_url}
                      name={person.full_name}
                      username={person.username}
                      size="md"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-sm font-bold text-zinc-900 group-hover:text-[#0f294a] truncate">
                          {person.full_name || person.username}
                        </p>
                        {person.city && (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-zinc-100 text-[11px] font-medium text-zinc-600">
                            <MapPin className="h-3 w-3 text-[#b91c3c]/75" />
                            {person.city}
                          </span>
                        )}
                      </div>
                      {person.username && (
                        <p className="text-xs text-zinc-500 truncate">@{person.username}</p>
                      )}
                      {person.bio && (
                        <p className="text-xs text-zinc-600 line-clamp-2 leading-relaxed">
                          {person.bio}
                        </p>
                      )}
                      <p className="text-[11px] text-zinc-400 tabular-nums">
                        {liveFollowers} {liveFollowers === 1 ? 'follower' : 'followers'}
                      </p>
                    </div>
                  </Link>

                  <div className="shrink-0">
                    <FollowButton
                      userId={person.id}
                      username={person.username}
                      size="sm"
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </Layout>
  );
}
