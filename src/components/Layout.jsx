import NotificationsBell from './NotificationsBell';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  Home,
  PlusSquare,
  Info,
  User,
  LogOut,
  MapPin,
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
    { path: '/', label: 'Home', icon: Home },
    { path: '/create', label: 'Ask', icon: PlusSquare },
    { path: '/profile', label: 'Profile', icon: User },
    { path: '/about', label: 'About', icon: Info },
  ];

  return (
    <div className="min-h-screen bg-white text-zinc-900 flex flex-col">
      {/* Desktop Layout — flat X/Reddit column structure */}
      <div className="hidden lg:flex flex-1 max-w-6xl mx-auto w-full">
        {/* Left Navigation */}
        <aside className="w-56 flex-shrink-0 sticky top-0 h-screen px-4 py-5 border-r border-zinc-200 flex flex-col">
          <Link to="/" className="px-3 mb-6 inline-flex items-center gap-2">
            <span className="text-lg font-extrabold tracking-tight text-[#0f294a]">
              Decide<span className="text-[#b91c3c]">.</span>np
            </span>
          </Link>

          <nav className="flex-1">
            <ul className="space-y-1">
              {navItems.map((item) => {
                const active = location.pathname === item.path;
                return (
                  <li key={item.path}>
                    <Link
                      to={item.path}
                      className={`flex items-center gap-3.5 px-3 py-2.5 rounded-full text-[15px] transition-colors ${
                        active
                          ? 'font-bold text-zinc-950'
                          : 'font-normal text-zinc-700 hover:bg-zinc-100'
                      }`}
                    >
                      <item.icon
                        className="h-[22px] w-[22px]"
                        strokeWidth={active ? 2.4 : 1.8}
                      />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <Link
              to="/create"
              className="mt-5 w-full bg-[#b91c3c] hover:bg-[#9f1733] text-white py-2.5 rounded-full transition-colors text-[15px] font-semibold text-center block"
            >
              Ask
            </Link>
          </nav>

          {user && (
            <button
              onClick={handleSignOut}
              className="mt-auto flex items-center gap-3 px-3 py-2.5 rounded-full text-sm text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              <span>Log out</span>
            </button>
          )}
        </aside>

        {/* Main Feed Column */}
        <main className="flex-1 min-w-0 border-r border-zinc-200">{children}</main>

        {/* Right Sidebar — minimal X-style lists, no floating boxes */}
        <aside className="w-72 flex-shrink-0 sticky top-0 h-screen px-5 py-5 overflow-y-auto space-y-6">
          {/* Trending Topics */}
          <section className="pb-5 border-b border-zinc-200">
            <h2 className="text-[15px] font-bold text-zinc-900 mb-3">Trending</h2>
            <div className="space-y-3">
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
                  to={`/?category=${encodeURIComponent(topic.name)}`}
                  className="block group"
                >
                  <div className="text-[14px] font-semibold text-zinc-900 group-hover:underline">
                    {topic.name}
                  </div>
                  <div className="text-[12px] text-zinc-500">
                    {topic.count} {topic.count === 1 ? 'poll' : 'polls'}
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* Cities */}
          <section className="pb-5 border-b border-zinc-200">
            <h2 className="text-[15px] font-bold text-zinc-900 mb-3">Cities</h2>
            <div className="space-y-2.5">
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
                  to={`/?city=${encodeURIComponent(city.name)}`}
                  className="flex items-center justify-between text-[14px] text-zinc-800 hover:text-[#0f294a] group"
                >
                  <span className="inline-flex items-center gap-1.5 group-hover:underline">
                    <MapPin className="h-3.5 w-3.5 text-zinc-400" />
                    {city.name}
                  </span>
                  <span className="text-[12px] text-zinc-500">{city.count}</span>
                </Link>
              ))}
            </div>
          </section>

          {/* Simple plain-text footer stats (like Reddit/X) */}
          <footer className="text-[12px] text-zinc-500 space-y-2 leading-relaxed">
            <p>
              <span className="font-semibold text-zinc-800">{stats.totalPolls}</span> polls ·{' '}
              <span className="font-semibold text-zinc-800">{stats.totalVotes}</span> votes
            </p>
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              <Link to="/about" className="hover:underline">
                About
              </Link>
              <span>·</span>
              <span>Decide Nepal © {new Date().getFullYear()}</span>
            </div>
          </footer>
        </aside>
      </div>

      {/* Mobile Layout */}
      <div className="lg:hidden flex flex-col min-h-screen bg-white">
        <header className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-zinc-200 px-4 py-3 flex items-center justify-between">
          <Link to="/" className="text-base font-extrabold tracking-tight text-[#0f294a]">
            Decide<span className="text-[#b91c3c]">.</span>np
          </Link>

          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-1.5 rounded-full hover:bg-zinc-100"
          >
            {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <NotificationsBell />
      </header>

        {isMobileMenuOpen && (
          <div className="border-b border-zinc-200 bg-white px-4 py-2 space-y-1">
            <Link
              to="/profile"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2.5 px-2 py-2 text-sm text-zinc-800"
            >
              <User className="h-4 w-4" />
              <span>Profile</span>
            </Link>
            {user && (
              <button
                onClick={handleSignOut}
                className="w-full flex items-center gap-2.5 px-2 py-2 text-sm text-red-600"
              >
                <LogOut className="h-4 w-4" />
                <span>Log out</span>
              </button>
            )}
          </div>
        )}

        <div className="flex-1">{children}</div>

        <nav className="sticky bottom-0 bg-white border-t border-zinc-200 px-2 py-2 flex justify-around">
          {navItems.map((item) => {
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`p-2 rounded-full transition-colors ${
                  active ? 'text-zinc-950' : 'text-zinc-500'
                }`}
              >
                <item.icon
                  className="h-6 w-6"
                  strokeWidth={active ? 2.4 : 1.8}
                />
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
