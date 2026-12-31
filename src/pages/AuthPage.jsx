import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Mail, Lock, User, KeyRound } from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Divider } from '@astryxdesign/core/Divider';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import Layout from '../components/Layout';
import DecideNepalLogo from '../components/DecideNepalLogo';
import HairlineDecideMark from '../components/HairlineDecideMark';
import { useAuth } from '../context/AuthContext';
import {
  generateGoogleNonce,
  loadGoogleIdentityScript,
} from '../lib/googleIdentity';
import {
  readStoredUiPrefs,
  resolveEffectiveTheme,
  UI_PREFS_CHANGED_EVENT,
} from '../lib/uiPreferences';

const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

export default function AuthPage({ defaultMode = 'login' }) {
  const navigate = useNavigate();
  const {
    user,
    signIn,
    signUp,
    signInWithGoogle,
    signInWithGoogleIdToken,
    resetPasswordForEmail,
    verifyRecoveryOtp,
    updatePassword,
  } = useAuth();

  // Modes: 'login' | 'signup' | 'forgot' | 'verify-code' | 'new-password'
  const [mode, setMode] = useState(defaultMode);

  useEffect(() => {
    setMode(defaultMode);
  }, [defaultMode]);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [gisReady, setGisReady] = useState(false);
  const [gisFallback, setGisFallback] = useState(!GOOGLE_CLIENT_ID);
  const [gisAttempt, setGisAttempt] = useState(0);
  const [resolvedTheme, setResolvedTheme] = useState(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    }
    return resolveEffectiveTheme(readStoredUiPrefs().theme);
  });

  const googleBtnContainerRef = useRef(null);
  const rawNonceRef = useRef('');

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const syncTheme = () => {
      const isDark = document.documentElement.classList.contains('dark');
      setResolvedTheme(isDark ? 'dark' : 'light');
    };

    syncTheme();
    window.addEventListener(UI_PREFS_CHANGED_EVENT, syncTheme);

    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    });

    return () => {
      window.removeEventListener(UI_PREFS_CHANGED_EVENT, syncTheme);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (user && (mode === 'login' || mode === 'signup')) {
      navigate('/', { replace: true });
    }
  }, [user, mode, navigate]);

  const handleGoogleCredential = useCallback(
    async (response) => {
      const credential = response?.credential;
      const rawNonce = rawNonceRef.current;

      if (!credential) {
        setErrorMsg('Google did not return a valid sign-in credential. Please try again.');
        setGisAttempt((n) => n + 1);
        return;
      }

      setErrorMsg('');
      setInfoMsg('');
      setGoogleLoading(true);
      try {
        const { error } = await signInWithGoogleIdToken(credential, rawNonce);
        if (error) {
          throw error;
        }
        navigate('/', { replace: true });
      } catch (err) {
        setErrorMsg(
          err?.message || 'Could not complete Google sign-in. Please try again.'
        );
        setGoogleLoading(false);
        // Generate a fresh nonce before the next attempt
        setGisAttempt((n) => n + 1);
      }
    },
    [signInWithGoogleIdToken, navigate]
  );

  // Initialize Google Identity Services button when VITE_GOOGLE_CLIENT_ID is configured
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || (mode !== 'login' && mode !== 'signup')) {
      return;
    }

    let cancelled = false;
    setGisReady(false);
    setGisFallback(false);

    const setupGis = async () => {
      try {
        const [{ rawNonce, hashedNonce }, googleAccountsId] = await Promise.all([
          generateGoogleNonce(),
          loadGoogleIdentityScript(),
        ]);

        if (cancelled || !googleBtnContainerRef.current) return;

        rawNonceRef.current = rawNonce;

        googleAccountsId.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: handleGoogleCredential,
          nonce: hashedNonce,
          auto_select: false,
          cancel_on_tap_outside: true,
          context: mode === 'signup' ? 'signup' : 'signin',
          itp_support: true,
        });

        const container = googleBtnContainerRef.current;
        container.innerHTML = '';

        const containerWidth = Math.max(
          240,
          Math.min(360, Math.floor(container.clientWidth || 320))
        );

        googleAccountsId.renderButton(container, {
          type: 'standard',
          theme: resolvedTheme === 'dark' ? 'filled_black' : 'outline',
          size: 'large',
          shape: 'pill',
          text: mode === 'signup' ? 'signup_with' : 'continue_with',
          logo_alignment: 'center',
          width: containerWidth,
        });

        const gisIframe = container.querySelector('iframe');
        if (gisIframe && resolvedTheme === 'dark') {
          gisIframe.style.colorScheme = 'light';
        }

        if (!cancelled) {
          setGisReady(true);
        }
      } catch {
        if (!cancelled) {
          // Gracefully fall back to existing Supabase OAuth button if GIS fails to initialize
          setGisFallback(true);
          setGisReady(false);
        }
      }
    };

    setupGis();

    return () => {
      cancelled = true;
      window.google?.accounts?.id?.cancel?.();
    };
  }, [mode, gisAttempt, resolvedTheme, handleGoogleCredential]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrorMsg('');
    setInfoMsg('');
  };

  const handleGoogleOAuthFallback = async () => {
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

  const handleSendResetCode = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg('Please enter your email address.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await resetPasswordForEmail(trimmedEmail);
      if (error) throw error;
      setMode('verify-code');
      setInfoMsg(`We sent a 6-digit verification code to ${trimmedEmail}.`);
    } catch (err) {
      setErrorMsg(err.message || 'Could not send verification code.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyCode = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const cleanedCode = otpCode.replace(/\s+/g, '');
    if (cleanedCode.length < 6) {
      setErrorMsg('Please enter the 6-digit code from your email.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await verifyRecoveryOtp(email.trim(), cleanedCode);
      if (error) throw error;
      setMode('new-password');
      setPassword('');
      setConfirmPassword('');
      setInfoMsg('Code verified. Set a new password below.');
    } catch (err) {
      setErrorMsg(err.message || 'Invalid or expired code. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await updatePassword(password);
      if (error) throw error;
      navigate('/', { replace: true });
    } catch (err) {
      setErrorMsg(err.message || 'Could not update password.');
    } finally {
      setSubmitting(false);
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

  const pageTitle = {
    login: 'Sign in',
    signup: 'Create account',
    forgot: 'Reset password',
    'verify-code': 'Verify code',
    'new-password': 'New password',
  }[mode];

  return (
    <Layout>
      <div className="min-h-screen bg-white dark:bg-[#0B1120] overflow-x-clip">
        <div className="sticky top-14 lg:top-0 z-10 dn-frosted border-b border-slate-200/90 dark:border-slate-800 px-4 py-2.5 flex items-center gap-2">
          {mode === 'login' || mode === 'signup' ? (
            <Link
              to="/"
              className="min-h-[44px] min-w-[44px] -ml-2 rounded-full inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#1E293B] dark:hover:text-white transition-colors dn-focus-ring"
              aria-label="Back to home"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => switchMode(mode === 'verify-code' ? 'forgot' : 'login')}
              className="min-h-[44px] min-w-[44px] -ml-2 rounded-full inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#1E293B] dark:hover:text-white transition-colors dn-focus-ring"
              aria-label="Go back"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <h1 className="font-display text-[17px] font-extrabold text-[#1E293B] dark:text-white">
            {pageTitle}
          </h1>
        </div>

        <div className="max-w-md mx-auto px-4 py-6 sm:py-10">
          <Card padding={6} elevation="none">
            {/* Login / Signup */}
            {(mode === 'login' || mode === 'signup') && (
              <>
                <div className="mb-6 flex flex-col items-center text-center">
                  <HairlineDecideMark className="w-36 mb-2" />
                  <DecideNepalLogo variant="stacked" className="mb-4" />
                  <Heading level={2} type="display-3" justify="center">
                    {mode === 'login' ? 'Sign in to Decide Nepal' : 'Create your account'}
                  </Heading>
                  <Text color="secondary" justify="center">
                    {mode === 'login'
                      ? 'Vote on local polls and join discussions across Nepal'
                      : 'Join the community to vote, post, and ask Nepal'}
                  </Text>
                </div>

                {errorMsg && (
                  <div className="mb-4" role="alert">
                    <Banner status="error" title={errorMsg} />
                  </div>
                )}
                {infoMsg && (
                  <div className="mb-4" role="status" aria-live="polite">
                    <Banner status="success" title={infoMsg} />
                  </div>
                )}

                {/* Continue with Google (GIS + signInWithIdToken when VITE_GOOGLE_CLIENT_ID is set; graceful OAuth fallback otherwise) */}
                {!gisFallback && GOOGLE_CLIENT_ID ? (
                  <div className="w-full">
                    <div
                      className="relative flex items-center justify-center min-h-[44px]"
                      style={resolvedTheme === 'dark' ? { colorScheme: 'light' } : undefined}
                    >
                      <div
                        ref={googleBtnContainerRef}
                        style={resolvedTheme === 'dark' ? { colorScheme: 'light' } : undefined}
                        className={`w-full min-h-[44px] flex items-center justify-center transition-opacity ${
                          googleLoading ? 'opacity-50 pointer-events-none' : ''
                        }`}
                        aria-busy={googleLoading || !gisReady}
                      />
                      {!gisReady && !googleLoading && (
                        <div
                          className="absolute inset-0 flex items-center justify-center"
                          aria-label="Loading Google sign-in"
                        >
                          <div className="h-11 w-full max-w-[320px] rounded-xl dn-skeleton" />
                        </div>
                      )}
                    </div>
                    {googleLoading && (
                      <p
                        role="status"
                        aria-live="polite"
                        className="mt-2 text-center text-xs font-medium text-[#64748B] dark:text-[#94A3B8]"
                      >
                        Completing Google sign-in...
                      </p>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleGoogleOAuthFallback}
                    disabled={googleLoading || submitting}
                    className="min-h-[44px] w-full flex items-center justify-center gap-2.5 bg-white hover:bg-[#F8FAFC] dark:bg-[#111827] dark:hover:bg-[#1E293B] text-[#1E293B] dark:text-[#F8FAFC] text-sm font-semibold py-2.5 px-4 rounded-xl border border-[#E2E8F0] dark:border-[#334155] disabled:opacity-50 transition-colors dn-tactile-btn dn-focus-ring"
                  >
                    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
                )}

                <div className="my-5">
                  <Divider label="or" />
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  {mode === 'signup' && (
                    <TextInput
                      label="Full name"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={setFullName}
                      placeholder="Your name"
                      startIcon={<User className="h-4 w-4" aria-hidden="true" />}
                      width="100%"
                    />
                  )}

                  <TextInput
                    label="Email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={setEmail}
                    placeholder="name@email.com"
                    isRequired
                    startIcon={<Mail className="h-4 w-4" aria-hidden="true" />}
                    width="100%"
                  />

                  <div className="space-y-1.5">
                    <TextInput
                      label="Password"
                      type="password"
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={setPassword}
                      placeholder="Enter your password"
                      isRequired
                      startIcon={<Lock className="h-4 w-4" aria-hidden="true" />}
                      width="100%"
                    />
                    {mode === 'login' && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => switchMode('forgot')}
                          className="min-h-[36px] px-1 text-xs font-semibold text-[#3F5CE0] dark:text-[#8FA2F6] hover:underline dn-focus-ring rounded"
                        >
                          Forgot password?
                        </button>
                      </div>
                    )}
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    width="100%"
                    isLoading={submitting}
                    isDisabled={googleLoading}
                    label={mode === 'login' ? 'Sign in' : 'Create account'}
                  />
                </form>

                <p className="mt-6 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}{' '}
                  <button
                    type="button"
                    onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}
                    className="font-semibold text-[#3F5CE0] dark:text-[#8FA2F6] hover:underline dn-focus-ring rounded px-0.5"
                  >
                    {mode === 'login' ? 'Sign up' : 'Sign in'}
                  </button>
                </p>
              </>
            )}

            {/* Step 1: Request 6-digit verification code */}
            {mode === 'forgot' && (
              <>
                <div className="mb-6 space-y-1">
                  <Heading level={2} type="display-3">
                    Reset your password
                  </Heading>
                  <Text color="secondary">
                    Enter your account email to receive a 6-digit verification code
                  </Text>
                </div>

                <form onSubmit={handleSendResetCode} className="space-y-4">
                  <TextInput
                    label="Email"
                    type="email"
                    value={email}
                    onChange={setEmail}
                    placeholder="name@email.com"
                    isRequired
                    startIcon={<Mail className="h-4 w-4" aria-hidden="true" />}
                    width="100%"
                  />

                  {errorMsg && (
                    <div role="alert">
                      <Banner status="error" title={errorMsg} />
                    </div>
                  )}
                  {infoMsg && (
                    <div role="status" aria-live="polite">
                      <Banner status="success" title={infoMsg} />
                    </div>
                  )}

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    width="100%"
                    isLoading={submitting}
                    label="Send verification code"
                  />
                </form>

                <p className="mt-6 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Remembered it?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="font-semibold text-[#3F5CE0] dark:text-[#8FA2F6] hover:underline dn-focus-ring rounded px-0.5"
                  >
                    Back to sign in
                  </button>
                </p>
              </>
            )}

            {/* Step 2: Verify 6-digit OTP code */}
            {mode === 'verify-code' && (
              <>
                <div className="mb-6 space-y-1">
                  <Heading level={2} type="display-3">
                    Enter verification code
                  </Heading>
                  <Text color="secondary">
                    Enter the 6-digit code sent to {email}
                  </Text>
                </div>

                <form onSubmit={handleVerifyCode} className="space-y-4">
                  <TextInput
                    label="6-digit code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={8}
                    value={otpCode}
                    onChange={setOtpCode}
                    placeholder="123456"
                    isRequired
                    startIcon={<KeyRound className="h-4 w-4" aria-hidden="true" />}
                    width="100%"
                  />

                  {errorMsg && (
                    <div role="alert">
                      <Banner status="error" title={errorMsg} />
                    </div>
                  )}
                  {infoMsg && (
                    <div role="status" aria-live="polite">
                      <Banner status="success" title={infoMsg} />
                    </div>
                  )}

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    width="100%"
                    isLoading={submitting}
                    label="Verify code"
                  />
                </form>

                <p className="mt-6 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Didn&apos;t receive it?{' '}
                  <button
                    type="button"
                    onClick={handleSendResetCode}
                    disabled={submitting}
                    className="font-semibold text-[#3F5CE0] dark:text-[#8FA2F6] hover:underline disabled:opacity-50 dn-focus-ring rounded px-0.5"
                  >
                    Resend code
                  </button>
                </p>
              </>
            )}

            {/* Step 3: Set new password */}
            {mode === 'new-password' && (
              <>
                <div className="mb-6 space-y-1">
                  <Heading level={2} type="display-3">
                    Set a new password
                  </Heading>
                  <Text color="secondary">
                    Choose a strong password for your Decide Nepal account
                  </Text>
                </div>

                <form onSubmit={handleUpdatePassword} className="space-y-4">
                  <TextInput
                    label="New password"
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={setPassword}
                    placeholder="At least 6 characters"
                    isRequired
                    startIcon={<Lock className="h-4 w-4" aria-hidden="true" />}
                    width="100%"
                  />

                  <TextInput
                    label="Confirm new password"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={setConfirmPassword}
                    placeholder="Re-enter your password"
                    isRequired
                    startIcon={<Lock className="h-4 w-4" aria-hidden="true" />}
                    width="100%"
                  />

                  {errorMsg && (
                    <div role="alert">
                      <Banner status="error" title={errorMsg} />
                    </div>
                  )}
                  {infoMsg && (
                    <div role="status" aria-live="polite">
                      <Banner status="success" title={infoMsg} />
                    </div>
                  )}

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    width="100%"
                    isLoading={submitting}
                    label="Update password"
                  />
                </form>
              </>
            )}

            {/* Legal & Trust Footer Links */}
            <footer className="mt-7 pt-4 border-t border-[#E2E8F0] dark:border-[#1E293B] text-center">
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mb-1">
                By continuing, you agree to our policies
              </p>
              <nav
                aria-label="Legal and trust links"
                className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-xs"
              >
                <Link
                  to="/privacy"
                  className="min-h-[44px] inline-flex items-center px-2 rounded-lg font-semibold text-[#1E293B] dark:text-[#E2E8F0] hover:text-[#3F5CE0] dark:hover:text-[#8FA2F6] transition-colors dn-focus-ring"
                >
                  Privacy
                </Link>
                <Link
                  to="/terms"
                  className="min-h-[44px] inline-flex items-center px-2 rounded-lg font-semibold text-[#1E293B] dark:text-[#E2E8F0] hover:text-[#3F5CE0] dark:hover:text-[#8FA2F6] transition-colors dn-focus-ring"
                >
                  Terms
                </Link>
                <Link
                  to="/guidelines"
                  className="min-h-[44px] inline-flex items-center px-2 rounded-lg font-semibold text-[#1E293B] dark:text-[#E2E8F0] hover:text-[#3F5CE0] dark:hover:text-[#8FA2F6] transition-colors dn-focus-ring"
                >
                  Guidelines
                </Link>
              </nav>
            </footer>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
