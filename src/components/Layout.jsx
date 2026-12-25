import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Users, Home, PlusCircle, Info, User, LogOut } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Layout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleSignOut = async () => {
    try {
      await signOut();
    } finally {
      setIsMobileMenuOpen(false);
      navigate('/login');
    }
  };

  // Navigation items for desktop and mobile
  const navItems = [
    { path: '/', label: 'Feed', icon: Home },
    { path: '/create', label: 'Ask', icon: PlusCircle },
    { path: '/profile', label: 'Profile', icon: User },
    { path: '/about', label: 'About', icon: Info }
  ];

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col">
      {/* Desktop Layout */}
      <div className="hidden lg:flex flex-1 max-w-7xl mx-auto w-full">
        {/* Left Sidebar */}
        <div className="w-60 flex-shrink-0 sticky top-0 h-screen p-4 border-r border-zinc-200/70">
          <div className="flex flex-col h-full">
            <div className="mb-8">
              <Link to="/" className="flex items-center space-x-2">
                <Users className="h-6 w-6 text-[#E14D2A]" />
                <span className="text-xl font-bold text-zinc-900">Decide Nepal</span>
              </Link>
            </div>

            <nav className="flex-1 mb-8">
              <ul className="space-y-2">
                {navItems.map((item) => (
                  <li key={item.path}>
                    <Link
                      to={item.path}
                      className={`flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${
                        location.pathname === item.path
                          ? 'text-[#E14D2A] bg-[#E14D2A]/10'
                          : 'text-zinc-700 hover:bg-zinc-100'
                      }`}
                    >
                      <item.icon className="h-5 w-5" />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="mt-auto space-y-3">
              <Link
                to="/create"
                className="w-full bg-[#E14D2A] hover:bg-[#d04526] text-white px-4 py-3 rounded-lg transition-colors font-medium text-center block"
              >
                Ask a Question
              </Link>

              {user && (
                <button
                  onClick={handleSignOut}
                  className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 rounded-lg border border-zinc-200 text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900 transition-colors text-sm font-medium"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col">
          {children}
        </div>

        {/* Right Sidebar */}
        <div className="w-80 flex-shrink-0 sticky top-0 h-screen p-5 border-l border-zinc-200/70">
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-zinc-900 mb-3">Trending Topics</h2>
              <div className="space-y-2">
                <div className="p-3 bg-white rounded-lg border border-zinc-200/70 hover:bg-zinc-50 transition-colors cursor-pointer">
                  <span className="text-sm font-medium text-zinc-900">Fashion</span>
                </div>
                <div className="p-3 bg-white rounded-lg border border-zinc-200/70 hover:bg-zinc-50 transition-colors cursor-pointer">
                  <span className="text-sm font-medium text-zinc-900">Food & Hangouts</span>
                </div>
                <div className="p-3 bg-white rounded-lg border border-zinc-200/70 hover:bg-zinc-50 transition-colors cursor-pointer">
                  <span className="text-sm font-medium text-zinc-900">Tech</span>
                </div>
              </div>
            </div>

            <div>
              <h2 className="text-lg font-bold text-zinc-900 mb-3">Trending Cities</h2>
              <div className="space-y-2">
                <div className="p-3 bg-white rounded-lg border border-zinc-200/70 hover:bg-zinc-50 transition-colors cursor-pointer flex items-center space-x-2">
                  <span className="text-sm font-medium text-zinc-900">📍 Kathmandu</span>
                </div>
                <div className="p-3 bg-white rounded-lg border border-zinc-200/70 hover:bg-zinc-50 transition-colors cursor-pointer flex items-center space-x-2">
                  <span className="text-sm font-medium text-zinc-900">📍 Chitwan</span>
                </div>
                <div className="p-3 bg-white rounded-lg border border-zinc-200/70 hover:bg-zinc-50 transition-colors cursor-pointer flex items-center space-x-2">
                  <span className="text-sm font-medium text-zinc-900">📍 Pokhara</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-white rounded-lg border border-zinc-200/70">
              <p className="text-sm text-zinc-600">
                Decide Nepal is a mobile-first web app inspired by "Decide With Me" localized for Nepal.
                The app allows users to ask real people for help with everyday decisions and vote on community polls.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Layout */}
      <div className="lg:hidden flex flex-col">
        {/* Mobile Header */}
        <div className="sticky top-0 z-10 backdrop-blur-md bg-white/80 border-b border-zinc-200/70 p-4">
          <div className="flex justify-between items-center">
            <Link to="/" className="flex items-center space-x-2">
              <Users className="h-6 w-6 text-[#E14D2A]" />
              <span className="text-xl font-bold text-zinc-900">Decide Nepal</span>
            </Link>

            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-lg hover:bg-zinc-100"
            >
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>

          {/* Mobile Menu Drawer */}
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

          {/* Category Pills */}
          <div className="mt-3 flex space-x-2 overflow-x-auto pb-1">
            {['All', 'Fashion', 'Food & Hangouts', 'Tech', 'College/Career', 'Everyday'].map((category) => (
              <button
                key={category}
                className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                  location.pathname === '/'
                    ? 'bg-zinc-900 text-white shadow-md'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile Content */}
        <div className="flex-1">
          {children}
        </div>

        {/* Mobile Bottom Navigation */}
        <div className="sticky bottom-0 bg-white border-t border-zinc-200/70 p-3">
          <div className="flex justify-around">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`flex flex-col items-center space-y-1 px-3 py-2 rounded-lg transition-colors ${
                  location.pathname === item.path
                    ? 'text-[#E14D2A]'
                    : 'text-zinc-600'
                }`}
              >
                <item.icon className="h-5 w-5" />
                <span className="text-xs">{item.label}</span>
                {location.pathname === item.path && (
                  <div className="w-1 h-1 bg-[#E14D2A] rounded-full mt-1"></div>
                )}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
