import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  Users,
  Home,
  PlusCircle,
  Info,
  User,
  LogOut,
  MapPin,
  TrendingUp,
  BarChart3,
  Vote,
  ChevronRight,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabaseClient';

export default function Layout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [stats, setStats] = useState({ totalPolls: 0, totalVotes: 0 });
  const [topTopics, setTopTopics] = useState([]);
  const [topCities, setTopCities] = useState([]);

  useEffect(() => {
    let cancelled = false;
    const loadSidebarData = async () => {
      const { data, error } = await supabase
        .from('polls_with_meta')
        .select('category, city, vote_count');

      if (cancelled || error || !data) return;

      const totalPolls = data.length;
      const totalVotes = data.reduce((sum, p) => sum + (p.vote_count || 0), 0);

      const topicMap = {};
      const cityMap = {};
      data.forEach((p) => {
        if (p.category) topicMap[p.category] = (topicMap[p.category] || 0) + 1;
        if (p.city) cityMap[p.city] = (cityMap[p.city] || 0) + 1;
      });

      const sortedTopics = Object.entries(topicMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([name, count]) => ({ name, count }));

      const sortedCities = Object.entries(cityMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([name, count]) => ({ name, count }));

      setStats({ totalPolls, totalVotes });
      setTopTopics(sortedTopics);
      setTopCities(sortedCities);
    };

    loadSidebarData();
    return () => {
      cancelled = true;
    };
  }, [location.pathname]);

  const handleSignOut = async () => {
    try {
      await signOut();
    } finally {
      setIsMobileMenuOpen(false);
      navigate('/login');
    }
  };

  const navItems = [
    { path: '/', label: 'Feed', icon: Home },
    { path: '/create', label: 'Ask', icon: PlusCircle },
    { path: '/profile', label: 'Profile', icon: User },
    { path: '/about', label: 'About', icon: Info },
  ];

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col">
      {/* Desktop Layout */}
      <div className="hidden lg:flex flex-1 max-w-7xl mx-auto w-full">
        {/* Left Sidebar */}
        <div className="w-60 flex-shrink-0 sticky top-0 h-screen p-4 border-r border-zinc-200/70 bg-white/50">
          <div className="flex flex-col h-full">
            <div className="mb-8 px-1">
              <Link to="/" className="flex items-center space-x-2">
                <Users className="h-6 w-6 text-[#b91c3c]" />
                <span className="text-xl font-bold text-[#0f294a]">Decide Nepal</span>
              </Link>
            </div>

            <nav className="flex-1 mb-8">
              <ul className="space-y-1.5">
                {navItems.map((item) => {
                  const active = location.pathname === item.path;
                  return (
                    <li key={item.path}>
                      <Link
                        to={item.path}
                        className={`flex items-center space-x-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                          active
                            ? 'text-[#0f294a] bg-[#0f294a]/10 font-semibold'
                            : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
                        }`}
                      >
                        <item.icon className={`h-5 w-5 ${active ? 'text-[#b91c3c]' : ''}`} />
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="mt-auto space-y-2.5">
              <Link
                to="/create"
                className="w-full bg-[#b91c3c] hover:bg-[#9f1733] text-white px-4 py-2.5 rounded-xl transition-colors text-sm font-semibold text-center block shadow-sm"
              >
                Ask a Question
              </Link>

              {user && (
                <button
                  onClick={handleSignOut}
                  className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl border border-zinc-200 text-zinc-700 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors text-sm font-medium"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">{children}</div>

        {/* Right Sidebar */}
        <aside className="w-80 flex-shrink-0 sticky top-0 h-screen p-5 border-l border-zinc-200/70 overflow-y-auto space-y-5">
          {/* Community Pulse */}
          <div className="bg-gradient-to-br from-[#0f294a] to-[#1a3f6f] rounded-2xl p-4 text-white shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-white/80">
                Community Pulse
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-white/15">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Live
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white/10 rounded-xl p-3">
                <div className="flex items-center gap-1.5 text-white/75 text-xs mb-1">
                  <BarChart3 className="h-3.5 w-3.5" />
                  Polls
                </div>
                <div className="text-xl font-bold">{stats.totalPolls}</div>
              </div>
              <div className="bg-white/10 rounded-xl p-3">
                <div className="flex items-center gap-1.5 text-white/75 text-xs mb-1">
                  <Vote className="h-3.5 w-3.5" />
                  Votes
                </div>
                <div className="text-xl font-bold">{stats.totalVotes}</div>
              </div>
            </div>
          </div>

          {/* Trending Topics */}
          <div className="bg-white rounded-2xl border border-zinc-200/80 p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="h-4 w-4 text-[#b91c3c]" />
              <h2 className="text-sm font-bold text-[#0f294a]">Trending Topics</h2>
            </div>
            <div className="divide-y divide-zinc-100">
              {(topTopics.length > 0
                ? topTopics
                : [
                    { name: 'Fashion', count: 0 },
                    { name: 'Food & Hangouts', count: 0 },
                    { name: 'Tech', count: 0 },
                  ]
              ).map((topic) => (
                <Link
                  key={topic.name}
                  to="/"
                  className="flex items-center justify-between py-2.5 px-1.5 -mx-1.5 rounded-lg hover:bg-zinc-50 transition-colors group"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-zinc-900 group-hover:text-[#0f294a] truncate">
                      {topic.name}
                    </div>
                    <div className="text-xs text-zinc-500">
                      {topic.count} {topic.count === 1 ? 'poll' : 'polls'}
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-zinc-300 group-hover:text-[#b91c3c] flex-shrink-0" />
                </Link>
              ))}
            </div>
          </div>

          {/* Trending Cities */}
          <div className="bg-white rounded-2xl border border-zinc-200/80 p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <MapPin className="h-4 w-4 text-[#b91c3c]" />
              <h2 className="text-sm font-bold text-[#0f294a]">Trending Cities</h2>
            </div>
            <div className="space-y-2">
              {(topCities.length > 0
                ? topCities
                : [
                    { name: 'Kathmandu', count: 0 },
                    { name: 'Chitwan', count: 0 },
                    { name: 'Pokhara', count: 0 },
                  ]
              ).map((city) => (
                <Link
                  key={city.name}
                  to="/"
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-zinc-50 hover:bg-[#0f294a]/5 border border-zinc-100 hover:border-[#0f294a]/15 transition-colors group"
                >
                  <span className="inline-flex items-center gap-2 text-sm font-medium text-zinc-800 group-hover:text-[#0f294a]">
                    <MapPin className="h-3.5 w-3.5 text-[#b91c3c]" />
                    {city.name}
                  </span>
                  <span className="text-xs font-semibold text-zinc-500 bg-white px-2 py-0.5 rounded-full border border-zinc-200/80">
                    {city.count}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* About Card */}
          <div className="bg-white rounded-2xl border border-zinc-200/80 p-4 shadow-sm space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
              About Decide Nepal
            </h3>
            <p className="text-xs leading-relaxed text-zinc-600">
              Ask real people across Nepal for help with everyday decisions and vote on community polls.
            </p>
            <Link
              to="/about"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f294a] hover:text-[#b91c3c] pt-1"
            >
              Learn more
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </aside>
      </div>

      {/* Mobile Layout */}
      <div className="lg:hidden flex flex-col">
        <div className="sticky top-0 z-10 backdrop-blur-md bg-white/85 border-b border-zinc-200/70 p-4">
          <div className="flex justify-between items-center">
            <Link to="/" className="flex items-center space-x-2">
              <Users className="h-6 w-6 text-[#b91c3c]" />
              <span className="text-xl font-bold text-[#0f294a]">Decide Nepal</span>
            </Link>

            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-lg hover:bg-zinc-100"
            >
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>

          {isMobileMenuOpen && (
            <div className="mt-3 pt-3 border-t border-zinc-200/70 space-y-2">
              <Link
                to="/profile"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium text-zinc-700 hover:bg-zinc-100"
              >
                <User className="h-4 w-4" />
                <span>Profile</span>
              </Link>
              {user && (
                <button
                  onClick={handleSignOut}
                  className="w-full flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex-1">{children}</div>

        <div className="sticky bottom-0 bg-white border-t border-zinc-200/70 p-3">
          <div className="flex justify-around">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`flex flex-col items-center space-y-1 px-3 py-2 rounded-lg transition-colors ${
                  location.pathname === item.path ? 'text-[#b91c3c]' : 'text-zinc-600'
                }`}
              >
                <item.icon className="h-5 w-5" />
                <span className="text-xs">{item.label}</span>
                {location.pathname === item.path && (
                  <div className="w-1 h-1 bg-[#b91c3c] rounded-full mt-1" />
                )}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
