import { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search, SlidersHorizontal } from 'lucide-react';
import Layout from '../components/Layout';
import PollCard from '../components/PollCard';
import { supabase } from '../lib/supabaseClient';
import { CATEGORIES, CITIES } from '../data/constants';

export default function Home({ mode = 'feed' }) {
  const isExplore = mode === 'explore';
  const [searchParams, setSearchParams] = useSearchParams();
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [sortBy, setSortBy] = useState(isExplore ? 'top' : 'trending'); // trending | latest | top
  const [selectedCategory, setSelectedCategory] = useState(
    () => searchParams.get('category') || 'All'
  );
  const [selectedCity, setSelectedCity] = useState(
    () => searchParams.get('city') || 'All'
  );
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setSortBy(isExplore ? 'top' : 'trending');
  }, [isExplore]);

  useEffect(() => {
    const paramCat = searchParams.get('category');
    const paramCity = searchParams.get('city');
    if (paramCat) setSelectedCategory(paramCat);
    if (paramCity) setSelectedCity(paramCity);
  }, [searchParams]);

  useEffect(() => {
    let cancelled = false;

    const loadPolls = async () => {
      setLoading(true);
      setErrorMsg('');

      try {
        let data = [];
        let error = null;

        if (sortBy === 'trending') {
          const res = await supabase.rpc('get_trending_polls', {
            limit_count: 50,
          });
          data = res.data || [];
          error = res.error;
        } else {
          let query = supabase.from('polls_with_meta').select('*').limit(50);
          if (sortBy === 'top') {
            query = query
              .order('vote_count', { ascending: false })
              .order('created_at', { ascending: false });
          } else {
            query = query.order('created_at', { ascending: false });
          }
          const res = await query;
          data = res.data || [];
          error = res.error;
        }

        if (error) throw error;
        if (!cancelled) setPolls(data);
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err.message || 'Could not load polls right now.');
          setPolls([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadPolls();
    return () => {
      cancelled = true;
    };
  }, [sortBy]);

  const handleCategoryChange = (value) => {
    setSelectedCategory(value);
    const next = new URLSearchParams(searchParams);
    if (value === 'All') next.delete('category');
    else next.set('category', value);
    setSearchParams(next, { replace: true });
  };

  const handleCityChange = (value) => {
    setSelectedCity(value);
    const next = new URLSearchParams(searchParams);
    if (value === 'All') next.delete('city');
    else next.set('city', value);
    setSearchParams(next, { replace: true });
  };

  const handleDeletePoll = (deletedId) => {
    setPolls((prev) => prev.filter((p) => p.id !== deletedId));
  };

  const filteredPolls = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return polls.filter((poll) => {
      if (selectedCategory !== 'All' && poll.category !== selectedCategory) {
        return false;
      }
      if (selectedCity !== 'All' && poll.city !== selectedCity) {
        return false;
      }
      if (q) {
        const hay = `${poll.question || ''} ${poll.category || ''} ${poll.city || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [polls, selectedCategory, selectedCity, searchQuery]);

  return (
    <Layout>
      <div className="min-h-screen bg-white">
        {/* Frosted editorial sticky header */}
        <div className="sticky top-14 lg:top-0 z-10 dn-frosted border-b border-zinc-200/80 px-4 py-3.5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="text-[20px] font-extrabold tracking-tight text-zinc-950 leading-tight">
                {isExplore ? 'Explore Polls' : 'Decide Nepal'}
              </h1>
              <p className="text-xs text-zinc-500 mt-0.5">
                {isExplore
                  ? 'Discover top topics and local voices across Nepal'
                  : 'Community polls across Nepal'}
              </p>
            </div>
            <Link
              to="/create"
              className="min-h-[44px] inline-flex items-center gap-1.5 bg-[#0f294a] hover:bg-[#173b69] active:scale-[0.98] text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-sm transition-all dn-tactile-btn dn-focus-ring"
            >
              <Plus className="h-4 w-4" />
              New poll
            </Link>
          </div>

          {/* Sort tabs */}
          <div className="mt-3 flex items-center gap-1 bg-zinc-100/90 p-1 rounded-full w-fit">
            {[
              { id: 'trending', label: 'Trending' },
              { id: 'latest', label: 'Latest' },
              { id: 'top', label: 'Most voted' },
            ].map((tab) => {
              const active = sortBy === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSortBy(tab.id)}
                  className={`min-h-[40px] sm:min-h-[38px] px-4 py-2 rounded-full text-xs font-semibold transition-all dn-focus-ring ${
                    active
                      ? 'bg-[#0f294a] text-white shadow-sm'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Search & Filters */}
          <div className="mt-3 flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search polls..."
                className="w-full min-h-[44px] text-sm sm:text-xs bg-zinc-50/90 border border-zinc-200/90 rounded-full pl-9 pr-3.5 py-2.5 focus:bg-white focus:border-[#0f294a] focus:outline-none focus:ring-2 focus:ring-[#0f294a]/15 transition-all"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={selectedCategory}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="flex-1 sm:flex-initial min-h-[44px] text-xs font-medium bg-zinc-50/90 border border-zinc-200/90 rounded-full px-3.5 py-2.5 text-zinc-700 focus:bg-white focus:border-[#0f294a] focus:outline-none focus:ring-2 focus:ring-[#0f294a]/15 transition-all"
                aria-label="Filter by category"
              >
                <option value="All">All categories</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <select
                value={selectedCity}
                onChange={(e) => handleCityChange(e.target.value)}
                className="flex-1 sm:flex-initial min-h-[44px] text-xs font-medium bg-zinc-50/90 border border-zinc-200/90 rounded-full px-3.5 py-2.5 text-zinc-700 focus:bg-white focus:border-[#0f294a] focus:outline-none focus:ring-2 focus:ring-[#0f294a]/15 transition-all"
                aria-label="Filter by city"
              >
                <option value="All">All cities</option>
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isExplore && (
            <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
              {['All', ...CATEGORIES].map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleCategoryChange(cat)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-semibold border shrink-0 transition-colors dn-focus-ring ${
                      active
                        ? 'bg-[#0f294a] text-white border-[#0f294a]'
                        : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Feed */}
        <div className="p-3 sm:p-4 space-y-3 bg-zinc-50/70 min-h-[calc(100vh-11rem)]">
          {loading ? (
            <div aria-label="Loading polls" className="space-y-3">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="dn-card p-4 sm:p-5 space-y-3 animate-pulse">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-5 w-16 rounded-full bg-zinc-200" />
                      <div className="h-3.5 w-24 rounded bg-zinc-100" />
                    </div>
                    <div className="h-4 w-12 rounded-full bg-zinc-100" />
                  </div>
                  <div className="h-5 w-4/5 rounded bg-zinc-200" />
                  <div className="space-y-2 pt-1">
                    <div className="h-11 w-full rounded-xl bg-zinc-100" />
                    <div className="h-11 w-full rounded-xl bg-zinc-100" />
                  </div>
                  <div className="flex items-center gap-5 pt-1">
                    <div className="h-4 w-10 rounded bg-zinc-100" />
                    <div className="h-4 w-10 rounded bg-zinc-100" />
                    <div className="h-4 w-14 rounded bg-zinc-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : errorMsg ? (
            <div role="alert" className="dn-card px-4 py-12 text-center text-sm text-red-600">
              {errorMsg}
            </div>
          ) : filteredPolls.length === 0 ? (
            <div className="dn-card px-6 py-14 text-center">
              <div className="w-12 h-12 rounded-full bg-zinc-100 text-zinc-400 flex items-center justify-center mx-auto mb-3">
                <SlidersHorizontal className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-zinc-900">
                No polls match your filters
              </p>
              <p className="text-xs text-zinc-500 mt-1">
                Try broadening your search or switching categories.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setSelectedCity('All');
                  setSearchQuery('');
                  setSearchParams({}, { replace: true });
                }}
                className="mt-3 min-h-[44px] px-5 py-2 rounded-full text-xs font-semibold text-[#0f294a] bg-[#0f294a]/8 hover:bg-[#0f294a]/15 transition-colors dn-focus-ring"
              >
                Clear filters
              </button>
            </div>
          ) : (
            filteredPolls.map((poll) => (
              <PollCard key={poll.id} poll={poll} onDelete={handleDeletePoll} />
            ))
          )}
        </div>
      </div>
    </Layout>
  );
}
