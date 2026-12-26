import { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, Plus } from 'lucide-react';
import Layout from '../components/Layout';
import PollCard from '../components/PollCard';
import { supabase } from '../lib/supabaseClient';

const CITIES = ['All', 'Kathmandu', 'Chitwan', 'Pokhara', 'Lalitpur'];
const CATEGORIES = [
  'All',
  'General',
  'Food & Hangouts',
  'Tech',
  'Fashion',
  'Campus',
  'Lifestyle',
];

export default function Home() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlCity = searchParams.get('city') || 'All';
  const urlCategory = searchParams.get('category') || 'All';

  const [selectedCity, setSelectedCity] = useState(urlCity);
  const [selectedCategory, setSelectedCategory] = useState(urlCategory);
  const [sortBy, setSortBy] = useState('newest');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Sync filters whenever the URL query params change (e.g. clicking sidebar links)
  useEffect(() => {
    setSelectedCity(searchParams.get('city') || 'All');
    setSelectedCategory(searchParams.get('category') || 'All');
  }, [searchParams]);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Fetch polls from polls_with_meta
  useEffect(() => {
    let cancelled = false;

    const fetchPolls = async () => {
      setLoading(true);
      setError(null);

      let query = supabase.from('polls_with_meta').select('*');

      if (selectedCity && selectedCity !== 'All') {
        query = query.eq('city', selectedCity);
      }

      if (selectedCategory && selectedCategory !== 'All') {
        query = query.eq('category', selectedCategory);
      }

      if (debouncedSearch) {
        query = query.ilike('question', `%${debouncedSearch}%`);
      }

      if (sortBy === 'trending') {
        query = query.order('vote_count', { ascending: false });
      } else if (sortBy === 'ending_soon') {
        query = query
          .eq('is_closed', false)
          .eq('is_expired', false)
          .not('expires_at', 'is', null)
          .order('expires_at', { ascending: true });
      } else {
        query = query.order('created_at', { ascending: false });
      }

      const { data, error: fetchError } = await query;

      if (cancelled) return;

      if (fetchError) {
        setError('Could not load polls right now. Please try again.');
        setPolls([]);
      } else {
        setPolls(data || []);
      }
      setLoading(false);
    };

    fetchPolls();
    return () => {
      cancelled = true;
    };
  }, [selectedCity, selectedCategory, sortBy, debouncedSearch]);

  const updateFilterParams = (nextCity, nextCategory) => {
    const nextParams = new URLSearchParams(searchParams);

    if (nextCity && nextCity !== 'All') {
      nextParams.set('city', nextCity);
    } else {
      nextParams.delete('city');
    }

    if (nextCategory && nextCategory !== 'All') {
      nextParams.set('category', nextCategory);
    } else {
      nextParams.delete('category');
    }

    setSearchParams(nextParams, { replace: true });
  };

  const handleCityChange = (city) => {
    setSelectedCity(city);
    updateFilterParams(city, selectedCategory);
  };

  const handleCategoryChange = (category) => {
    setSelectedCategory(category);
    updateFilterParams(selectedCity, category);
  };

  const handleClearFilters = () => {
    setSelectedCity('All');
    setSelectedCategory('All');
    setSearchInput('');
    setSearchParams({}, { replace: true });
  };

  const cityOptions = useMemo(() => {
    if (selectedCity !== 'All' && !CITIES.includes(selectedCity)) {
      return [...CITIES, selectedCity];
    }
    return CITIES;
  }, [selectedCity]);

  const categoryOptions = useMemo(() => {
    if (selectedCategory !== 'All' && !CATEGORIES.includes(selectedCategory)) {
      return [...CATEGORIES, selectedCategory];
    }
    return CATEGORIES;
  }, [selectedCategory]);

  const hasActiveFilter =
    selectedCity !== 'All' || selectedCategory !== 'All' || Boolean(debouncedSearch);

  return (
    <Layout>
      <div className="min-h-screen bg-white">
        {/* Sticky feed header */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-zinc-200 px-4 py-3 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-[17px] font-bold text-zinc-900">Home</h1>
            <Link
              to="/create"
              className="lg:hidden inline-flex items-center gap-1.5 bg-[#b91c3c] hover:bg-[#9f1733] text-white text-xs font-semibold px-3 py-1.5 rounded-full transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              Ask
            </Link>
          </div>

          {/* Search & Sort row */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search polls..."
                className="w-full pl-9 pr-3 py-1.5 text-sm bg-zinc-100 rounded-full border border-transparent focus:bg-white focus:border-zinc-300 focus:outline-none transition-colors"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort polls"
              className="text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200/70 rounded-full px-3 py-1.5 border border-transparent focus:outline-none cursor-pointer"
            >
              <option value="newest">Newest</option>
              <option value="trending">Trending</option>
              <option value="ending_soon">Ending soon</option>
            </select>
          </div>

          {/* City filter tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {cityOptions.map((city) => {
              const active = selectedCity === city;
              return (
                <button
                  key={city}
                  onClick={() => handleCityChange(city)}
                  className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#0f294a] text-white'
                      : 'text-zinc-600 hover:bg-zinc-100'
                  }`}
                >
                  {city}
                </button>
              );
            })}
          </div>

          {/* Category filter pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {categoryOptions.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => handleCategoryChange(cat)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap border transition-colors ${
                    active
                      ? 'border-[#b91c3c] text-[#b91c3c] bg-[#b91c3c]/5'
                      : 'border-zinc-200 text-zinc-600 hover:border-zinc-300 hover:text-zinc-900'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Feed list with hairline dividers */}
        {loading ? (
          <div className="px-4 py-12 text-center text-sm text-zinc-500">
            Loading polls...
          </div>
        ) : error ? (
          <div className="px-4 py-12 text-center text-sm text-red-600">
            {error}
          </div>
        ) : polls.length === 0 ? (
          <div className="px-4 py-12 text-center space-y-3">
            <p className="text-sm text-zinc-600">
              No polls found{hasActiveFilter ? ' for these filters' : ''}.
            </p>
            {hasActiveFilter && (
              <button
                onClick={handleClearFilters}
                className="text-xs font-semibold text-[#0f294a] hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-zinc-200">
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
        )}
      </div>
    </Layout>
  );
}
