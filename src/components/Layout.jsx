import NotificationsBell from './NotificationsBell';
import WhoToFollow from './WhoToFollow';
import ThemeToggle from './ThemeToggle';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  Home,
  Compass,
  Users,
  Globe2,
  Plus,
  Bell,
  Info,
  User,
  Settings,
  LogOut,
  BarChart3,
  TrendingUp,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabaseClient';
import { slugifyCommunity } from '../lib/communities';

export default function Layout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [stats, setStats] = useState({ totalPolls: 0, totalVotes: 0 });
  const [topTopics, setTopTopics] = useState([]);
  const [popularPolls, setPopularPolls] = useState([]);
  const [popularCommunities, setPopularCommunities] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const loadSidebarData = async () => {
      const { data, error } = await supabase
        .from('polls_with_meta')
        .select('id, question, category, city, vote_count')
        .order('vote_count', { ascending: false })
        .limit(60);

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
        .map(([name, count]) => ({ name, count, slug: slugifyCommunity(name) }));

      const topCities = Object.entries(cityMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 2)
        .map(([name, count]) => ({
          name,
          count,
          slug: `city-${slugifyCommunity(name)}`,
          kind: 'city',
        }));

      const communities = [
        ...sortedTopics.slice(0, 2).map((t) => ({ ...t, kind: 'topic' })),
        ...topCities,
      ];

      setStats({ totalPolls, totalVotes });
      setTopTopics(sortedTopics);
      setPopularPolls(data.slice(0, 3));
      setPopularCommunities(communities);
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
    { path: '/', label: 'Home', icon: Home },
    { path: '/explore', label: 'Explore', icon: Compass },
    { path: '/discover', label: 'Discover', icon: Users },
    { path: '/communities', label: 'Communities', icon: Globe2 },
    {
      path: '/notifications',
      label: 'Notifications',
      icon: Bell,
      badge: unreadNotifications,
    },
    { path: '/profile', label: 'Profile', icon: User },
    { path: '/settings', label: 'Settings', icon: Settings },
  ];

  const mobileBottomNavItems = [
    { path: '/', label: 'Home', icon: Home },
    { path: '/explore', label: 'Explore', icon: Compass },
    { path: '/communities', label: 'Hubs', icon: Globe2 },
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
    if (itemPath === '/communities') {
      return (
        location.pathname === '/communities' ||
        location.pathname.startsWith('/communities/')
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
    <div className="min-h-screen bg-white dark:bg-[#0A1120] text-[#101F3A] dark:text-[#F1F5FB] flex flex-col overflow-x-clip">
      {/* Dedicated Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-20 dn-midnight-surface border-b border-white/10 px-3 h-14 flex items-center justify-between gap-2">
        <Link
          to="/"
          className="min-h-[44px] inline-flex items-center gap-2 px-1 rounded-lg dn-focus-ring"
        >
          <span className="h-7 w-7 rounded-lg bg-white/10 border border-white/15 inline-flex items-center justify-center font-display text-xs font-extrabold text-white">
            D<span className="text-[#E33B55]">.</span>
          </span>
          <span className="font-display text-[16px] font-extrabold tracking-tight text-white">
            Decide Nepal
          </span>
        </Link>

        <div className="flex items-center gap-0.5">
          <ThemeToggle variant="icon" />
          <NotificationsBell />
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="h-11 w-11 inline-flex items-center justify-center rounded-full text-slate-200 hover:text-white hover:bg-white/10 transition-colors dn-focus-ring"
            aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Slide-Down Navigation Drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121D33] px-3 py-3 space-y-1.5 shadow-md">
          <div className="px-2 pb-2">
            <ThemeToggle variant="segmented" />
          </div>
          {[
            { path: '/', label: 'Home', icon: Home },
            { path: '/explore', label: 'Explore Polls', icon: Compass },
            { path: '/discover', label: 'Discover People', icon: Users },
            { path: '/communities', label: 'Communities', icon: Globe2 },
            { path: '/profile', label: 'Profile', icon: User },
            { path: '/settings', label: 'Settings', icon: Settings },
            { path: '/about', label: 'About Decide Nepal', icon: Info },
          ].map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setIsMobileMenuOpen(false)}
              className="min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold text-[#101F3A] dark:text-slate-100 hover:bg-[#F2F4F8] dark:hover:bg-[#192845] dn-focus-ring"
            >
              <item.icon className="h-4 w-4 text-[#526FF0]" />
              <span>{item.label}</span>
            </Link>
          ))}
          {user && (
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold text-[#E33B55] hover:bg-rose-50 dark:hover:bg-rose-950/40 dn-focus-ring"
            >
              <LogOut className="h-4 w-4" />
              <span>Log out</span>
            </button>
          )}
        </div>
      )}

      {/* Three-Column X-Style Shell — mounts {children} ONCE */}
      <div className="flex-1 flex flex-col lg:flex-row lg:justify-center max-w-[1220px] mx-auto w-full">
        {/* LEFT SIDEBAR */}
        <aside className="hidden lg:flex w-64 flex-shrink-0 sticky top-0 h-screen px-4 py-5 flex-col bg-white dark:bg-[#0A1120]">
          <div className="px-2 mb-5 flex items-start justify-between gap-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 px-1 py-1 rounded-xl dn-focus-ring"
            >
              <span className="h-9 w-9 rounded-xl dn-midnight-surface inline-flex items-center justify-center font-display text-sm font-extrabold tracking-tight shrink-0">
                D<span className="text-[#E33B55]">.</span>
              </span>
              <div className="leading-tight">
                <span className="block font-display text-[17px] font-extrabold tracking-tight text-[#101F3A] dark:text-white">
                  Decide Nepal
                </span>
                <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Every opinion matters.
                </span>
              </div>
            </Link>
            <NotificationsBell />
          </div>

          <nav className="flex-1 overflow-y-auto" aria-label="Primary navigation">
            <ul className="space-y-1">
              {desktopNavItems.map((item) => {
                const active = isPathActive(item.path);
                return (
                  <li key={item.path}>
                    <Link
                      to={item.path}
                      className={`min-h-[44px] flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-[14.5px] transition-colors dn-focus-ring ${
                        active
                          ? 'bg-[#101F3A] dark:bg-[#526FF0] font-bold text-white shadow-xs'
                          : 'font-medium text-slate-600 dark:text-slate-300 hover:bg-[#F2F4F8] dark:hover:bg-[#192845] hover:text-[#101F3A] dark:hover:text-white'
                      }`}
                    >
                      <span className="inline-flex items-center gap-3 min-w-0">
                        <item.icon
                          className={`h-[19px] w-[19px] shrink-0 ${
                            active ? 'text-[#8EA2FF] dark:text-white' : ''
                          }`}
                          strokeWidth={active ? 2.4 : 1.85}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge > 0 && (
                        <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#E33B55] text-white text-[11px] font-bold inline-flex items-center justify-center dn-tabular">
                          {item.badge > 9 ? '9+' : item.badge}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <Link to="/create" className="mt-6 w-full dn-btn-coral text-[14px]">
              <Plus className="h-4 w-4" strokeWidth={2.5} />
              <span>Create Poll</span>
            </Link>
          </nav>

          {/* Compact Footer Row: Session Control + Theme Icon Toggle */}
          <div className="pt-3.5 mt-3 border-t border-slate-200/80 dark:border-slate-800 flex items-center gap-2">
            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="flex-1 min-w-0 min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-[#E33B55] transition-colors dn-focus-ring"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                <span className="truncate">Log out</span>
              </button>
            ) : (
              <Link
                to="/login"
                className="flex-1 min-h-[44px] inline-flex items-center justify-center px-3 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-[#F2F4F8] dark:bg-[#192845] hover:bg-slate-200/70 dark:hover:bg-[#223459] text-xs font-semibold text-[#101F3A] dark:text-white transition-colors dn-focus-ring"
              >
                Sign in
              </Link>
            )}
            <ThemeToggle variant="icon" tone="surface" />
          </div>
        </aside>

        {/* CENTER FEED COLUMN — Flat X-Style Surface Framed by 1px Hairlines */}
        <main
          key={location.pathname}
          className="dn-page-enter flex-1 min-w-0 lg:max-w-[640px] lg:border-x border-slate-200/85 dark:border-slate-800/90 pb-28 lg:pb-24 bg-white dark:bg-[#0A1120]"
        >
          {children}
        </main>

        {/* RIGHT SIDEBAR */}
        <aside className="hidden xl:block w-80 flex-shrink-0 sticky top-0 h-screen px-4 py-5 overflow-y-auto space-y-4 bg-white dark:bg-[#0A1120]">
          {/* Popular Polls */}
          <section className="dn-rail-card">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5 text-[#E33B55]" />
                <span>Popular Polls</span>
              </h2>
              <Link
                to="/explore"
                className="text-xs font-semibold text-[#526FF0] hover:underline dn-focus-ring rounded"
              >
                Explore
              </Link>
            </div>
            <div className="space-y-2.5">
              {popularPolls.length === 0 ? (
                <p className="text-xs text-slate-500 py-1">Loading popular polls...</p>
              ) : (
                (() => {
                  const maxPopularVotes = Math.max(
                    1,
                    ...popularPolls.map((p) => p.vote_count || 0)
                  );
                  return popularPolls.map((poll, idx) => {
                    const sharePct = Math.max(
                      12,
                      Math.round(((poll.vote_count || 0) / maxPopularVotes) * 100)
                    );
                    return (
                      <Link
                        key={poll.id}
                        to={`/poll/${poll.id}`}
                        className="block p-2.5 -mx-1.5 rounded-xl hover:bg-white dark:hover:bg-[#192845] transition-colors group dn-focus-ring"
                      >
                        <div className="flex items-start gap-2.5">
                          <span
                            className={`mt-0.5 h-5 w-5 shrink-0 rounded-md text-[11px] font-bold dn-tabular inline-flex items-center justify-center ${
                              idx === 0
                                ? 'bg-[#101F3A] text-white dark:bg-[#526FF0]'
                                : 'bg-slate-200/80 dark:bg-slate-700/80 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-[13px] font-semibold text-[#101F3A] dark:text-slate-100 group-hover:text-[#526FF0] line-clamp-2 leading-snug">
                              {poll.question}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 dn-tabular flex items-center gap-1.5">
                              <BarChart3 className="h-3 w-3 text-[#526FF0] shrink-0" />
                              <span>{poll.vote_count || 0} votes</span>
                              {poll.category && (
                                <>
                                  <span>·</span>
                                  <span className="truncate">{poll.category}</span>
                                </>
                              )}
                            </p>
                            <div
                              aria-hidden="true"
                              className="mt-2 h-[3px] w-full rounded-full bg-slate-200/80 dark:bg-slate-700/70 overflow-hidden"
                            >
                              <div
                                className={`h-full rounded-full ${
                                  idx === 0
                                    ? 'bg-[#526FF0]'
                                    : idx === 1
                                    ? 'bg-[#E33B55]/80'
                                    : 'bg-slate-400 dark:bg-slate-500'
                                }`}
                                style={{ width: `${sharePct}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </Link>
                    );
                  });
                })()
              )}
            </div>
          </section>

          {/* Trending Topics */}
          <section className="dn-rail-card">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
              Trending Topics
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {(topTopics.length > 0
                ? topTopics
                : [
                    { name: 'Civic & Policy', count: 0, slug: 'civic-and-policy' },
                    { name: 'Tech & IT', count: 0, slug: 'tech-and-it' },
                    { name: 'Food', count: 0, slug: 'food' },
                  ]
              ).map((topic, idx) => {
                const dotColors = [
                  'bg-[#E33B55]',
                  'bg-[#526FF0]',
                  'bg-emerald-500',
                  'bg-amber-500',
                ];
                return (
                  <Link
                    key={topic.name}
                    to={`/?category=${encodeURIComponent(topic.name)}`}
                    className="min-h-[36px] px-3 py-1.5 rounded-full bg-white dark:bg-[#192845] border border-slate-200/80 dark:border-slate-700/70 hover:border-[#526FF0]/50 hover:bg-[#526FF0]/[0.06] text-xs font-semibold text-[#101F3A] dark:text-slate-100 hover:text-[#526FF0] inline-flex items-center gap-1.5 transition-colors dn-focus-ring"
                  >
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                        dotColors[idx % dotColors.length]
                      }`}
                    />
                    <span>{topic.name}</span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 dn-tabular">
                      {topic.count}
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Suggested People */}
          <WhoToFollow />

          {/* Popular Communities */}
          <section className="dn-rail-card">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Popular Communities
              </h2>
              <Link
                to="/communities"
                className="text-xs font-semibold text-[#526FF0] hover:underline dn-focus-ring rounded"
              >
                See all
              </Link>
            </div>
            <div className="space-y-1">
              {popularCommunities.map((comm) => (
                <Link
                  key={comm.slug}
                  to={`/communities/${comm.slug}`}
                  className="min-h-[44px] flex items-center justify-between px-2.5 py-2 -mx-1.5 rounded-xl hover:bg-white dark:hover:bg-[#192845] transition-colors group dn-focus-ring"
                >
                  <span className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-[#101F3A] dark:text-slate-100 group-hover:text-[#526FF0] truncate">
                    <Globe2 className="h-3.5 w-3.5 text-[#526FF0] shrink-0" />
                    <span className="truncate">{comm.name}</span>
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 dn-tabular shrink-0 ml-2">
                    {comm.count} {comm.count === 1 ? 'poll' : 'polls'}
                  </span>
                </Link>
              ))}
            </div>
          </section>

          {/* Brand Footer */}
          <footer className="rounded-2xl dn-midnight-surface p-4 text-[12px] text-slate-300 space-y-2 leading-relaxed border border-white/10">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#8EA2FF]">
              Discover · Vote · Discuss · Decide
            </p>
            <p className="dn-tabular text-white text-sm font-bold">
              <span>{stats.totalPolls}</span> polls · <span>{stats.totalVotes}</span> votes
            </p>
            <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-[11px] text-slate-300/80 pt-1">
              <Link to="/about" className="hover:text-white hover:underline dn-focus-ring rounded">
                About
              </Link>
              <span>·</span>
              <Link to="/privacy" className="hover:text-white hover:underline dn-focus-ring rounded">
                Privacy
              </Link>
              <span>·</span>
              <Link to="/terms" className="hover:text-white hover:underline dn-focus-ring rounded">
                Terms
              </Link>
              <span>·</span>
              <Link to="/guidelines" className="hover:text-white hover:underline dn-focus-ring rounded">
                Guidelines
              </Link>
              <span>·</span>
              <span>© {new Date().getFullYear()} Decide Nepal</span>
            </div>
          </footer>
        </aside>
      </div>

      {/* Dedicated Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden sticky bottom-0 z-20 dn-frosted border-t border-slate-200/90 dark:border-slate-800 px-1 pt-1 pb-[max(0.375rem,env(safe-area-inset-bottom))] grid grid-cols-5"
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
                active
                  ? 'text-[#101F3A] dark:text-white'
                  : 'text-slate-500 dark:text-slate-400 hover:text-[#101F3A] dark:hover:text-white'
              }`}
            >
              <span className="relative">
                <item.icon
                  className={`h-5 w-5 ${active ? 'text-[#526FF0]' : ''}`}
                  strokeWidth={active ? 2.4 : 1.8}
                />
                {item.badge > 0 && (
                  <span className="absolute -right-2 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#E33B55] px-1 text-[9px] font-bold text-white dn-tabular">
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
                  className="absolute top-0.5 left-1/2 -translate-x-1/2 h-0.5 w-6 rounded-full bg-[#526FF0]"
                />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Coral Floating Create Poll CTA */}
      {showFloatingCreate && (
        <Link
          to="/create"
          title="Create a new poll"
          aria-label="Create a new poll"
          className="fixed z-30 inline-flex items-center gap-2 min-h-[44px] h-11 px-4 rounded-full text-white text-xs sm:text-sm font-semibold dn-fab dn-focus-ring"
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20">
            <Plus className="h-3.5 w-3.5" strokeWidth={2.6} />
          </span>
          <span>New poll</span>
        </Link>
      )}
    </div>
  );
}
