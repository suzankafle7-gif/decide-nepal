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
  AlertCircle,
  Plus,
} from 'lucide-react';
import Layout from '../components/Layout';
import { supabase } from '../lib/supabaseClient';
import {
  getTopicCommunities,
  getCityCommunities,
} from '../lib/communities';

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
        <div className="sticky top-14 lg:top-0 z-10 dn-frosted border-b border-slate-200/80 dark:border-slate-800 px-4 py-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <nav
                aria-label="Breadcrumb"
                className="flex items-center gap-1.5 text-xs font-medium text-slate-500 mb-1"
              >
                <Link
                  to="/"
                  className="inline-flex items-center gap-1 min-h-[32px] px-1.5 -ml-1.5 rounded-lg hover:text-[#526FF0] transition-colors dn-focus-ring"
                >
                  <HomeIcon className="h-3.5 w-3.5" />
                  <span>Home</span>
                </Link>
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                <span className="font-semibold text-[#1E293B] dark:text-white px-1">
                  Communities
                </span>
              </nav>
              <h1 className="text-xl font-extrabold tracking-tight text-[#1E293B] dark:text-white">
                Communities
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Explore topic hubs and local city discussions across Nepal and beyond.
              </p>
            </div>
            <Link to="/create" className="dn-btn-coral !px-3.5 text-xs shrink-0">
              <Plus className="h-4 w-4" />
              <span>New Poll</span>
            </Link>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div
              role="tablist"
              aria-label="Community type"
              className="inline-flex items-center gap-1 bg-[#F8FAFC] dark:bg-[#111827] p-1 rounded-full border border-slate-200/80 dark:border-slate-700/70 w-fit"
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
                    className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all dn-focus-ring ${
                      active
                        ? 'bg-[#526FF0] dark:bg-[#526FF0] text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-[#1E293B] dark:hover:text-white'
                    }`}
                  >
                    <item.icon className="h-3.5 w-3.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="relative flex-1 sm:max-w-xs">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search communities..."
                aria-label="Search communities"
                className="w-full min-h-[44px] text-sm sm:text-xs bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-700 rounded-full pl-9 pr-3.5 py-2 focus:border-[#526FF0] focus:ring-2 focus:ring-[#526FF0]/20 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="p-4">
          {error && (
            <div role="alert" className="mb-4 dn-alert-error">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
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
            <div className="dn-empty-state">
              <Globe2 className="h-7 w-7 text-slate-400 mb-2.5" />
              <p className="text-sm font-semibold text-[#1E293B] dark:text-white">
                No communities match &ldquo;{query}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="mt-4 dn-btn-secondary !rounded-full text-xs"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {enriched.map((comm) => (
                <Link
                  key={comm.slug}
                  to={`/communities/${comm.slug}`}
                  className="dn-card dn-card-interactive p-4 flex flex-col justify-between gap-3.5 dn-focus-ring"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`h-10 w-10 rounded-xl shrink-0 inline-flex items-center justify-center ${
                        comm.kind === 'city'
                          ? 'bg-[#526FF0]/12 text-[#526FF0]'
                          : 'bg-[#526FF0]/12 text-[#526FF0]'
                      }`}
                    >
                      {comm.kind === 'city' ? (
                        <MapPin className="h-5 w-5" />
                      ) : (
                        <Globe2 className="h-5 w-5" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-[15px] font-bold text-[#1E293B] dark:text-white truncate">
                          {comm.name}
                        </h2>
                        <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                      </div>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                        {comm.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dn-tabular">
                    <span className="inline-flex items-center gap-1">
                      <BarChart3 className="h-3.5 w-3.5 text-[#526FF0]" />
                      {comm.pollsCount} {comm.pollsCount === 1 ? 'poll' : 'polls'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="h-3.5 w-3.5 text-[#526FF0]" />
                      {comm.postsCount} {comm.postsCount === 1 ? 'post' : 'posts'}
                    </span>
                    <span className="inline-flex items-center gap-1 ml-auto">
                      <Users className="h-3.5 w-3.5 text-slate-400" />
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
