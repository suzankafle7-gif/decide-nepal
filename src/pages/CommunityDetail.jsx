import { useEffect, useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ChevronRight,
  Home as HomeIcon,
  Globe2,
  MapPin,
  BarChart3,
  MessageSquare,
  Users,
  Plus,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import Layout from '../components/Layout';
import PollCard from '../components/PollCard';
import PostCard from '../components/PostCard';
import UserAvatar from '../components/UserAvatar';
import FollowButton from '../components/FollowButton';
import HairlineEmptyState from '../components/HairlineEmptyState';

function RouterLink({ href, ...props }) {
  return <Link to={href} {...props} />;
}
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { findCommunityBySlug } from '../lib/communities';

const ADMIN_EMAILS = (import.meta.env.VITE_ADMIN_EMAILS || '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export default function CommunityDetail() {
  const { slug } = useParams();
  const { user } = useAuth();
  const community = useMemo(() => findCommunityBySlug(slug), [slug]);

  const [activeTab, setActiveTab] = useState('polls'); // 'polls' | 'discussions' | 'members'
  const [polls, setPolls] = useState([]);
  const [posts, setPosts] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const isAdmin = Boolean(
    user?.email && ADMIN_EMAILS.includes(user.email.trim().toLowerCase())
  );

  useEffect(() => {
    if (!community) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    const loadCommunity = async () => {
      setLoading(true);
      setError('');

      try {
        const pollsQuery = supabase
          .from('polls_with_meta')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(40);

        const postsQuery = supabase
          .from('posts')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(40);

        const [pollsRes, postsRes] = await Promise.all([
          community.kind === 'topic'
            ? pollsQuery.eq('category', community.name)
            : pollsQuery.eq('city', community.name),
          community.kind === 'topic'
            ? postsQuery.eq('topic', community.name)
            : postsQuery.eq('city', community.name),
        ]);

        if (cancelled) return;
        if (pollsRes.error) throw pollsRes.error;
        if (postsRes.error) throw postsRes.error;

        const loadedPolls = pollsRes.data || [];
        const loadedPosts = postsRes.data || [];
        setPolls(loadedPolls);
        setPosts(loadedPosts);

        const contributorIds = [
          ...new Set([
            ...loadedPolls.map((p) => p.user_id).filter(Boolean),
            ...loadedPosts.map((p) => p.user_id).filter(Boolean),
          ]),
        ];

        if (contributorIds.length > 0) {
          const { data: profileRows } = await supabase
            .from('profiles')
            .select('id, username, full_name, avatar_url, city, bio, follower_count')
            .in('id', contributorIds);
          if (!cancelled && Array.isArray(profileRows)) {
            setMembers(profileRows);
          }
        } else if (community.kind === 'city') {
          const { data: cityProfiles } = await supabase
            .from('profiles')
            .select('id, username, full_name, avatar_url, city, bio, follower_count')
            .ilike('city', community.name)
            .limit(20);
          if (!cancelled && Array.isArray(cityProfiles)) {
            setMembers(cityProfiles);
          }
        } else {
          setMembers([]);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || 'Could not load community activity.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadCommunity();
    return () => {
      cancelled = true;
    };
  }, [community]);

  if (!community) {
    return (
      <Layout>
        <div className="p-6">
          <div className="dn-empty-state">
            <Globe2 className="h-8 w-8 text-slate-400 mb-3" />
            <h1 className="text-lg font-bold text-[#1E293B] dark:text-white">
              Community not found
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Explore all active topic and city communities on Decide Nepal.
            </p>
            <Link to="/communities" className="mt-4 dn-btn-primary !rounded-full text-xs">
              Browse Communities
            </Link>
          </div>
        </div>
      </Layout>
    );
  }

  const createHref =
    community.kind === 'topic'
      ? `/create?category=${encodeURIComponent(community.name)}`
      : `/create?city=${encodeURIComponent(community.name)}`;

  const totalVotes = polls.reduce((sum, p) => sum + (p.vote_count || 0), 0);

  return (
    <Layout>
      <div className="min-h-screen">
        {/* Sticky Breadcrumb */}
        <div className="sticky top-14 lg:top-0 z-10 dn-frosted border-b border-slate-200/80 dark:border-slate-800 px-4 py-3">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs font-medium text-slate-500 mb-1"
          >
            <Link
              to="/"
              className="inline-flex items-center gap-1 min-h-[32px] px-1.5 -ml-1.5 rounded-lg hover:text-[#526FF0] dn-focus-ring"
            >
              <HomeIcon className="h-3.5 w-3.5" />
              <span>Home</span>
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            <Link
              to="/communities"
              className="inline-flex items-center min-h-[32px] px-1.5 rounded-lg hover:text-[#526FF0] dn-focus-ring"
            >
              Communities
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            <span className="font-semibold text-[#1E293B] dark:text-white truncate px-1">
              {community.name}
            </span>
          </nav>

          <div className="flex items-center justify-between gap-2">
            <h1 className="font-display text-lg font-bold tracking-tight text-[#1E293B] dark:text-[#F8FAFC] truncate">
              {community.name}
            </h1>
            <Button
              as={RouterLink}
              href={createHref}
              label="Ask community"
              variant="primary"
              icon={<Plus className="h-4 w-4" aria-hidden="true" />}
            />
          </div>
        </div>

        <div className="p-4 space-y-4">
          {/* Community Hero Banner */}
          <section className="dn-card overflow-hidden">
            <div className="dn-midnight-surface px-5 py-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 text-xs font-semibold text-white">
                  {community.kind === 'city' ? (
                    <MapPin className="h-3.5 w-3.5 text-[#526FF0]" />
                  ) : (
                    <Globe2 className="h-3.5 w-3.5 text-[#8EA2FF]" />
                  )}
                  <span>{community.kind === 'city' ? 'City Hub' : 'Topic Community'}</span>
                </span>
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="min-h-[36px] px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold text-white inline-flex items-center gap-1.5 dn-focus-ring"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Moderation Queue</span>
                  </Link>
                )}
              </div>

              <div>
                <h2 className="text-xl font-extrabold text-white">{community.name}</h2>
                <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed max-w-2xl">
                  {community.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-semibold text-slate-200 dn-tabular">
                <span className="inline-flex items-center gap-1.5">
                  <BarChart3 className="h-4 w-4 text-[#8EA2FF]" />
                  {polls.length} {polls.length === 1 ? 'poll' : 'polls'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MessageSquare className="h-4 w-4 text-[#526FF0]" />
                  {posts.length} {posts.length === 1 ? 'discussion' : 'discussions'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-slate-300" />
                  {members.length} active {members.length === 1 ? 'member' : 'members'}
                </span>
                <span className="text-slate-300">· {totalVotes} votes cast</span>
              </div>
            </div>

            <div className="px-5 py-3 bg-white dark:bg-[#111827] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>
                  Community moderation enabled — report spam or abusive polls anytime from any card.
                </span>
              </span>
              <Link
                to="/about"
                className="font-semibold text-[#526FF0] hover:underline dn-focus-ring rounded"
              >
                Guidelines
              </Link>
            </div>
          </section>

          {/* Community Tabs */}
          <div
            role="tablist"
            aria-label="Community sections"
            className="flex gap-1 bg-[#F8FAFC] dark:bg-[#111827] p-1 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] overflow-x-auto max-w-full sm:w-fit"
          >
            {[
              { id: 'polls', label: 'Polls', count: polls.length },
              { id: 'discussions', label: 'Discussions', count: posts.length },
              { id: 'members', label: 'Members', count: members.length },
            ].map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(t.id)}
                  className={`min-h-[44px] shrink-0 px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors dn-focus-ring ${
                    active
                      ? 'bg-[#526FF0] text-white'
                      : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#1E293B] dark:hover:text-[#F8FAFC]'
                  }`}
                >
                  <span>{t.label}</span>
                  <span
                    className={`dn-tabular text-[11px] ${
                      active ? 'text-white/85' : 'text-[#64748B] dark:text-[#94A3B8]'
                    }`}
                  >
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>

          {error && (
            <div role="alert">
              <Banner status="error" title={error} />
            </div>
          )}

          {loading ? (
            <div className="space-y-3" aria-label="Loading community content">
              {[0, 1].map((i) => (
                <div key={i} className="dn-card p-5 space-y-3">
                  <div className="h-5 w-3/4 dn-skeleton" />
                  <div className="h-11 w-full dn-skeleton" />
                  <div className="h-11 w-full dn-skeleton" />
                </div>
              ))}
            </div>
          ) : activeTab === 'polls' ? (
            polls.length === 0 ? (
              <HairlineEmptyState
                bordered
                title={`No polls in ${community.name} yet`}
                description="Start the first community poll and see where people stand"
                action={
                  <Button
                    as={RouterLink}
                    href={createHref}
                    label="Create a poll"
                    variant="primary"
                    icon={<Plus className="h-4 w-4" aria-hidden="true" />}
                  />
                }
              />
            ) : (
              <div className="-mx-4 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                {polls.map((poll) => (
                  <PollCard
                    key={poll.id}
                    poll={poll}
                    onDelete={(deletedId) =>
                      setPolls((prev) => prev.filter((p) => p.id !== deletedId))
                    }
                  />
                ))}
              </div>
            )
          ) : activeTab === 'discussions' ? (
            posts.length === 0 ? (
              <HairlineEmptyState
                bordered
                title={`No discussions in ${community.name} yet`}
                description="Share an update or question from the feed composer to start a thread"
                action={
                  <Button
                    as={RouterLink}
                    href="/"
                    label="Open feed composer"
                    variant="primary"
                  />
                }
              />
            ) : (
              <div className="-mx-4 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                {posts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    onDelete={(deletedId) =>
                      setPosts((prev) => prev.filter((p) => p.id !== deletedId))
                    }
                  />
                ))}
              </div>
            )
          ) : members.length === 0 ? (
            <HairlineEmptyState
              bordered
              title="No active members listed yet"
              description={`Publish a poll or discussion in ${community.name} to appear here`}
            />
          ) : (
            <div className="space-y-2.5">
              {members.map((member) => {
                const profileSlug = member.username
                  ? encodeURIComponent(member.username)
                  : member.id;
                return (
                  <div
                    key={member.id}
                    className="dn-card dn-card-interactive p-4 flex items-center justify-between gap-3"
                  >
                    <Link
                      to={`/profile/${profileSlug}`}
                      className="flex items-center gap-3 min-w-0 flex-1 group rounded-lg dn-focus-ring"
                    >
                      <UserAvatar
                        src={member.avatar_url}
                        name={member.full_name}
                        username={member.username}
                        size="md"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#1E293B] dark:text-white group-hover:text-[#526FF0] truncate">
                          {member.full_name || member.username || 'Member'}
                        </p>
                        {member.username && (
                          <p className="text-xs text-slate-500 truncate">
                            @{member.username}
                          </p>
                        )}
                      </div>
                    </Link>
                    {user && user.id !== member.id && (
                      <FollowButton
                        userId={member.id}
                        username={member.username}
                        size="sm"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
