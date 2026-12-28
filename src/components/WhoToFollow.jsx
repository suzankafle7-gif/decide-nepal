import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import UserAvatar from './UserAvatar';
import FollowButton from './FollowButton';

export default function WhoToFollow() {
  const { user } = useAuth();
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const loadSuggestions = async () => {
      setLoading(true);
      let query = supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url, city, follower_count')
        .order('follower_count', { ascending: false })
        .limit(8);

      if (user?.id) {
        query = query.neq('id', user.id);
      }

      const { data, error } = await query;
      if (cancelled) return;

      if (!error && Array.isArray(data)) {
        const cleaned = data
          .filter((p) => p.full_name || p.username)
          .slice(0, 4);
        setPeople(cleaned);
      }
      setLoading(false);
    };

    loadSuggestions();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  return (
    <section className="pb-5 border-b border-zinc-200/80">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
          Who to follow
        </h2>
        <Link
          to="/discover"
          className="text-xs font-semibold text-[#0f294a] hover:underline dn-focus-ring rounded"
        >
          See all
        </Link>
      </div>

      {loading ? (
        <div className="space-y-2.5 animate-pulse" aria-label="Loading people">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-full bg-zinc-200 shrink-0" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3 w-24 rounded bg-zinc-200" />
                <div className="h-2.5 w-16 rounded bg-zinc-100" />
              </div>
            </div>
          ))}
        </div>
      ) : people.length === 0 ? (
        <div className="text-xs text-zinc-500 flex items-center gap-2 py-1">
          <Users className="h-4 w-4 text-zinc-400" />
          <span>Discover voices across Nepal.</span>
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
                    <p className="text-[13px] font-semibold text-zinc-900 group-hover:text-[#0f294a] truncate">
                      {person.full_name || person.username}
                    </p>
                    <p className="text-[11px] text-zinc-500 truncate">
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
