import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, User, Eye, EyeOff, ArrowRight, Sparkles, CheckCircle2, Users } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';

export default function AuthPage({ defaultMode = 'login' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [mode, setMode] = useState(location.pathname === '/signup' ? 'signup' : defaultMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    if (user) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      if (mode === 'login') {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password
        });
        if (signInError) throw signInError;
        navigate('/', { replace: true });
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName.trim() }
          }
        });
        if (signUpError) throw signUpError;

        if (data?.user) {
          await supabase.from('profiles').upsert({
            id: data.user.id,
            full_name: fullName.trim() || null,
            updated_at: new Date().toISOString()
          });
        }

        if (data?.session) {
          navigate('/', { replace: true });
        } else {
          setMessage('Account created! Check your email to confirm, then sign in.');
          setMode('login');
        }
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col lg:flex-row">
      {/* Left Brand Showcase Panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-zinc-900 text-white p-12 flex-col justify-between">
        {/* Ambient Animated Blobs */}
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#E14D2A]/40 blur-3xl animate-blob" />
        <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full bg-orange-500/20 blur-3xl animate-blob" style={{ animationDelay: '3s' }} />

        <div className="relative z-10 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#E14D2A] flex items-center justify-center shadow-lg shadow-[#E14D2A]/30">
            <Users className="h-5 w-5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight">Decide Nepal</span>
        </div>

        {/* Floating Interactive-Style Poll Preview Cards */}
        <div className="relative z-10 my-auto space-y-6 max-w-md mx-auto w-full">
          <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-5 shadow-2xl animate-float-slow">
            <div className="flex items-center justify-between mb-3">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#E14D2A]/30 text-orange-100">
                Fashion · Kathmandu
              </span>
              <span className="text-xs text-zinc-300">Live • 47 votes</span>
            </div>
            <p className="font-semibold text-base mb-3">Which outfit for a wedding reception?</p>
            <div className="space-y-2">
              <div className="bg-white/10 rounded-lg p-2 relative overflow-hidden">
                <div className="absolute inset-y-0 left-0 bg-[#E14D2A]/40 rounded-lg" style={{ width: '62%' }} />
                <div className="relative flex justify-between text-xs font-medium">
                  <span>Emerald Green Lehenga</span>
                  <span>62%</span>
                </div>
              </div>
              <div className="bg-white/10 rounded-lg p-2 relative overflow-hidden">
                <div className="absolute inset-y-0 left-0 bg-white/20 rounded-lg" style={{ width: '38%' }} />
                <div className="relative flex justify-between text-xs font-medium">
                  <span>Classic Red Saree</span>
                  <span>38%</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4 shadow-2xl ml-10 animate-float-delayed">
            <div className="flex items-center gap-2 text-xs text-orange-200 mb-1">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Real-time community picks</span>
            </div>
            <p className="text-sm font-medium text-zinc-100">
              “Momo & Thukpa vs Wood-fired Pizza in Pokhara?”
            </p>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-6 text-xs text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-[#E14D2A]" />
            Side-by-side image polls
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-[#E14D2A]" />
            Live vote updates
          </span>
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="flex-1 flex flex-col justify-center items-center p-6 sm:p-10">
        {/* Mobile Brand Header */}
        <div className="flex lg:hidden items-center gap-2 mb-8 animate-fade-up">
          <div className="w-8 h-8 rounded-xl bg-[#E14D2A] flex items-center justify-center">
            <Users className="h-4 w-4 text-white" />
          </div>
          <span className="text-xl font-bold text-zinc-900">Decide Nepal</span>
        </div>

        <div className="w-full max-w-md bg-white rounded-3xl border border-zinc-200/80 shadow-xl shadow-zinc-200/40 p-7 sm:p-8 animate-fade-up">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h1>
            <p className="text-sm text-zinc-500 mt-1">
              {mode === 'login'
                ? 'Sign in to vote, comment, and ask the community.'
                : 'Join thousands making everyday decisions together.'}
            </p>
          </div>

          {/* Smooth Mode Toggle */}
          <div className="relative grid grid-cols-2 bg-zinc-100 p-1 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(null); setMessage(null); }}
              className={`py-2 text-sm font-semibold rounded-lg transition-all duration-200 ${
                mode === 'login'
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode('signup'); setError(null); setMessage(null); }}
              className={`py-2 text-sm font-semibold rounded-lg transition-all duration-200 ${
                mode === 'signup'
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              Sign Up
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-medium">
              {error}
            </div>
          )}

          {message && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-xl text-xs font-medium">
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div className="animate-fade-up">
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Sanchita Kafle"
                    required
                    className="w-full pl-10 pr-3 py-2.5 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-sm transition-colors focus:ring-2 focus:ring-[#E14D2A] focus:border-transparent outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full pl-10 pr-3 py-2.5 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-sm transition-colors focus:ring-2 focus:ring-[#E14D2A] focus:border-transparent outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  minLength={6}
                  required
                  className="w-full pl-10 pr-10 py-2.5 bg-zinc-50 focus:bg-white border border-zinc-200 rounded-xl text-sm transition-colors focus:ring-2 focus:ring-[#E14D2A] focus:border-transparent outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="group w-full py-3 bg-[#E14D2A] hover:bg-[#d04526] active:scale-[0.99] text-white font-semibold rounded-xl text-sm transition-all flex items-center justify-center gap-2 shadow-md shadow-[#E14D2A]/20 disabled:opacity-70"
            >
              <span>
                {loading
                  ? mode === 'login' ? 'Signing in...' : 'Creating account...'
                  : mode === 'login' ? 'Sign In' : 'Create Account'}
              </span>
              {!loading && <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />}
            </button>
          </form>
        </div>

        <p className="text-xs text-zinc-400 mt-6 animate-fade-up">
          Decide Nepal · Community polling built for everyday decisions
        </p>
      </div>
    </div>
  );
}
