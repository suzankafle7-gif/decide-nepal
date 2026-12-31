import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Globe2,
  MapPin,
  BarChart3,
  MessageSquare,
  Users,
  ChevronRight,
  Home as HomeIcon,
  Plus,
} from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import Layout from '../components/Layout';
import HairlineEmptyState from '../components/HairlineEmptyState';
import { supabase } from '../lib/supabaseClient';
import {
  getTopicCommunities,
  getCityCommunities,
} from '../lib/communities';

function RouterLink({ href, ...props }) {
  return <Link to={href} {...props} />;
}

export default function Communities() {
  const [tab, setTab] = useState('topics'); // 'topics' | 'cities'
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pollsData, setPollsData] = useState([]);
  const [postsData, setPostsData] = useState([]);

  useEffect(() => {
    let cancelled = false;

    const loadStats = async () => {
      setLoading(true);
      setError('');
      try {
        const [pollsRes, postsRes] = await Promise.all([
          supabase
            .from('polls_with_meta')
            .select('id, category, city, user_id, vote_count, comments_count'),
          supabase.from('posts').select('id, topic, city, user_id'),
        ]);

        if (cancelled) return;
        if (pollsRes.error) throw pollsRes.error;
        if (postsRes.error) throw postsRes.error;

        setPollsData(pollsRes.data || []);
        setPostsData(postsRes.data || []);
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || 'Could not load communities right now.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadStats();
    return () => {
      cancelled = true;
    };
  }, []);

  const enriched = useMemo(() => {
    const base = tab === 'topics' ? getTopicCommunities() : getCityCommunities();
    const q = query.trim().toLowerCase();

    return base
      .map((comm) => {
        const matchingPolls = pollsData.filter((p) =>
          comm.kind === 'topic'
            ? (p.category || '').toLowerCase() === comm.name.toLowerCase()
            : (p.city || '').toLowerCase() === comm.name.toLowerCase()
        );
        const matchingPosts = postsData.filter((p) =>
          comm.kind === 'topic'
            ? (p.topic || '').toLowerCase() === comm.name.toLowerCase()
            : (p.city || '').toLowerCase() === comm.name.toLowerCase()
        );
        const memberSet = new Set([
          ...matchingPolls.map((p) => p.user_id).filter(Boolean),
          ...matchingPosts.map((p) => p.user_id).filter(Boolean),
        ]);
        const totalVotes = matchingPolls.reduce(
          (sum, p) => sum + (p.vote_count || 0),
          0
        );

        return {
          ...comm,
          pollsCount: matchingPolls.length,
          postsCount: matchingPosts.length,
          membersCount: memberSet.size,
          votesCount: totalVotes,
        };
      })
      .filter((comm) => {
        if (!q) return true;
        return `${comm.name} ${comm.description}`.toLowerCase().includes(q);
      })
      .sort(
        (a, b) =>
          b.pollsCount + b.postsCount - (a.pollsCount + a.postsCount) ||
          b.votesCount - a.votesCount
      );
  }, [tab, query, pollsData, postsData]);

  return (
    <Layout>
      <div className="min-h-screen">
        {/* Sticky Header */}
        <div className="sticky top-14 lg:top-0 z-10 dn-frosted border-b border-[#E2E8F0] dark:border-[#1E293B] px-4 py-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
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
                  <span>Home</span>
                </Link>
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                <span className="font-semibold text-[#1E293B] dark:text-[#F8FAFC] px-1">
                  Communities
                </span>
              </nav>
              <h1 className="font-display text-xl font-bold tracking-tight text-[#1E293B] dark:text-[#F8FAFC]">
                Communities
              </h1>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                Topic hubs and local city discussions across Nepal
              </p>
            </div>
            <Button
              as={RouterLink}
              href="/create"
              label="New poll"
              variant="primary"
              icon={<Plus className="h-4 w-4" aria-hidden="true" />}
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div
              role="tablist"
              aria-label="Community type"
              className="inline-flex items-center gap-1 bg-[#F8FAFC] dark:bg-[#111827] p-1 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] w-fit"
            >
              {[
                { id: 'topics', label: 'Topics', icon: Globe2 },
                { id: 'cities', label: 'Cities', icon: MapPin },
              ].map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(item.id)}
                    className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors dn-focus-ring ${
                      active
                        ? 'bg-[#526FF0] text-white'
                        : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#1E293B] dark:hover:text-[#F8FAFC]'
                    }`}
                  >
                    <item.icon className="h-3.5 w-3.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="relative flex-1 sm:max-w-xs">
              <Search className="h-4 w-4 text-[#64748B] dark:text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.75} />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search communities"
                aria-label="Search communities"
                className="w-full min-h-[44px] text-sm sm:text-xs bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl pl-9 pr-3.5 py-2 text-[#1E293B] dark:text-[#F8FAFC] focus:border-[#526FF0] focus:ring-2 focus:ring-[#526FF0]/20 focus:outline-none transition-colors"
              />
            </div>
          </div>
        </div>

        <div className="p-4">
          {error && (
            <div role="alert" className="mb-4">
              <Banner status="error" title={error} />
            </div>
          )}

          {loading ? (
            <div
              aria-label="Loading communities"
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="dn-card p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl dn-skeleton shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-4 w-28 dn-skeleton" />
                      <div className="h-3 w-44 dn-skeleton" />
                    </div>
                  </div>
                  <div className="h-3 w-36 dn-skeleton" />
                </div>
              ))}
            </div>
          ) : enriched.length === 0 ? (
            <HairlineEmptyState
              bordered
              title={`No communities match "${query}"`}
              description="Try another topic or city name"
              action={
                <Button
                  label="Clear search"
                  variant="secondary"
                  onClick={() => setQuery('')}
                />
              }
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {enriched.map((comm) => (
                <Link
                  key={comm.slug}
                  to={`/communities/${comm.slug}`}
                  className="dn-card dn-card-interactive p-4 flex flex-col justify-between gap-3.5 dn-focus-ring"
                >
                  <div className="flex items-start gap-3">
                    <span className="h-10 w-10 rounded-xl shrink-0 inline-flex items-center justify-center bg-[#EEF2FF] dark:bg-[#526FF0]/15 text-[#3F5CE0] dark:text-[#8FA2F6]">
                      {comm.kind === 'city' ? (
                        <MapPin className="h-5 w-5" strokeWidth={1.75} />
                      ) : (
                        <Globe2 className="h-5 w-5" strokeWidth={1.75} />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-[15px] font-semibold text-[#1E293B] dark:text-[#F8FAFC] truncate">
                          {comm.name}
                        </h2>
                        <ChevronRight className="h-4 w-4 text-[#64748B] dark:text-[#94A3B8] shrink-0" />
                      </div>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1 line-clamp-2 leading-relaxed">
                        {comm.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2.5 border-t border-[#E2E8F0] dark:border-[#1E293B] text-xs font-medium text-[#64748B] dark:text-[#94A3B8] dn-tabular">
                    <span className="inline-flex items-center gap-1">
                      <BarChart3 className="h-3.5 w-3.5 text-[#3F5CE0] dark:text-[#8FA2F6]" />
                      {comm.pollsCount} {comm.pollsCount === 1 ? 'poll' : 'polls'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8]" />
                      {comm.postsCount} {comm.postsCount === 1 ? 'post' : 'posts'}
                    </span>
                    <span className="inline-flex items-center gap-1 ml-auto">
                      <Users className="h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8]" />
                      {comm.membersCount} active
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
