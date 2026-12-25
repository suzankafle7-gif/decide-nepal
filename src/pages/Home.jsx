import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import PollCard from '../components/PollCard';
import { supabase } from '../lib/supabaseClient';

export default function Home() {
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filter categories
  const categories = ['All', 'Fashion', 'Food & Hangouts', 'Tech', 'College/Career', 'Everyday'];
  const [activeCategory, setActiveCategory] = useState('All');

  useEffect(() => {
    const fetchPolls = async () => {
      try {
        const { data, error } = await supabase
          .from('polls')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) {
          throw new Error(`Failed to fetch polls: ${error.message}`);
        }

        setPolls(data);
        setLoading(false);
      } catch (err) {
        console.error('Error fetching polls:', err);
        setError(err.message);
        setLoading(false);
      }
    };

    fetchPolls();
  }, []);

  if (loading) {
    return (
      <Layout>
        <div className="flex-1">
          {/* Desktop Header */}
          <div className="hidden lg:flex sticky top-0 z-10 backdrop-blur-md bg-white/80 border-b border-zinc-200/70 p-4">
            <h1 className="text-xl font-bold text-zinc-900 mr-4">Community Polls</h1>
            <div className="flex space-x-2 overflow-x-auto pb-1 flex-1">
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => setActiveCategory(category)}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                    activeCategory === category
                      ? 'bg-zinc-900 text-white shadow-md'
                      : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          {/* Mobile Header */}
          <div className="lg:hidden p-4">
            <h1 className="text-xl font-bold text-zinc-900 mb-3">Community Polls</h1>
          </div>

          <div className="p-4">
            <div className="animate-pulse space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-lg p-4 shadow">
                  <div className="h-4 bg-zinc-200 rounded w-1/3 mb-3"></div>
                  <div className="h-4 bg-zinc-200 rounded w-full mb-2"></div>
                  <div className="h-4 bg-zinc-200 rounded w-5/6 mb-4"></div>
                  <div className="space-y-2">
                    <div className="h-10 bg-zinc-200 rounded"></div>
                    <div className="h-10 bg-zinc-200 rounded"></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="flex-1">
          {/* Desktop Header */}
          <div className="hidden lg:flex sticky top-0 z-10 backdrop-blur-md bg-white/80 border-b border-zinc-200/70 p-4">
            <h1 className="text-xl font-bold text-zinc-900 mr-4">Community Polls</h1>
            <div className="flex space-x-2 overflow-x-auto pb-1 flex-1">
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => setActiveCategory(category)}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                    activeCategory === category
                      ? 'bg-zinc-900 text-white shadow-md'
                      : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          {/* Mobile Header */}
          <div className="lg:hidden p-4">
            <h1 className="text-xl font-bold text-zinc-900 mb-3">Community Polls</h1>
          </div>

          <div className="p-4">
            <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg">
              Failed to load polls: {error}
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="flex-1">
        {/* Desktop Header */}
        <div className="hidden lg:flex sticky top-0 z-10 backdrop-blur-md bg-white/80 border-b border-zinc-200/70 p-4">
          <h1 className="text-xl font-bold text-zinc-900 mr-4">Community Polls</h1>
          <div className="flex space-x-2 overflow-x-auto pb-1 flex-1">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setActiveCategory(category)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                  activeCategory === category
                    ? 'bg-zinc-900 text-white shadow-md'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile Header */}
        <div className="lg:hidden p-4">
          <h1 className="text-xl font-bold text-zinc-900 mb-3">Community Polls</h1>
        </div>

        <div className="p-4">
          <div className="space-y-4">
            {polls.map((poll) => (
              <PollCard key={poll.id} poll={poll} />
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}