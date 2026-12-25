import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Search, Plus, SlidersHorizontal } from 'lucide-react';
import Layout from '../components/Layout';
import PollCard from '../components/PollCard';
import { supabase } from '../lib/supabaseClient';

const CATEGORIES = ['All', 'Fashion', 'Food & Hangouts', 'Tech', 'College/Career', 'Everyday'];

export default function Home() {
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  const fetchPolls = async () => {
    setLoading(true);
    setError(null);
    const { data, error: fetchError } = await supabase
      .from('polls')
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

    const channel = supabase
      .channel('public:polls')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'polls' },
        (payload) => {
          setPolls((prev) => {
            if (prev.some((p) => p.id === payload.new.id)) return prev;
            return [payload.new, ...prev];
          });
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'polls' },
        (payload) => {
          setPolls((prev) =>
            prev.map((p) => (p.id === payload.new.id ? payload.new : p))
          );
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'polls' },
        (payload) => {
          setPolls((prev) => prev.filter((p) => p.id !== payload.old.id));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleDeletePoll = (deletedId) => {
    setPolls((prev) => prev.filter((p) => p.id !== deletedId));
  };

  const filteredPolls = useMemo(() => {
    let result = [...polls];

    if (selectedCategory !== 'All') {
      result = result.filter((p) => p.category === selectedCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.question?.toLowerCase().includes(q) ||
          p.city?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q)
      );
    }

    if (sortBy === 'votes') {
      result.sort((a, b) => (b.vote_count || 0) - (a.vote_count || 0));
    } else if (sortBy === 'likes') {
      result.sort((a, b) => (b.likes || 0) - (a.likes || 0));
    } else {
      result.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }

    return result;
  }, [polls, selectedCategory, searchQuery, sortBy]);

  return (
    <Layout>
      <div className="max-w-3xl mx-auto p-4 space-y-5">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search questions, cities, or categories..."
              className="w-full pl-9 pr-4 py-2.5 bg-white border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-[#E14D2A] focus:border-transparent"
            />
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex items-center bg-white border border-zinc-200 rounded-xl px-3">
              <SlidersHorizontal className="h-4 w-4 text-zinc-400 mr-2" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="py-2.5 bg-transparent text-sm text-zinc-700 focus:outline-none"
              >
                <option value="newest">Newest</option>
                <option value="votes">Most Voted</option>
                <option value="likes">Most Liked</option>
              </select>
            </div>

            <Link
              to="/create"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#E14D2A] hover:bg-[#d04526] text-white rounded-xl text-sm font-medium whitespace-nowrap transition-colors"
            >
              <Plus className="h-4 w-4" />
              New Poll
            </Link>
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                selectedCategory === cat
                  ? 'bg-[#E14D2A] text-white'
                  : 'bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm">
            Failed to load polls: {error}
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((n) => (
              <div key={n} className="bg-white rounded-2xl border border-zinc-200 p-4 animate-pulse space-y-3">
                <div className="h-4 w-24 bg-zinc-200 rounded" />
                <div className="h-6 w-3/4 bg-zinc-200 rounded" />
                <div className="grid grid-cols-2 gap-3">
                  <div className="h-44 bg-zinc-200 rounded-xl" />
                  <div className="h-44 bg-zinc-200 rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredPolls.length === 0 ? (
          <div className="bg-white rounded-2xl border border-zinc-200 p-10 text-center space-y-3">
            <p className="text-zinc-600 font-medium">No polls match your search.</p>
            <Link
              to="/create"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#E14D2A] text-white rounded-xl text-sm font-medium"
            >
              <Plus className="h-4 w-4" />
              Create the first poll
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredPolls.map((poll) => (
              <PollCard key={poll.id} poll={poll} onDelete={handleDeletePoll} />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
