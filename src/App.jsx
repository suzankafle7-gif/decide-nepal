import AdminModeration from './pages/AdminModeration';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import SupabaseConfigFallback from './components/SupabaseConfigFallback';
import { isSupabaseConfigured } from './lib/supabaseClient';
import Home from './pages/Home';
import CreatePoll from './pages/CreatePoll';
import EditPoll from './pages/EditPoll';
import PollDetail from './pages/PollDetail';
import PostDetail from './pages/PostDetail';
import Discover from './pages/Discover';
import Communities from './pages/Communities';
import CommunityDetail from './pages/CommunityDetail';
import AuthPage from './pages/AuthPage';
import Profile from './pages/Profile';
import PublicProfile from './pages/PublicProfile';
import Settings from './pages/Settings';
import Notifications from './pages/Notifications';
import About from './pages/About';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';
import Guidelines from './pages/Guidelines';
import NotFound from './pages/NotFound';

export default function App() {
  if (!isSupabaseConfigured) {
    return <SupabaseConfigFallback />;
  }

  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<AuthPage defaultMode="login" />} />
          <Route path="/signup" element={<AuthPage defaultMode="signup" />} />

          {/* Public to browse so shared links don't hit a login wall */}
          <Route path="/" element={<Home />} />
          <Route path="/explore" element={<Home mode="explore" />} />
          <Route path="/discover" element={<Discover />} />
          <Route path="/communities" element={<Communities />} />
          <Route path="/communities/:slug" element={<CommunityDetail />} />
          <Route path="/poll/:id" element={<PollDetail />} />
          <Route path="/post/:id" element={<PostDetail />} />
          <Route path="/profile/:userId" element={<PublicProfile />} />
          <Route path="/about" element={<About />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/guidelines" element={<Guidelines />} />

          {/* Protected routes requiring sign-in */}
          <Route path="/create" element={<ProtectedRoute><CreatePoll /></ProtectedRoute>} />
          <Route path="/edit/:id" element={<ProtectedRoute><EditPoll /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />

          <Route path="/admin" element={<AdminModeration />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
