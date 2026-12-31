import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Users, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import UserAvatar from './UserAvatar';
import FollowButton, { FOLLOW_CHANGED_EVENT } from './FollowButton';

export default function WhoToFollow() {
  const { user } = useAuth();
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSuggestions = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const profilesPromise = supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url, city, follower_count')
        .order('follower_count', { ascending: false })
        .limit(20);

      const followsPromise = user?.id
        ? supabase
            .from('follows')
            .select('following_id')
            .eq('follower_id', user.id)
        : Promise.resolve({ data: [], error: null });

      const [profilesRes, followsRes] = await Promise.all([
        profilesPromise,
        followsPromise,
      ]);

      if (profilesRes.error) throw profilesRes.error;
      if (followsRes.error) throw followsRes.error;

      const followedSet = new Set(
        (followsRes.data || []).map((row) => row.following_id).filter(Boolean)
      );

      const seen = new Set();
      const cleaned = (profilesRes.data || [])
        .filter((p) => {
          if (!p?.id || seen.has(p.id)) return false;
          seen.add(p.id);
          if (user?.id && p.id === user.id) return false; // Exclude self
          if (followedSet.has(p.id)) return false; // Exclude already-followed
          return Boolean(p.full_name || p.username);
        })
        .slice(0, 4);

      setPeople(cleaned);
    } catch (err) {
      console.error('Error loading WhoToFollow suggestions:', err);
      setError('Could not load suggestions.');
      setPeople([]);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadSuggestions();
  }, [loadSuggestions]);

  useEffect(() => {
    if (!user?.id) return;

    const handleFollowChanged = (event) => {
      const detail = event?.detail;
      if (!detail || detail.followerId !== user.id) return;
      if (detail.isFollowing) {
        // Remove newly followed user from suggestions without duplicating
        setPeople((prev) => prev.filter((p) => p.id !== detail.followingId));
      } else {
        loadSuggestions();
      }
    };

    window.addEventListener(FOLLOW_CHANGED_EVENT, handleFollowChanged);
    return () => {
      window.removeEventListener(FOLLOW_CHANGED_EVENT, handleFollowChanged);
    };
  }, [user?.id, loadSuggestions]);

  return (
    <section className="dn-rail-card">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
          Who to follow
        </h2>
        <Link
          to="/discover"
          className="text-xs font-semibold text-[#3F5CE0] dark:text-[#8FA2F6] hover:underline dn-focus-ring rounded"
        >
          See all
        </Link>
      </div>

      {loading ? (
        <div className="space-y-2.5" aria-label="Loading people">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-full dn-skeleton shrink-0" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3 w-24 dn-skeleton" />
                <div className="h-2.5 w-16 dn-skeleton" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div role="alert" className="dn-alert-error">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      ) : people.length === 0 ? (
        <div className="text-xs text-[#64748B] dark:text-[#94A3B8] flex items-center gap-2 py-1">
          <Users className="h-4 w-4 text-[#64748B] dark:text-[#94A3B8] shrink-0" strokeWidth={1.75} />
          <span>All caught up. Browse Discover for more voices</span>
        </div>
      ) : (
        <ul className="space-y-2">
          {people.map((person) => {
            const slug = person.username
              ? encodeURIComponent(person.username)
              : person.id;
            return (
              <li
                key={person.id}
                className="flex items-center justify-between gap-2 py-1"
              >
                <Link
                  to={`/profile/${slug}`}
                  className="flex items-center gap-2.5 min-w-0 flex-1 group rounded-lg dn-focus-ring"
                >
                  <UserAvatar
                    src={person.avatar_url}
                    name={person.full_name}
                    username={person.username}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-[#1E293B] dark:text-[#F8FAFC] group-hover:text-[#3F5CE0] dark:group-hover:text-[#8FA2F6] truncate">
                      {person.full_name || person.username}
                    </p>
                    <p className="text-[11.5px] text-[#64748B] dark:text-[#94A3B8] truncate">
                      {person.username ? `@${person.username}` : person.city || 'Nepal'}
                    </p>
                  </div>
                </Link>
                {user && user.id !== person.id && (
                  <div className="shrink-0">
                    <FollowButton
                      userId={person.id}
                      username={person.username}
                      size="sm"
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
