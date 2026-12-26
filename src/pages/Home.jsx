import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Search, Plus } from 'lucide-react';
import Layout from '../components/Layout';
import PollCard from '../components/PollCard';
import { supabase } from '../lib/supabaseClient';

const CATEGORIES = ['All', 'Fashion', 'Food & Hangouts', 'Tech', 'College/Career', 'Everyday'];
const CITIES = ['All', 'Kathmandu', 'Chitwan', 'Pokhara', 'Lalitpur'];

export default function Home() {
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedCity, setSelectedCity] = useState('All');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim().toLowerCase());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchPolls = async () => {
    setLoading(true);
    setError(null);
    const { data, error: fetchError } = await supabase
      .from('polls_with_meta')
      .select('*')
      .order('created_at', { ascending: false });

    if (fetchError) {
      setError(fetchError.message);
    } else {
      setPolls(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchPolls();
  }, []);

  const filteredPolls = useMemo(() => {
    const list = polls.filter((poll) => {
      if (selectedCategory !== 'All' && poll.category !== selectedCategory) {
        return false;
      }
      if (selectedCity !== 'All' && poll.city !== selectedCity) {
        return false;
      }
      if (debouncedSearch && !(poll.question || '').toLowerCase().includes(debouncedSearch)) {
        return false;
      }
      return true;
    });

    if (sortBy === 'trending') {
      return [...list].sort(
        (a, b) =>
          (b.vote_count || 0) + (b.likes || 0) * 2 + (b.comments_count || 0) -
          ((a.vote_count || 0) + (a.likes || 0) * 2 + (a.comments_count || 0))
      );
    }

    if (sortBy === 'ending') {
      return [...list].sort((a, b) => {
        const aExp = a.expires_at ? new Date(a.expires_at).getTime() : Number.MAX_SAFE_INTEGER;
        const bExp = b.expires_at ? new Date(b.expires_at).getTime() : Number.MAX_SAFE_INTEGER;
        return aExp - bExp;
      });
    }

    return list;
  }, [polls, selectedCategory, selectedCity, debouncedSearch, sortBy]);

  return (
    <Layout>
      <div className="max-w-2xl mx-auto p-4 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[#0f294a]">Community Polls</h1>
            <p className="text-xs text-zinc-500">Ask, vote, and decide together across Nepal.</p>
          </div>
          <Link
            to="/create"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#b91c3c] hover:bg-[#9f1733] text-white rounded-xl text-sm font-medium transition-colors"
          >
            <Plus className="h-4 w-4" />
            Ask a Question
          </Link>
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200/80 p-3.5 space-y-3">
          <div className="relative">
            <Search className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search polls by question..."
              className="w-full pl-9 pr-3 py-2 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-[#0f294a] focus:border-transparent"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  selectedCategory === category
                    ? 'bg-[#0f294a] text-white'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {CITIES.map((city) => (
                <button
                  key={city}
                  onClick={() => setSelectedCity(city)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                    selectedCity === city
                      ? 'bg-[#b91c3c]/10 text-[#b91c3c] border border-[#b91c3c]/30'
                      : 'bg-white text-zinc-600 border border-zinc-200 hover:bg-zinc-50'
                  }`}
                >
                  {city}
                </button>
              ))}
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-1.5 border border-zinc-200 rounded-lg text-xs font-medium text-zinc-700 bg-white"
            >
              <option value="newest">Newest</option>
              <option value="trending">Trending</option>
              <option value="ending">Ending Soon</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-2xl border border-zinc-200/80 p-8 text-center text-sm text-zinc-500">
            Loading polls...
          </div>
        ) : filteredPolls.length === 0 ? (
          <div className="bg-white rounded-2xl border border-zinc-200/80 p-8 text-center text-sm text-zinc-500">
            No polls match your filters.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredPolls.map((poll) => (
              <PollCard
                key={poll.id}
                poll={poll}
                onDelete={(deletedId) => setPolls((prev) => prev.filter((p) => p.id !== deletedId))}
              />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
