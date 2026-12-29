import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import {
  applyUiPrefs,
  readStoredUiPrefs,
  subscribeSystemThemeChanges,
} from '../lib/uiPreferences';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    applyUiPrefs(readStoredUiPrefs());
    return subscribeSystemThemeChanges();
  }, []);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      if (!mounted) return;
      setSession(currentSession);
      setUser(currentSession?.user ?? null);
      setLoading(false);

      // Fetch profile when user is available
      if (currentSession?.user) {
        fetchProfile(currentSession.user.id);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setLoading(false);

      // Fetch profile when user is available
      if (nextSession?.user) {
        fetchProfile(nextSession.user.id);
      } else {
        setProfile(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const fetchProfile = async (userId) => {
    if (!userId) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('Error fetching profile:', error);
        setProfile(null);
      } else {
        setProfile(data);
        if (data?.ui_prefs) {
          applyUiPrefs(data.ui_prefs);
        }
      }
    } catch (err) {
      console.error('Error in fetchProfile:', err);
      setProfile(null);
    }
  };

  const refreshProfile = async () => {
    if (user?.id) {
      await fetchProfile(user.id);
    }
  };

  const signUp = (email, password, metadata = {}) =>
    supabase.auth.signUp({
      email,
      password,
      options: { data: metadata },
    });

  const signIn = (email, password) =>
    supabase.auth.signInWithPassword({ email, password });

  const signInWithGoogle = (redirectTo = `${window.location.origin}/`) =>
    supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    });

  const signInWithGoogleIdToken = (token, nonce) =>
    supabase.auth.signInWithIdToken({
      provider: 'google',
      token,
      nonce,
    });

  const resetPasswordForEmail = (email) =>
    supabase.auth.resetPasswordForEmail(email);

  const verifyRecoveryOtp = (email, token) =>
    supabase.auth.verifyOtp({
      email,
      token,
      type: 'recovery',
    });

  const updatePassword = (newPassword) =>
    supabase.auth.updateUser({ password: newPassword });

  const signOut = () => supabase.auth.signOut();

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        profile,
        refreshProfile,
        signUp,
        signIn,
        signInWithGoogle,
        signInWithGoogleIdToken,
        resetPasswordForEmail,
        verifyRecoveryOtp,
        updatePassword,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
