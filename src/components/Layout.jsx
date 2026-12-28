import NotificationsBell from './NotificationsBell';
import WhoToFollow from './WhoToFollow';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  Home,
  Compass,
  Users,
  PlusSquare,
  Plus,
  Bell,
  Info,
  User,
  Settings,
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
  const [unreadNotifications, setUnreadNotifications] = useState(0);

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

  useEffect(() => {
    if (!user?.id) {
      setUnreadNotifications(0);
      return;
    }

    let cancelled = false;
    const loadUnreadCount = async () => {
      const { count, error } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('is_read', false);

      if (!cancelled && !error) {
        setUnreadNotifications(count ?? 0);
      }
    };

    loadUnreadCount();
    return () => {
      cancelled = true;
    };
  }, [user?.id, location.pathname]);

  const handleSignOut = async () => {
    try {
      await signOut();
    } finally {
      setIsMobileMenuOpen(false);
      navigate('/login');
    }
  };

  const desktopNavItems = [
    { path: '/', label: 'Feed', icon: Home },
    { path: '/explore', label: 'Explore', icon: Compass },
    { path: '/discover', label: 'Discover', icon: Users },
    { path: '/create', label: 'Create', icon: PlusSquare },
    {
      path: '/notifications',
      label: 'Notifications',
      icon: Bell,
      badge: unreadNotifications,
    },
    { path: '/profile', label: 'Profile', icon: User },
    { path: '/settings', label: 'Settings', icon: Settings },
    { path: '/about', label: 'About', icon: Info },
  ];

  const mobileBottomNavItems = [
    { path: '/', label: 'Feed', icon: Home },
    { path: '/explore', label: 'Explore', icon: Compass },
    { path: '/create', label: 'Create', icon: PlusSquare },
    {
      path: '/notifications',
      label: 'Alerts',
      icon: Bell,
      badge: unreadNotifications,
    },
    { path: '/profile', label: 'Profile', icon: User },
  ];

  const isPathActive = (itemPath) => {
    if (itemPath === '/') return location.pathname === '/';
    if (itemPath === '/profile') {
      return (
        location.pathname === '/profile' ||
        location.pathname.startsWith('/profile/')
      );
    }
    return location.pathname === itemPath;
  };

  const showFloatingCreate =
    location.pathname !== '/create' &&
    location.pathname !== '/login' &&
    location.pathname !== '/signup' &&
    location.pathname !== '/settings' &&
    !location.pathname.startsWith('/edit/');

  return (
    <div className="min-h-screen bg-white text-zinc-900 flex flex-col overflow-x-clip">
      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-20 dn-frosted border-b border-zinc-200/80 px-3 h-14 flex items-center justify-between gap-2">
        <Link
          to="/"
          className="min-h-[44px] inline-flex items-center px-1.5 text-base font-extrabold tracking-tight text-[#0f294a] rounded-lg dn-focus-ring"
        >
          Decide<span className="text-[#b91c3c]">.</span>np
        </Link>

        <div className="flex items-center gap-1">
          <NotificationsBell />
          {user && (
            <Link
              to="/settings"
              aria-label="Settings"
              className="h-11 w-11 inline-flex items-center justify-center rounded-full text-zinc-700 hover:text-[#0f294a] hover:bg-zinc-100 transition-colors dn-focus-ring"
            >
              <Settings className="h-5 w-5" />
            </Link>
          )}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="h-11 w-11 inline-flex items-center justify-center rounded-full text-zinc-700 hover:bg-zinc-100 transition-colors dn-focus-ring"
            aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {isMobileMenuOpen && (
        <div className="lg:hidden border-b border-zinc-200/80 bg-white px-3 py-2 space-y-1 shadow-sm">
          <Link
            to="/"
            onClick={() => setIsMobileMenuOpen(false)}
            className="min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-zinc-800 hover:bg-zinc-50 dn-focus-ring"
          >
            <Home className="h-4 w-4 text-[#0f294a]" />
            <span>Feed</span>
          </Link>
          <Link
            to="/explore"
            onClick={() => setIsMobileMenuOpen(false)}
            className="min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-zinc-800 hover:bg-zinc-50 dn-focus-ring"
          >
            <Compass className="h-4 w-4 text-[#0f294a]" />
            <span>Explore Polls</span>
          </Link>
          <Link
            to="/discover"
            onClick={() => setIsMobileMenuOpen(false)}
            className="min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-zinc-800 hover:bg-zinc-50 dn-focus-ring"
          >
            <Users className="h-4 w-4 text-[#0f294a]" />
            <span>Discover People</span>
          </Link>
          <Link
            to="/profile"
            onClick={() => setIsMobileMenuOpen(false)}
            className="min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-zinc-800 hover:bg-zinc-50 dn-focus-ring"
          >
            <User className="h-4 w-4 text-[#0f294a]" />
            <span>Profile</span>
          </Link>
          <Link
            to="/settings"
            onClick={() => setIsMobileMenuOpen(false)}
            className="min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-zinc-800 hover:bg-zinc-50 dn-focus-ring"
          >
            <Settings className="h-4 w-4 text-[#0f294a]" />
            <span>Settings</span>
          </Link>
          <Link
            to="/about"
            onClick={() => setIsMobileMenuOpen(false)}
            className="min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-zinc-800 hover:bg-zinc-50 dn-focus-ring"
          >
            <Info className="h-4 w-4 text-[#0f294a]" />
            <span>About</span>
          </Link>
          {user && (
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 dn-focus-ring"
            >
              <LogOut className="h-4 w-4" />
              <span>Log out</span>
            </button>
          )}
        </div>
      )}

      {/* Responsive Shell — mounts {children} ONCE across mobile & desktop */}
      <div className="flex-1 flex flex-col lg:flex-row max-w-6xl mx-auto w-full">
        {/* Desktop Left Navigation */}
        <aside className="hidden lg:flex w-60 flex-shrink-0 sticky top-0 h-screen px-4 py-5 border-r border-zinc-200/80 flex-col bg-white">
          <div className="px-2 mb-6 flex items-center justify-between gap-2">
            <Link
              to="/"
              className="min-h-[44px] inline-flex items-center gap-2 px-1 rounded-lg dn-focus-ring"
            >
              <span className="text-lg font-extrabold tracking-tight text-[#0f294a]">
                Decide<span className="text-[#b91c3c]">.</span>np
              </span>
            </Link>
            <NotificationsBell />
          </div>

          <nav className="flex-1" aria-label="Primary navigation">
            <ul className="space-y-1">
              {desktopNavItems.map((item) => {
                const active = isPathActive(item.path);
                return (
                  <li key={item.path}>
                    <Link
                      to={item.path}
                      className={`min-h-[44px] flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-full text-[15px] transition-colors dn-focus-ring ${
                        active
                          ? 'bg-[#0f294a]/[0.08] font-bold text-[#0f294a]'
                          : 'font-medium text-zinc-600 hover:bg-zinc-100/80 hover:text-zinc-950'
                      }`}
                    >
                      <span className="inline-flex items-center gap-3.5 min-w-0">
                        <item.icon
                          className="h-[20px] w-[20px] shrink-0"
                          strokeWidth={active ? 2.4 : 1.8}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge > 0 && (
                        <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#b91c3c] text-white text-[11px] font-bold inline-flex items-center justify-center tabular-nums">
                          {item.badge > 9 ? '9+' : item.badge}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <Link
              to="/create"
              className="mt-5 w-full min-h-[44px] bg-[#b91c3c] hover:bg-[#9f1733] active:scale-[0.98] text-white py-2.5 px-4 rounded-full transition-all text-[14px] font-semibold inline-flex items-center justify-center shadow-sm dn-tactile-btn dn-focus-ring"
            >
              Ask a Question
            </Link>
          </nav>

          {user && (
            <button
              type="button"
              onClick={handleSignOut}
              className="mt-auto min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-full text-sm font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors dn-focus-ring"
            >
              <LogOut className="h-4 w-4" />
              <span>Log out</span>
            </button>
          )}
        </aside>

        {/* Single Main Feed Column (extra bottom padding keeps cards clear of mobile nav & floating CTA) */}
        <main className="flex-1 min-w-0 lg:border-r border-zinc-200/80 pb-28 lg:pb-24">
          {children}
        </main>

        {/* Desktop Right Sidebar */}
        <aside className="hidden lg:block w-72 flex-shrink-0 sticky top-0 h-screen px-5 py-5 overflow-y-auto space-y-6 bg-white">
          {/* Who to follow */}
          <WhoToFollow />

          {/* Trending Topics */}
          <section className="pb-5 border-b border-zinc-200/80">
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-3">
              Trending Topics
            </h2>
            <div className="space-y-1">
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
                  className="min-h-[44px] flex items-center justify-between px-2.5 py-2 -mx-2.5 rounded-xl hover:bg-zinc-50 transition-colors group dn-focus-ring"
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
                  className="min-h-[44px] flex items-center justify-between px-2.5 py-2 -mx-2.5 rounded-xl text-[14px] text-zinc-800 hover:bg-zinc-50 hover:text-[#0f294a] transition-colors group dn-focus-ring"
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
              <Link to="/settings" className="hover:text-zinc-800 hover:underline dn-focus-ring rounded">
                Settings
              </Link>
              <span>·</span>
              <span>Decide Nepal © {new Date().getFullYear()}</span>
            </div>
          </footer>
        </aside>
      </div>

      {/* Persistent Mobile Bottom Nav (44px+ hit areas for Feed, Explore, Create, Alerts, Profile) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden sticky bottom-0 z-20 dn-frosted border-t border-zinc-200/80 px-1 pt-1 pb-[max(0.375rem,env(safe-area-inset-bottom))] grid grid-cols-5"
      >
        {mobileBottomNavItems.map((item) => {
          const active = isPathActive(item.path);
          return (
            <Link
              key={item.path}
              to={item.path}
              aria-label={item.label}
              aria-current={active ? 'page' : undefined}
              className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors dn-focus-ring ${
                active ? 'text-[#0f294a]' : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              <span className="relative">
                <item.icon
                  className="h-5 w-5"
                  strokeWidth={active ? 2.4 : 1.8}
                />
                {item.badge > 0 && (
                  <span className="absolute -right-2 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#b91c3c] px-1 text-[9px] font-bold text-white tabular-nums">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                )}
              </span>
              <span className={`text-[10px] leading-tight ${active ? 'font-bold' : 'font-medium'}`}>
                {item.label}
              </span>
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0.5 left-1/2 -translate-x-1/2 h-0.5 w-6 rounded-full bg-[#0f294a]"
                />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Restrained Floating Create Poll CTA (positioned above mobile bottom nav & safe-area inset; beneath z-50 modals) */}
      {showFloatingCreate && (
        <Link
          to="/create"
          title="Create a new poll"
          aria-label="Create a new poll"
          className="fixed z-30 inline-flex items-center gap-2 min-h-[44px] h-11 px-4 rounded-full bg-[#0f294a] hover:bg-[#173b69] text-white text-xs sm:text-sm font-semibold dn-fab dn-focus-ring"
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
