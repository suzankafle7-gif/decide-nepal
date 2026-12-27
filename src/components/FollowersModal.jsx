import { useState, useEffect, useCallback, useRef } from 'react';
import { X, Users, UserPlus, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import FollowButton from './FollowButton';

function formatSupabaseError(err, fallbackMessage) {
  if (!err) return fallbackMessage;
  return err.message || err.details || err.hint || fallbackMessage;
}

function getInitials(person) {
  const label = person.full_name || person.username || '?';
  return label
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

async function fetchTabRows(targetUserId, tab) {
  const isFollowersTab = tab === 'followers';
  const fkColumn = isFollowersTab ? 'follower_id' : 'following_id';
  const filterColumn = isFollowersTab ? 'following_id' : 'follower_id';

  let { data, error: queryError } = await supabase
    .from('follows')
    .select(
      `id, created_at, ${fkColumn}, profile:profiles!${fkColumn}(id, username, full_name, avatar_url)`
    )
    .eq(filterColumn, targetUserId)
    .order('created_at', { ascending: false });

  // Fallback if PostgREST schema cache lacks an FK directly to public.profiles
  if (queryError && queryError.code === 'PGRST200') {
    const { data: followRows, error: followsError } = await supabase
      .from('follows')
      .select(`id, created_at, ${fkColumn}`)
      .eq(filterColumn, targetUserId)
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

  return (data || [])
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
  const { user } = useAuth();
  const resolvedInitialTab = initialTab || type || 'followers';
  const [activeTab, setActiveTab] = useState(resolvedInitialTab);
  const [prevSyncKey, setPrevSyncKey] = useState(
    `${isOpen}:${resolvedInitialTab}`
  );
  const [tabData, setTabData] = useState({ followers: null, following: null });
  const [tabLoading, setTabLoading] = useState({
    followers: false,
    following: false,
  });
  const [tabErrors, setTabErrors] = useState({
    followers: null,
    following: null,
  });
  const [localRefreshKey, setLocalRefreshKey] = useState(0);
  const loadedUserRef = useRef(null);
  const navigate = useNavigate();

  const syncKey = `${isOpen}:${resolvedInitialTab}`;
  if (syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    if (isOpen) {
      setActiveTab(resolvedInitialTab);
    }
  }

  // Clear cached lists when switching to a different profile userId
  if (loadedUserRef.current !== userId) {
    loadedUserRef.current = userId;
    if (tabData.followers !== null || tabData.following !== null) {
      setTabData({ followers: null, following: null });
      setTabErrors({ followers: null, following: null });
    }
  }

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const loadBothTabs = useCallback(
    async (targetUserId, signal) => {
      setTabLoading({ followers: true, following: true });
      setTabErrors({ followers: null, following: null });

      const [followersResult, followingResult] = await Promise.allSettled([
        fetchTabRows(targetUserId, 'followers'),
        fetchTabRows(targetUserId, 'following'),
      ]);

      if (signal.cancelled) return;

      setTabData((prev) => ({
        followers:
          followersResult.status === 'fulfilled'
            ? followersResult.value
            : prev.followers ?? [],
        following:
          followingResult.status === 'fulfilled'
            ? followingResult.value
            : prev.following ?? [],
      }));

      setTabErrors({
        followers:
          followersResult.status === 'rejected'
            ? formatSupabaseError(
                followersResult.reason,
                'Failed to load followers.'
              )
            : null,
        following:
          followingResult.status === 'rejected'
            ? formatSupabaseError(
                followingResult.reason,
                'Failed to load following.'
              )
            : null,
      });

      if (followersResult.status === 'rejected') {
        console.error('Error fetching followers:', followersResult.reason);
      }
      if (followingResult.status === 'rejected') {
        console.error('Error fetching following:', followingResult.reason);
      }

      setTabLoading({ followers: false, following: false });
    },
    []
  );

  useEffect(() => {
    if (!isOpen || !userId) return;

    const signal = { cancelled: false };
    loadBothTabs(userId, signal);

    return () => {
      signal.cancelled = true;
    };
  }, [isOpen, userId, refreshKey, localRefreshKey, loadBothTabs]);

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

  const isOwnProfile = Boolean(user?.id && user.id === userId);
  const activeUsers = tabData[activeTab];
  const isInitialLoading = activeUsers === null && tabLoading[activeTab];
  const activeError = tabErrors[activeTab];

  const resolvedFollowerCount =
    typeof followerCount === 'number'
      ? followerCount
      : tabData.followers?.length;
  const resolvedFollowingCount =
    typeof followingCount === 'number'
      ? followingCount
      : tabData.following?.length;

  return (
    <div
      className="dn-backdrop-surface fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/55 backdrop-blur-[3px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={activeTab === 'followers' ? 'Followers' : 'Following'}
        className="dn-modal-surface bg-white rounded-t-2xl sm:rounded-2xl w-full max-w-md h-[75vh] sm:h-auto sm:max-h-[78vh] overflow-hidden flex flex-col border border-zinc-200/80"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative flex items-center justify-center px-4 h-12 border-b border-zinc-100 shrink-0">
          <h2 className="text-sm font-bold tracking-tight text-zinc-900">
            {activeTab === 'followers' ? 'Followers' : 'Following'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 p-1.5 rounded-full text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100 transition-colors dn-focus-ring"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Instant-switch Tabs with sliding active bar */}
        <div
          role="tablist"
          aria-label="Follow lists"
          className="relative grid grid-cols-2 border-b border-zinc-200 shrink-0 bg-white"
        >
          {[
            {
              id: 'followers',
              label: 'Followers',
              count: resolvedFollowerCount,
            },
            {
              id: 'following',
              label: 'Following',
              count: resolvedFollowingCount,
            },
          ].map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab.id)}
                className={`relative py-3 text-sm font-semibold transition-colors flex items-center justify-center gap-1.5 dn-focus-ring ${
                  isSelected
                    ? 'text-[#0f294a]'
                    : 'text-zinc-500 hover:text-zinc-800'
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span
                    className={`text-xs font-semibold tabular-nums ${
                      isSelected ? 'text-[#0f294a]/80' : 'text-zinc-400'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-0 left-0 h-0.5 w-1/2 px-5 transition-transform duration-200 ${
              activeTab === 'following' ? 'translate-x-full' : 'translate-x-0'
            }`}
          >
            <span className="block h-full w-full rounded-full bg-[#0f294a]" />
          </span>
        </div>

        {/* Content */}
        <div
          role="tabpanel"
          className="flex-1 overflow-y-auto px-3 py-3 min-h-[260px]"
        >
          {isInitialLoading ? (
            <div className="space-y-2 py-1" aria-label="Loading list">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3 px-2 py-2 animate-pulse"
                >
                  <div className="w-11 h-11 rounded-full bg-zinc-200 shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 w-32 rounded bg-zinc-200" />
                    <div className="h-2.5 w-20 rounded bg-zinc-100" />
                  </div>
                  <div className="h-8 w-[88px] rounded-lg bg-zinc-100 shrink-0" />
                </div>
              ))}
            </div>
          ) : activeError ? (
            <div
              role="alert"
              className="my-6 mx-2 rounded-2xl border border-red-200 bg-red-50/70 p-5 text-center space-y-2.5"
            >
              <AlertCircle className="h-6 w-6 text-red-600 mx-auto" />
              <p className="text-sm font-medium text-red-800">{activeError}</p>
              <button
                type="button"
                onClick={() => setLocalRefreshKey((prev) => prev + 1)}
                className="px-3.5 py-1.5 text-xs font-semibold bg-white border border-red-200 text-red-700 rounded-lg hover:bg-red-100 transition-colors"
              >
                Try again
              </button>
            </div>
          ) : !activeUsers || activeUsers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
              <div className="w-16 h-16 rounded-full border-2 border-zinc-200 bg-zinc-50 flex items-center justify-center mb-3.5">
                {activeTab === 'followers' ? (
                  <Users className="h-7 w-7 text-zinc-400" />
                ) : (
                  <UserPlus className="h-7 w-7 text-zinc-400" />
                )}
              </div>
              <p className="text-base font-bold text-zinc-900">
                {activeTab === 'followers'
                  ? 'No followers yet'
                  : 'Not following anyone yet'}
              </p>
              <p className="mt-1 text-xs text-zinc-500 max-w-[240px]">
                {activeTab === 'followers'
                  ? isOwnProfile
                    ? "When people follow you, they'll show up here."
                    : "When someone follows this account, they'll show up here."
                  : isOwnProfile
                  ? 'People you follow will appear here.'
                  : 'Accounts they follow will appear here.'}
              </p>
            </div>
          ) : (
            <ul className="space-y-1">
              {activeUsers.map((person) => (
                <li
                  key={person.id}
                  className="flex items-center gap-3 px-2.5 py-2 rounded-xl border border-transparent hover:border-zinc-200/80 hover:bg-zinc-50/90 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => handleUserClick(person)}
                    className="flex items-center gap-3 flex-1 min-w-0 text-left group rounded-lg dn-focus-ring"
                  >
                    <div className="relative shrink-0">
                      {person.avatar_url ? (
                        <img
                          src={person.avatar_url}
                          alt={person.full_name || person.username || 'User'}
                          className="w-11 h-11 rounded-full object-cover ring-1 ring-zinc-200"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-[#0f294a]/10 text-[#0f294a] ring-1 ring-[#0f294a]/15 flex items-center justify-center text-xs font-bold">
                          {getInitials(person)}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-zinc-900 group-hover:text-[#0f294a] truncate transition-colors">
                        {person.full_name || person.username || 'User'}
                      </p>
                      {person.username && (
                        <p className="text-xs text-zinc-500 truncate">
                          @{person.username}
                        </p>
                      )}
                    </div>
                  </button>
                  <div className="shrink-0">
                    <FollowButton
                      userId={person.id}
                      username={person.username}
                      size="sm"
                      refreshKey={refreshKey}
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
