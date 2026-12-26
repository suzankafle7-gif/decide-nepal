import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import Layout from '../components/Layout';
import PollCard from '../components/PollCard';
import { supabase } from '../lib/supabaseClient';
import { CATEGORIES, CITIES } from '../data/constants';

export default function Home() {
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [sortBy, setSortBy] = useState('trending'); // trending | latest | top
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedCity, setSelectedCity] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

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
            query = query.order('vote_count', { ascending: false }).order('created_at', { ascending: false });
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
        {/* Sticky header */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-zinc-200 px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="text-[19px] font-bold tracking-tight text-zinc-900">
                Decide Nepal
              </h1>
              <p className="text-xs text-zinc-500">
                Community polls across Nepal
              </p>
            </div>
            <Link
              to="/create"
              className="inline-flex items-center gap-1.5 bg-[#0f294a] hover:bg-[#0a1d36] text-white text-xs font-semibold px-3.5 py-2 rounded-full transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              New poll
            </Link>
          </div>

          {/* Sort tabs */}
          <div className="mt-3 flex items-center gap-1.5">
            {[
              { id: 'trending', label: 'Trending' },
              { id: 'latest', label: 'Latest' },
              { id: 'top', label: 'Most voted' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSortBy(tab.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  sortBy === tab.id
                    ? 'bg-[#0f294a] text-white'
                    : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search & Filters */}
          <div className="mt-3 flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="h-3.5 w-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search polls..."
                className="w-full text-xs bg-zinc-50 border border-zinc-200 rounded-full pl-8 pr-3 py-1.5 focus:bg-white focus:border-[#0f294a] focus:outline-none transition-colors"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="text-xs bg-zinc-50 border border-zinc-200 rounded-full px-3 py-1.5 focus:bg-white focus:border-[#0f294a] focus:outline-none"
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
                onChange={(e) => setSelectedCity(e.target.value)}
                className="text-xs bg-zinc-50 border border-zinc-200 rounded-full px-3 py-1.5 focus:bg-white focus:border-[#0f294a] focus:outline-none"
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
        </div>

        {/* Feed */}
        <div className="divide-y divide-zinc-200">
          {loading ? (
            <div className="px-4 py-12 text-center text-sm text-zinc-500">
              Loading polls...
            </div>
          ) : errorMsg ? (
            <div className="px-4 py-12 text-center text-sm text-red-600">
              {errorMsg}
            </div>
          ) : filteredPolls.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <p className="text-sm text-zinc-600">No polls match your filters.</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setSelectedCity('All');
                  setSearchQuery('');
                }}
                className="mt-2 text-xs font-semibold text-[#0f294a] hover:underline"
              >
                Clear filters
              </button>
            </div>
          ) : (
            filteredPolls.map((poll) => <PollCard key={poll.id} poll={poll} />)
          )}
        </div>
      </div>
    </Layout>
  );
}
