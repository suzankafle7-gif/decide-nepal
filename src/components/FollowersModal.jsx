import { useState, useEffect } from 'react';
import { X, User, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import FollowButton from './FollowButton';

function formatSupabaseError(err, fallbackMessage) {
  if (!err) return fallbackMessage;
  return err.message || err.details || err.hint || fallbackMessage;
}

export default function FollowersModal({
  isOpen,
  onClose,
  userId,
  initialTab,
  type,
  followerCount,
  followingCount,
  refreshKey = 0,
  onFollowChange,
}) {
  const resolvedInitialTab = initialTab || type || 'followers';
  const [activeTab, setActiveTab] = useState(resolvedInitialTab);
  const [prevSyncKey, setPrevSyncKey] = useState(`${isOpen}:${resolvedInitialTab}`);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [localRefreshKey, setLocalRefreshKey] = useState(0);
  const navigate = useNavigate();

  const syncKey = `${isOpen}:${resolvedInitialTab}`;
  if (syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    if (isOpen) {
      setActiveTab(resolvedInitialTab);
    }
  }

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !userId) return;

    let cancelled = false;

    const fetchUsers = async () => {
      setLoading(true);
      setError(null);

      try {
        const isFollowersTab = activeTab === 'followers';
        const fkColumn = isFollowersTab ? 'follower_id' : 'following_id';
        const filterColumn = isFollowersTab ? 'following_id' : 'follower_id';

        let { data, error: queryError } = await supabase
          .from('follows')
          .select(
            `id, created_at, ${fkColumn}, profile:profiles!${fkColumn}(id, username, full_name, avatar_url)`
          )
          .eq(filterColumn, userId)
          .order('created_at', { ascending: false });

        // Fallback if PostgREST schema cache lacks an FK directly to public.profiles
        if (queryError && queryError.code === 'PGRST200') {
          const { data: followRows, error: followsError } = await supabase
            .from('follows')
            .select(`id, created_at, ${fkColumn}`)
            .eq(filterColumn, userId)
            .order('created_at', { ascending: false });

          if (followsError) throw followsError;

          const relatedIds = [
            ...new Set((followRows || []).map((row) => row[fkColumn]).filter(Boolean)),
          ];

          let profilesById = new Map();
          if (relatedIds.length > 0) {
            const { data: profilesData, error: profilesError } = await supabase
              .from('profiles')
              .select('id, username, full_name, avatar_url')
              .in('id', relatedIds);

            if (profilesError) throw profilesError;

            profilesById = new Map((profilesData || []).map((p) => [p.id, p]));
          }

          data = (followRows || []).map((row) => ({
            ...row,
            profile: profilesById.get(row[fkColumn]) || null,
          }));
          queryError = null;
        }

        if (queryError) throw queryError;
        if (cancelled) return;

        const usersData = (data || [])
          .map((item) => {
            const rawProfile = Array.isArray(item.profile)
              ? item.profile[0]
              : item.profile;
            const resolvedId = rawProfile?.id || item[fkColumn];
            if (!resolvedId) return null;

            return {
              id: resolvedId,
              username: rawProfile?.username || null,
              full_name: rawProfile?.full_name || null,
              avatar_url: rawProfile?.avatar_url || null,
            };
          })
          .filter(Boolean);

        setUsers(usersData);
      } catch (err) {
        if (cancelled) return;
        console.error(`Error fetching ${activeTab}:`, err);
        setUsers([]);
        setError(
          formatSupabaseError(
            err,
            `Failed to load ${activeTab === 'followers' ? 'followers' : 'following'}.`
          )
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchUsers();

    return () => {
      cancelled = true;
    };
  }, [isOpen, userId, activeTab, refreshKey, localRefreshKey]);

  const handleUserClick = (person) => {
    const slug = person.username?.trim() || person.id;
    if (!slug) return;
    onClose();
    navigate(`/profile/${encodeURIComponent(slug)}`);
  };

  const handleRowFollowChange = async (isNowFollowing, targetUserId) => {
    setLocalRefreshKey((prev) => prev + 1);
    if (onFollowChange) {
      await onFollowChange(isNowFollowing, targetUserId);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={activeTab === 'followers' ? 'Followers' : 'Following'}
        className="bg-white rounded-2xl w-full max-w-md max-h-[80vh] overflow-hidden flex flex-col shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 pt-4 pb-2">
          <h2 className="text-lg font-bold text-zinc-900">
            {activeTab === 'followers' ? 'Followers' : 'Following'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-zinc-100 transition-colors"
            aria-label="Close"
          >
            <X className="h-5 w-5 text-zinc-500" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 border-b border-zinc-200 px-4">
          {[
            {
              id: 'followers',
              label:
                typeof followerCount === 'number'
                  ? `Followers (${followerCount})`
                  : 'Followers',
            },
            {
              id: 'following',
              label:
                typeof followingCount === 'number'
                  ? `Following (${followingCount})`
                  : 'Following',
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-2.5 text-sm font-semibold border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-[#0f294a] text-[#0f294a]'
                  : 'border-transparent text-zinc-500 hover:text-zinc-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <p className="text-sm text-zinc-500">Loading...</p>
            </div>
          ) : error ? (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-center space-y-2"
            >
              <AlertCircle className="h-6 w-6 text-red-600 mx-auto" />
              <p className="text-sm text-red-700">{error}</p>
              <button
                type="button"
                onClick={() => setLocalRefreshKey((prev) => prev + 1)}
                className="px-3 py-1.5 text-xs font-medium bg-white border border-red-200 text-red-700 rounded-lg hover:bg-red-100 transition-colors"
              >
                Try again
              </button>
            </div>
          ) : users.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <User className="h-12 w-12 text-zinc-300 mb-2" />
              <p className="text-sm text-zinc-500">
                {activeTab === 'followers'
                  ? 'No followers yet.'
                  : 'Not following anyone yet.'}
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {users.map((person) => (
                <li
                  key={person.id}
                  className="flex items-center gap-2 p-2 rounded-xl hover:bg-zinc-50 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => handleUserClick(person)}
                    className="flex items-center gap-3 flex-1 min-w-0 text-left"
                  >
                    <div className="relative flex-shrink-0">
                      {person.avatar_url ? (
                        <img
                          src={person.avatar_url}
                          alt={person.full_name || person.username || 'User'}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-zinc-200 flex items-center justify-center">
                          <User className="h-5 w-5 text-zinc-500" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-zinc-900 truncate">
                        {person.full_name || person.username || 'User'}
                      </p>
                      {person.username && (
                        <p className="text-xs text-zinc-500 truncate">
                          @{person.username}
                        </p>
                      )}
                    </div>
                  </button>
                  <div className="flex-shrink-0">
                    <FollowButton
                      userId={person.id}
                      username={person.username}
                      size="sm"
                      refreshKey={refreshKey + localRefreshKey}
                      onFollowChange={handleRowFollowChange}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
