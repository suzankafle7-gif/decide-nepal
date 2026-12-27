import NotificationsBell from './NotificationsBell';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  Home,
  PlusSquare,
  Plus,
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

  const showFloatingCreate =
    location.pathname !== '/create' &&
    location.pathname !== '/login' &&
    location.pathname !== '/signup' &&
    !location.pathname.startsWith('/edit/');

  return (
    <div className="min-h-screen bg-white text-zinc-900 flex flex-col">
      {/* Desktop Layout — refined editorial three-column shell */}
      <div className="hidden lg:flex flex-1 max-w-6xl mx-auto w-full">
        {/* Left Navigation */}
        <aside className="w-56 flex-shrink-0 sticky top-0 h-screen px-4 py-5 border-r border-zinc-200/80 flex flex-col bg-white">
          <div className="px-3 mb-6 flex items-center justify-between gap-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-lg dn-focus-ring"
            >
              <span className="text-lg font-extrabold tracking-tight text-[#0f294a]">
                Decide<span className="text-[#b91c3c]">.</span>np
              </span>
            </Link>
            <NotificationsBell />
          </div>

          <nav className="flex-1" aria-label="Primary navigation">
            <ul className="space-y-1">
              {navItems.map((item) => {
                const active = location.pathname === item.path;
                return (
                  <li key={item.path}>
                    <Link
                      to={item.path}
                      className={`flex items-center gap-3.5 px-3.5 py-2.5 rounded-full text-[15px] transition-colors dn-focus-ring ${
                        active
                          ? 'bg-[#0f294a]/[0.07] font-bold text-[#0f294a]'
                          : 'font-medium text-zinc-600 hover:bg-zinc-100/80 hover:text-zinc-950'
                      }`}
                    >
                      <item.icon
                        className="h-[20px] w-[20px]"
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
              className="mt-5 w-full bg-[#b91c3c] hover:bg-[#9f1733] active:scale-[0.98] text-white py-2.5 rounded-full transition-all text-[14px] font-semibold text-center block shadow-sm dn-focus-ring"
            >
              Ask a Question
            </Link>
          </nav>

          {user && (
            <button
              type="button"
              onClick={handleSignOut}
              className="mt-auto flex items-center gap-3 px-3.5 py-2.5 rounded-full text-sm font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors dn-focus-ring"
            >
              <LogOut className="h-4 w-4" />
              <span>Log out</span>
            </button>
          )}
        </aside>

        {/* Main Feed Column */}
        <main className="flex-1 min-w-0 border-r border-zinc-200/80">{children}</main>

        {/* Right Sidebar — crisp editorial trends & cities */}
        <aside className="w-72 flex-shrink-0 sticky top-0 h-screen px-5 py-5 overflow-y-auto space-y-6 bg-white">
          {/* Trending Topics */}
          <section className="pb-5 border-b border-zinc-200/80">
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-3">
              Trending Topics
            </h2>
            <div className="space-y-1.5">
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
                  className="flex items-center justify-between px-2.5 py-2 -mx-2.5 rounded-xl hover:bg-zinc-50 transition-colors group dn-focus-ring"
                >
                  <span className="text-[14px] font-semibold text-zinc-900 group-hover:text-[#0f294a] truncate">
                    {topic.name}
                  </span>
                  <span className="text-[12px] text-zinc-500 tabular-nums shrink-0 ml-2">
                    {topic.count} {topic.count === 1 ? 'poll' : 'polls'}
                  </span>
                </Link>
              ))}
            </div>
          </section>

          {/* Cities */}
          <section className="pb-5 border-b border-zinc-200/80">
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-3">
              Cities
            </h2>
            <div className="space-y-1">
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
                  className="flex items-center justify-between px-2.5 py-1.5 -mx-2.5 rounded-xl text-[14px] text-zinc-800 hover:bg-zinc-50 hover:text-[#0f294a] transition-colors group dn-focus-ring"
                >
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <MapPin className="h-3.5 w-3.5 text-[#b91c3c]/75" />
                    {city.name}
                  </span>
                  <span className="text-[12px] font-medium text-zinc-500 tabular-nums">
                    {city.count}
                  </span>
                </Link>
              ))}
            </div>
          </section>

          {/* Editorial footer stats */}
          <footer className="text-[12px] text-zinc-500 space-y-2 leading-relaxed">
            <p className="tabular-nums">
              <span className="font-semibold text-zinc-900">{stats.totalPolls}</span> polls ·{' '}
              <span className="font-semibold text-zinc-900">{stats.totalVotes}</span> votes
            </p>
            <div className="flex flex-wrap gap-x-2.5 gap-y-1">
              <Link to="/about" className="hover:text-zinc-800 hover:underline dn-focus-ring rounded">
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
        <header className="sticky top-0 z-20 dn-frosted border-b border-zinc-200/80 px-4 h-14 flex items-center justify-between gap-2">
          <Link
            to="/"
            className="text-base font-extrabold tracking-tight text-[#0f294a] rounded-lg dn-focus-ring"
          >
            Decide<span className="text-[#b91c3c]">.</span>np
          </Link>

          <div className="flex items-center gap-1.5">
            <NotificationsBell />
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-full text-zinc-700 hover:bg-zinc-100 transition-colors dn-focus-ring"
              aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </header>

        {isMobileMenuOpen && (
          <div className="border-b border-zinc-200/80 bg-white px-4 py-2 space-y-1 shadow-sm">
            <Link
              to="/profile"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm font-medium text-zinc-800 hover:bg-zinc-50 dn-focus-ring"
            >
              <User className="h-4 w-4 text-[#0f294a]" />
              <span>Profile</span>
            </Link>
            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 dn-focus-ring"
              >
                <LogOut className="h-4 w-4" />
                <span>Log out</span>
              </button>
            )}
          </div>
        )}

        <div className="flex-1 pb-4">{children}</div>

        <nav
          aria-label="Mobile navigation"
          className="sticky bottom-0 z-20 dn-frosted border-t border-zinc-200/80 px-2 py-1.5 flex justify-around"
        >
          {navItems.map((item) => {
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                aria-label={item.label}
                className={`relative p-2.5 rounded-full transition-colors dn-focus-ring ${
                  active ? 'text-[#0f294a]' : 'text-zinc-500 hover:text-zinc-800'
                }`}
              >
                <item.icon
                  className="h-6 w-6"
                  strokeWidth={active ? 2.4 : 1.8}
                />
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1 left-1/2 -translate-x-1/2 h-1 w-4 rounded-full bg-[#0f294a]"
                  />
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Restrained Floating Create Poll CTA */}
      {showFloatingCreate && (
        <Link
          to="/create"
          aria-label="Create new poll"
          className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-30 inline-flex items-center gap-2 h-11 px-4 rounded-full bg-[#0f294a] hover:bg-[#173b69] text-white text-xs sm:text-sm font-semibold dn-fab dn-focus-ring"
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/15">
            <Plus className="h-3.5 w-3.5" strokeWidth={2.6} />
          </span>
          <span>New poll</span>
        </Link>
      )}
    </div>
  );
}
