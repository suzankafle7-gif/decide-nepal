import { useEffect, useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  MapPin,
  ChevronRight,
  Home as HomeIcon,
} from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import Layout from '../components/Layout';
import UserAvatar from '../components/UserAvatar';
import FollowButton, { FOLLOW_CHANGED_EVENT } from '../components/FollowButton';
import HairlineEmptyState from '../components/HairlineEmptyState';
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
      <div className="min-h-screen bg-white dark:bg-[#0B1120]">
        {/* Sticky Editorial Breadcrumb Header */}
        <div className="sticky top-14 lg:top-0 z-10 dn-frosted border-b border-[#E2E8F0] dark:border-[#1E293B] px-4 py-3 space-y-3">
          <div>
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1"
            >
              <Link
                to="/"
                className="inline-flex items-center gap-1 min-h-[32px] px-1.5 -ml-1.5 rounded-lg hover:text-[#3F5CE0] dark:hover:text-[#8FA2F6] transition-colors dn-focus-ring"
              >
                <HomeIcon className="h-3.5 w-3.5" />
                <span>Feed</span>
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8]" />
              <span className="text-[#1E293B] dark:text-[#F8FAFC] font-semibold px-1">Discover people</span>
            </nav>
            <h1 className="font-display text-lg font-bold tracking-tight text-[#1E293B] dark:text-[#F8FAFC]">
              Discover people
            </h1>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Community voices across Nepal to follow
            </p>
          </div>

          <div className="relative">
            <Search className="h-4 w-4 text-[#64748B] dark:text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.75} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, @username, or city"
              aria-label="Search people"
              className="w-full min-h-[44px] text-sm bg-[#F8FAFC] dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl pl-10 pr-4 py-2 text-[#1E293B] dark:text-[#F8FAFC] focus:bg-white dark:focus:bg-[#0B1120] focus:border-[#526FF0] focus:ring-2 focus:ring-[#526FF0]/20 focus:outline-none transition-colors"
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
                  className={`min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-medium border shrink-0 transition-colors dn-focus-ring ${
                    active
                      ? 'bg-[#526FF0] text-white border-[#526FF0]'
                      : 'bg-white dark:bg-[#111827] text-[#1E293B] dark:text-[#E2E8F0] border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#526FF0]/45 hover:text-[#3F5CE0] dark:hover:text-[#8FA2F6]'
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
            <div className="space-y-3" aria-label="Loading people">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="dn-card p-4 flex items-center gap-3">
                  <div className="h-12 w-12 rounded-full dn-skeleton shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-36 dn-skeleton" />
                    <div className="h-3 w-48 dn-skeleton" />
                  </div>
                  <div className="h-11 w-24 rounded-xl dn-skeleton shrink-0" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div role="alert">
              <Banner status="error" title={error} />
            </div>
          ) : filtered.length === 0 ? (
            <HairlineEmptyState
              bordered
              title={
                query || selectedCity !== 'All'
                  ? 'No matching people found'
                  : 'You follow everyone suggested so far'
              }
              description={
                query || selectedCity !== 'All'
                  ? 'Clear your search or switch cities to see more members'
                  : 'Check back as more members join Decide Nepal'
              }
              action={
                (query || selectedCity !== 'All') && (
                  <Button
                    label="Reset filters"
                    variant="secondary"
                    onClick={() => {
                      setQuery('');
                      setSelectedCity('All');
                    }}
                  />
                )
              }
            />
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
                        <p className="text-sm font-bold text-zinc-900 group-hover:text-[#526FF0] truncate">
                          {person.full_name || person.username}
                        </p>
                        {person.city && (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-zinc-100 text-[11px] font-medium text-zinc-600">
                            <MapPin className="h-3 w-3 text-[#526FF0]/75" />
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
