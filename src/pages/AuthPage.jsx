import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Mail, Lock, User } from 'lucide-react';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
  const navigate = useNavigate();
  const { user, signIn, signUp, signInWithGoogle } = useAuth();

  const [mode, setMode] = useState('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    if (user) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setGoogleLoading(true);
    try {
      const { error } = await signInWithGoogle(`${window.location.origin}/`);
      if (error) {
        setErrorMsg(error.message || 'Could not start Google sign-in.');
        setGoogleLoading(false);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Could not start Google sign-in.');
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    if (!email.trim() || !password) {
      setErrorMsg('Please enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const { error } = await signIn(email.trim(), password);
        if (error) throw error;
        navigate('/', { replace: true });
      } else {
        const { data, error } = await signUp(email.trim(), password, {
          full_name: fullName.trim() || undefined,
        });
        if (error) throw error;
        if (data?.session) {
          navigate('/', { replace: true });
        } else {
          setInfoMsg('Check your email to confirm your account, then sign in.');
        }
      }
    } catch (err) {
      setErrorMsg(err.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout>
      <div className="min-h-screen bg-white">
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-zinc-200 px-4 py-3 flex items-center gap-3">
          <Link
            to="/"
            className="p-1.5 -ml-1.5 rounded-full text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
            aria-label="Back to home"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <h1 className="text-[17px] font-bold text-zinc-900">
            {mode === 'login' ? 'Sign in' : 'Create account'}
          </h1>
        </div>

        <div className="max-w-sm mx-auto px-4 py-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-zinc-900">
              {mode === 'login' ? 'Welcome back to Decide Nepal' : 'Join Decide Nepal'}
            </h2>
            <p className="text-sm text-zinc-500 mt-1">
              {mode === 'login'
                ? 'Sign in to create polls, vote, and join discussions.'
                : 'Create an account to start asking Nepal what it thinks.'}
            </p>
          </div>

          {/* Continue with Google */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={googleLoading || submitting}
            className="w-full flex items-center justify-center gap-2.5 bg-white hover:bg-zinc-50 text-zinc-800 text-sm font-semibold py-2.5 px-4 rounded-full border border-zinc-300 disabled:opacity-50 transition-colors"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
              />
            </svg>
            {googleLoading ? 'Redirecting to Google...' : 'Continue with Google'}
          </button>

          <div className="my-5 flex items-center gap-3">
            <div className="flex-1 h-px bg-zinc-200" />
            <span className="text-xs font-medium text-zinc-400 uppercase">or</span>
            <div className="flex-1 h-px bg-zinc-200" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-xs font-semibold text-zinc-700 mb-1.5"
                >
                  Full name
                </label>
                <div className="relative">
                  <User className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your name"
                    className="w-full text-sm bg-white border border-zinc-200 rounded-xl pl-9 pr-3.5 py-2.5 focus:border-[#0f294a] focus:outline-none transition-colors"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold text-zinc-700 mb-1.5"
              >
                Email
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full text-sm bg-white border border-zinc-200 rounded-xl pl-9 pr-3.5 py-2.5 focus:border-[#0f294a] focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-semibold text-zinc-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  className="w-full text-sm bg-white border border-zinc-200 rounded-xl pl-9 pr-3.5 py-2.5 focus:border-[#0f294a] focus:outline-none transition-colors"
                />
              </div>
            </div>

            {errorMsg && <p className="text-xs text-red-600">{errorMsg}</p>}
            {infoMsg && <p className="text-xs text-emerald-600">{infoMsg}</p>}

            <button
              type="submit"
              disabled={submitting || googleLoading}
              className="w-full bg-[#0f294a] hover:bg-[#0a1d36] text-white text-sm font-semibold py-2.5 rounded-full disabled:opacity-45 transition-colors"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign in'
                : 'Create account'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-zinc-500">
            {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}{' '}
            <button
              type="button"
              onClick={() => {
                setMode((prev) => (prev === 'login' ? 'signup' : 'login'));
                setErrorMsg('');
                setInfoMsg('');
              }}
              className="font-semibold text-[#0f294a] hover:underline"
            >
              {mode === 'login' ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </div>
      </div>
    </Layout>
  );
}
