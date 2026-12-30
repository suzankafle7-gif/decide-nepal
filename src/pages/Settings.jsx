import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  User,
  Shield,
  Bell,
  Eye,
  Lock,
  Save,
  Check,
  AlertCircle,
  LogOut,
  Mail,
  KeyRound,
  UserX,
  MapPin,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import Layout from '../components/Layout';
import AvatarUploader from '../components/AvatarUploader';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabaseClient';
import {
  applyUiPrefs,
  DEFAULT_UI_PREFS,
  readStoredUiPrefs,
} from '../lib/uiPreferences';

const DEFAULT_NOTIF_PREFS = {
  in_app: true,
  follows: true,
  poll_updates: true,
};

function ToggleRow({
  id,
  label,
  description,
  checked,
  disabled,
  onChange,
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <label htmlFor={id} className="flex-1 min-w-0 cursor-pointer">
        <p className="text-sm font-semibold text-zinc-900">{label}</p>
        {description && (
          <p className="text-xs text-zinc-500 mt-0.5 leading-relaxed">
            {description}
          </p>
        )}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className="min-h-[44px] min-w-[52px] inline-flex items-center justify-end shrink-0 dn-focus-ring rounded-full disabled:opacity-50"
      >
        <span
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
            checked ? 'bg-[#526FF0]' : 'bg-slate-300'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
              checked ? 'translate-x-5' : 'translate-x-0.5'
            }`}
          />
        </span>
      </button>
    </div>
  );
}

export default function Settings() {
  const {
    user,
    profile,
    refreshProfile,
    updatePassword,
    resetPasswordForEmail,
    signOut,
  } = useAuth();
  const navigate = useNavigate();

  // Account & Profile state
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [city, setCity] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [savingAccount, setSavingAccount] = useState(false);
  const [accountSaved, setAccountSaved] = useState('');
  const [accountError, setAccountError] = useState('');

  // Privacy & Social state
  const [isPrivate, setIsPrivate] = useState(false);
  const [hideFollowerLists, setHideFollowerLists] = useState(false);
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [privacyStatus, setPrivacyStatus] = useState('');
  const [privacyError, setPrivacyError] = useState('');

  // Notifications state
  const [notifPrefs, setNotifPrefs] = useState(DEFAULT_NOTIF_PREFS);
  const [savingNotif, setSavingNotif] = useState(false);
  const [notifStatus, setNotifStatus] = useState('');
  const [notifError, setNotifError] = useState('');

  // Appearance & Accessibility state
  const [uiPrefs, setUiPrefs] = useState(() => readStoredUiPrefs());
  const [savingUi, setSavingUi] = useState(false);
  const [uiStatus, setUiStatus] = useState('');
  const [uiError, setUiError] = useState('');

  // Security & Session state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [securityStatus, setSecurityStatus] = useState('');
  const [securityError, setSecurityError] = useState('');

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setUsername(profile.username || '');
      setCity(profile.city || '');
      setBio(profile.bio || '');
      setAvatarUrl(profile.avatar_url || '');
      setIsPrivate(Boolean(profile.is_private));
      setHideFollowerLists(Boolean(profile.hide_follower_lists));
      setNotifPrefs({
        in_app: profile.notification_prefs?.in_app ?? true,
        follows: profile.notification_prefs?.follows ?? true,
        poll_updates: profile.notification_prefs?.poll_updates ?? true,
      });
      if (profile.ui_prefs) {
        const merged = {
          theme: profile.ui_prefs.theme || readStoredUiPrefs().theme,
          contrast:
            profile.ui_prefs.contrast === 'high'
              ? 'high'
              : DEFAULT_UI_PREFS.contrast,
          reduced_motion: Boolean(profile.ui_prefs.reduced_motion),
        };
        setUiPrefs(merged);
        applyUiPrefs(merged);
      }
    } else if (user?.user_metadata?.full_name) {
      setFullName(user.user_metadata.full_name);
    }
  }, [profile, user]);

  const handleSaveAccount = async (e) => {
    e.preventDefault();
    if (!user?.id) return;
    setSavingAccount(true);
    setAccountError('');
    setAccountSaved('');

    const trimmedUsername = username.trim();
    if (trimmedUsername && !/^[a-zA-Z0-9._-]{3,30}$/.test(trimmedUsername)) {
      setAccountError(
        'Username must be 3–30 characters using letters, numbers, dots, underscores, or hyphens.'
      );
      setSavingAccount(false);
      return;
    }

    const { error } = await supabase.from('profiles').upsert({
      id: user.id,
      full_name: fullName.trim() || null,
      username: trimmedUsername || null,
      city: city.trim() || null,
      bio: bio.trim() || null,
      avatar_url: avatarUrl || null,
      updated_at: new Date().toISOString(),
    });

    if (error) {
      setAccountError(error.message || 'Could not update profile settings.');
    } else {
      await refreshProfile();
      setAccountSaved('Profile details saved.');
    }
    setSavingAccount(false);
  };

  const handleUpdatePrivacy = async (patch) => {
    if (!user?.id) return;
    const nextPrivate =
      patch.is_private !== undefined ? patch.is_private : isPrivate;
    const nextHideLists =
      patch.hide_follower_lists !== undefined
        ? patch.hide_follower_lists
        : hideFollowerLists;

    setIsPrivate(nextPrivate);
    setHideFollowerLists(nextHideLists);
    setSavingPrivacy(true);
    setPrivacyError('');
    setPrivacyStatus('');

    const { error } = await supabase
      .from('profiles')
      .update({
        is_private: nextPrivate,
        hide_follower_lists: nextHideLists,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id);

    if (error) {
      setIsPrivate(Boolean(profile?.is_private));
      setHideFollowerLists(Boolean(profile?.hide_follower_lists));
      setPrivacyError(error.message || 'Could not save privacy settings.');
    } else {
      await refreshProfile();
      setPrivacyStatus('Privacy preferences updated.');
    }
    setSavingPrivacy(false);
  };

  const handleUpdateNotif = async (key, value) => {
    if (!user?.id) return;
    const nextPrefs = { ...notifPrefs, [key]: value };
    setNotifPrefs(nextPrefs);
    setSavingNotif(true);
    setNotifError('');
    setNotifStatus('');

    const { error } = await supabase
      .from('profiles')
      .update({
        notification_prefs: nextPrefs,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id);

    if (error) {
      setNotifPrefs(notifPrefs);
      setNotifError(error.message || 'Could not save notification preferences.');
    } else {
      await refreshProfile();
      setNotifStatus('Notification preferences saved.');
    }
    setSavingNotif(false);
  };

  const handleUpdateUiPrefs = async (patch) => {
    const nextPrefs = applyUiPrefs({ ...uiPrefs, ...patch });
    setUiPrefs(nextPrefs);
    setUiError('');
    setUiStatus('');

    if (!user?.id) return;
    setSavingUi(true);

    const { error } = await supabase
      .from('profiles')
      .update({
        ui_prefs: nextPrefs,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id);

    if (error) {
      setUiError(error.message || 'Saved locally, but could not sync to your account.');
    } else {
      await refreshProfile();
      setUiStatus('Appearance & accessibility preferences saved.');
    }
    setSavingUi(false);
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSecurityError('');
    setSecurityStatus('');

    if (newPassword.length < 8) {
      setSecurityError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setSecurityError('Passwords do not match.');
      return;
    }

    setUpdatingPassword(true);
    const { error } = await updatePassword(newPassword);
    if (error) {
      setSecurityError(error.message || 'Could not update password.');
    } else {
      setNewPassword('');
      setConfirmPassword('');
      setSecurityStatus('Password updated successfully.');
    }
    setUpdatingPassword(false);
  };

  const handleSendResetEmail = async () => {
    if (!user?.email) return;
    setSendingReset(true);
    setSecurityError('');
    setSecurityStatus('');

    const { error } = await resetPasswordForEmail(user.email);
    if (error) {
      setSecurityError(error.message || 'Could not send password reset email.');
    } else {
      setSecurityStatus(`Password reset link sent to ${user.email}.`);
    }
    setSendingReset(false);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const sections = [
    { id: 'account', label: 'Account', icon: User },
    { id: 'privacy', label: 'Privacy', icon: Shield },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'appearance', label: 'Appearance', icon: Eye },
    { id: 'security', label: 'Security', icon: Lock },
  ];

  const authProvider = user?.app_metadata?.provider || 'email';

  return (
    <Layout>
      <div className="min-h-screen bg-zinc-50/70">
        {/* Sticky Editorial Breadcrumb Header */}
        <div className="sticky top-14 lg:top-0 z-10 dn-frosted border-b border-zinc-200/80 px-4 py-3">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 mb-1"
          >
            <Link
              to="/"
              className="inline-flex items-center min-h-[32px] px-1.5 -ml-1.5 rounded-lg hover:text-[#526FF0] hover:bg-zinc-100/80 transition-colors dn-focus-ring"
            >
              Feed
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-zinc-400" />
            <Link
              to="/profile"
              className="inline-flex items-center min-h-[32px] px-1.5 rounded-lg hover:text-[#526FF0] hover:bg-zinc-100/80 transition-colors dn-focus-ring"
            >
              Profile
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-zinc-400" />
            <span className="text-zinc-900 font-semibold px-1">Settings</span>
          </nav>

          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-[#1E293B]">
                Settings
              </h1>
              <p className="text-xs text-slate-500">
                Manage your profile, privacy, alerts, accessibility, and session security.
              </p>
            </div>
            <Link
              to="/profile"
              className="dn-btn-secondary !px-3.5 text-xs shrink-0"
            >
              <User className="h-3.5 w-3.5 text-[#526FF0]" />
              <span>View Profile</span>
            </Link>
          </div>

          {/* Quick section jump pills */}
          <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
            {sections.map((sec) => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                className="min-h-[44px] px-3.5 py-2 rounded-full bg-white border border-slate-200/90 text-xs font-semibold text-slate-700 hover:text-[#526FF0] hover:border-[#526FF0]/40 hover:bg-blue-50/40 inline-flex items-center gap-1.5 shrink-0 transition-colors dn-focus-ring"
              >
                <sec.icon className="h-3.5 w-3.5" />
                <span>{sec.label}</span>
              </a>
            ))}
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-5 max-w-2xl mx-auto">
          {/* 1. Account & Profile */}
          <section id="account" className="dn-card p-5 space-y-5 scroll-mt-44">
            <div className="flex items-center gap-2.5 pb-3 border-b border-zinc-100">
              <span className="h-9 w-9 rounded-xl bg-[#526FF0]/10 text-[#526FF0] inline-flex items-center justify-center">
                <User className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-base font-bold text-zinc-950">Account &amp; Profile</h2>
                <p className="text-xs text-zinc-500">
                  Update your public identity and profile picture.
                </p>
              </div>
            </div>

            <AvatarUploader
              avatarUrl={avatarUrl}
              displayName={fullName || user?.user_metadata?.full_name}
              username={username}
              onAvatarChange={(url) => setAvatarUrl(url)}
            />

            <form onSubmit={handleSaveAccount} className="space-y-4 pt-2 border-t border-zinc-100">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="settings-full-name"
                    className="block text-xs font-semibold text-zinc-700 mb-1.5"
                  >
                    Display Name
                  </label>
                  <input
                    id="settings-full-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your name"
                    className="w-full min-h-[44px] px-3.5 py-2.5 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-[#526FF0]/25 focus:border-[#526FF0] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="settings-username"
                    className="block text-xs font-semibold text-zinc-700 mb-1.5"
                  >
                    Username
                  </label>
                  <input
                    id="settings-username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="username"
                    className="w-full min-h-[44px] px-3.5 py-2.5 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-[#526FF0]/25 focus:border-[#526FF0] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="settings-city"
                  className="block text-xs font-semibold text-zinc-700 mb-1.5"
                >
                  City
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 pointer-events-none" />
                  <input
                    id="settings-city"
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Kathmandu, Pokhara, Chitwan..."
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-[#526FF0]/25 focus:border-[#526FF0] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="settings-bio"
                  className="block text-xs font-semibold text-zinc-700 mb-1.5"
                >
                  Bio
                </label>
                <textarea
                  id="settings-bio"
                  rows="3"
                  maxLength={280}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell the Decide Nepal community about yourself..."
                  className="w-full px-3.5 py-2.5 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-[#526FF0]/25 focus:border-[#526FF0] focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-zinc-400 text-right tabular-nums">
                  {bio.length}/280
                </p>
              </div>

              {/* Email info */}
              <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/80 p-3.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Mail className="h-4 w-4 text-zinc-500 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                      Account Email
                    </p>
                    <p className="text-sm font-medium text-zinc-900 truncate">
                      {user?.email || 'No email linked'}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white border border-zinc-200 text-zinc-600 capitalize">
                  {authProvider}
                </span>
              </div>

              {accountError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{accountError}</span>
                </div>
              )}

              {accountSaved && (
                <div
                  role="status"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200/80 px-3 py-2 text-xs font-medium text-emerald-700"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>{accountSaved}</span>
                </div>
              )}

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={savingAccount}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#526FF0] hover:bg-[#3F5CE0] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors dn-tactile-btn dn-focus-ring disabled:opacity-60"
                >
                  {savingAccount ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{savingAccount ? 'Saving...' : 'Save profile changes'}</span>
                </button>
              </div>
            </form>
          </section>

          {/* 2. Privacy & Social */}
          <section id="privacy" className="dn-card p-5 space-y-4 scroll-mt-44">
            <div className="flex items-center gap-2.5 pb-3 border-b border-zinc-100">
              <span className="h-9 w-9 rounded-xl bg-[#526FF0]/10 text-[#526FF0] inline-flex items-center justify-center">
                <Shield className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-base font-bold text-zinc-950">Privacy &amp; Social</h2>
                <p className="text-xs text-zinc-500">
                  Control who can inspect your activity and social graph.
                </p>
              </div>
            </div>

            <div className="divide-y divide-zinc-100">
              <ToggleRow
                id="toggle-private-profile"
                label="Private profile"
                description="Hide your Votes and Saved tabs from other members on your public profile page."
                checked={isPrivate}
                disabled={savingPrivacy}
                onChange={(val) => handleUpdatePrivacy({ is_private: val })}
              />
              <ToggleRow
                id="toggle-hide-followers"
                label="Hide follower & following lists"
                description="Prevent other people from opening your Followers and Following lists."
                checked={hideFollowerLists}
                disabled={savingPrivacy}
                onChange={(val) => handleUpdatePrivacy({ hide_follower_lists: val })}
              />
            </div>

            {privacyError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{privacyError}</span>
              </div>
            )}
            {privacyStatus && (
              <div
                role="status"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200/80 px-3 py-2 text-xs font-medium text-emerald-700"
              >
                <Check className="h-3.5 w-3.5" />
                <span>{privacyStatus}</span>
              </div>
            )}

            {/* Blocked / Muted Users Placeholder */}
            <div className="pt-3 border-t border-zinc-100">
              <div className="flex items-center justify-between gap-2 mb-2">
                <h3 className="text-sm font-semibold text-zinc-900">
                  Blocked &amp; Muted Accounts
                </h3>
                <span className="text-xs text-zinc-500 tabular-nums">0 accounts</span>
              </div>
              <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50/70 p-4 flex items-center gap-3">
                <span className="h-10 w-10 rounded-full bg-white border border-zinc-200 text-zinc-400 inline-flex items-center justify-center shrink-0">
                  <UserX className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-zinc-800">
                    No blocked or muted accounts
                  </p>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    You can report abusive polls from any poll card. Accounts you mute or block will appear here.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* 3. Notifications */}
          <section id="notifications" className="dn-card p-5 space-y-4 scroll-mt-44">
            <div className="flex items-center gap-2.5 pb-3 border-b border-zinc-100">
              <span className="h-9 w-9 rounded-xl bg-[#526FF0]/10 text-[#526FF0] inline-flex items-center justify-center">
                <Bell className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-base font-bold text-zinc-950">Notifications</h2>
                <p className="text-xs text-zinc-500">
                  Choose which alerts appear in your notification feed.
                </p>
              </div>
            </div>

            <div className="divide-y divide-zinc-100">
              <ToggleRow
                id="toggle-notif-inapp"
                label="In-app alerts"
                description="Show real-time badges and updates in the notifications bell and Alerts view."
                checked={notifPrefs.in_app}
                disabled={savingNotif}
                onChange={(val) => handleUpdateNotif('in_app', val)}
              />
              <ToggleRow
                id="toggle-notif-follows"
                label="Follow alerts"
                description="Get notified when someone starts following your profile."
                checked={notifPrefs.follows}
                disabled={savingNotif || !notifPrefs.in_app}
                onChange={(val) => handleUpdateNotif('follows', val)}
              />
              <ToggleRow
                id="toggle-notif-polls"
                label="Poll & vote updates"
                description="Get notified about comments, milestones, and updates on your polls."
                checked={notifPrefs.poll_updates}
                disabled={savingNotif || !notifPrefs.in_app}
                onChange={(val) => handleUpdateNotif('poll_updates', val)}
              />
            </div>

            {notifError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{notifError}</span>
              </div>
            )}
            {notifStatus && (
              <div
                role="status"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200/80 px-3 py-2 text-xs font-medium text-emerald-700"
              >
                <Check className="h-3.5 w-3.5" />
                <span>{notifStatus}</span>
              </div>
            )}
          </section>

          {/* 4. Appearance & Accessibility */}
          <section id="appearance" className="dn-card p-5 space-y-4 scroll-mt-44">
            <div className="flex items-center gap-2.5 pb-3 border-b border-zinc-100">
              <span className="h-9 w-9 rounded-xl bg-[#526FF0]/10 text-[#526FF0] inline-flex items-center justify-center">
                <Eye className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-base font-bold text-zinc-950">
                  Appearance &amp; Accessibility
                </h2>
                <p className="text-xs text-zinc-500">
                  Tune contrast and motion for comfortable reading across devices.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-semibold text-zinc-900">Theme</p>
              <p className="text-xs text-zinc-500">
                Choose Light, Dark, or follow your device&apos;s system setting automatically.
              </p>
              <ThemeToggle
                variant="segmented"
                onThemeChange={(updated) => handleUpdateUiPrefs({ theme: updated.theme })}
              />
            </div>

            <div className="space-y-2 pt-2 border-t border-zinc-100">
              <p className="text-sm font-semibold text-zinc-900">Contrast preference</p>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  {
                    id: 'standard',
                    label: 'Standard Editorial',
                    desc: 'Balanced soft borders and ink',
                  },
                  {
                    id: 'high',
                    label: 'High Contrast',
                    desc: 'Stronger borders and darker text',
                  },
                ].map((opt) => {
                  const active = uiPrefs.contrast === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={savingUi}
                      onClick={() => handleUpdateUiPrefs({ contrast: opt.id })}
                      aria-pressed={active}
                      className={`min-h-[56px] p-3.5 rounded-xl border text-left transition-all dn-focus-ring ${
                        active
                          ? 'border-[#526FF0] bg-[#526FF0]/[0.06] ring-1 ring-[#526FF0]/25'
                          : 'border-zinc-200 bg-white hover:bg-zinc-50'
                      }`}
                    >
                      <p className="text-sm font-semibold text-zinc-900">{opt.label}</p>
                      <p className="text-xs text-zinc-500 mt-0.5">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 border-t border-zinc-100">
              <ToggleRow
                id="toggle-reduced-motion"
                label="Reduce motion"
                description="Disable hover lifts, animated vote-bar transitions, and modal motion (in addition to your OS prefers-reduced-motion setting)."
                checked={uiPrefs.reduced_motion}
                disabled={savingUi}
                onChange={(val) => handleUpdateUiPrefs({ reduced_motion: val })}
              />
            </div>

            {uiError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{uiError}</span>
              </div>
            )}
            {uiStatus && (
              <div
                role="status"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200/80 px-3 py-2 text-xs font-medium text-emerald-700"
              >
                <Check className="h-3.5 w-3.5" />
                <span>{uiStatus}</span>
              </div>
            )}
          </section>

          {/* 5. Security & Session */}
          <section id="security" className="dn-card p-5 space-y-5 scroll-mt-44">
            <div className="flex items-center gap-2.5 pb-3 border-b border-zinc-100">
              <span className="h-9 w-9 rounded-xl bg-[#526FF0]/10 text-[#526FF0] inline-flex items-center justify-center">
                <Lock className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-base font-bold text-zinc-950">Security &amp; Session</h2>
                <p className="text-xs text-zinc-500">
                  Update your password, send a recovery link, or sign out of this device.
                </p>
              </div>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="settings-new-password"
                    className="block text-xs font-semibold text-zinc-700 mb-1.5"
                  >
                    New Password
                  </label>
                  <input
                    id="settings-new-password"
                    type="password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full min-h-[44px] px-3.5 py-2.5 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-[#526FF0]/25 focus:border-[#526FF0] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="settings-confirm-password"
                    className="block text-xs font-semibold text-zinc-700 mb-1.5"
                  >
                    Confirm New Password
                  </label>
                  <input
                    id="settings-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new password"
                    className="w-full min-h-[44px] px-3.5 py-2.5 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-[#526FF0]/25 focus:border-[#526FF0] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="submit"
                  disabled={updatingPassword || !newPassword}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#526FF0] hover:bg-[#3F5CE0] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors dn-tactile-btn dn-focus-ring disabled:opacity-50"
                >
                  {updatingPassword ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <KeyRound className="h-4 w-4" />
                  )}
                  <span>{updatingPassword ? 'Updating...' : 'Update password'}</span>
                </button>

                {user?.email && (
                  <button
                    type="button"
                    onClick={handleSendResetEmail}
                    disabled={sendingReset}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-sm font-semibold text-zinc-700 inline-flex items-center gap-2 transition-colors dn-focus-ring disabled:opacity-50"
                  >
                    {sendingReset ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Mail className="h-4 w-4" />
                    )}
                    <span>Email password reset link</span>
                  </button>
                )}
              </div>
            </form>

            {securityError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{securityError}</span>
              </div>
            )}
            {securityStatus && (
              <div
                role="status"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200/80 px-3 py-2 text-xs font-medium text-emerald-700"
              >
                <Check className="h-3.5 w-3.5" />
                <span>{securityStatus}</span>
              </div>
            )}

            {/* Password guidance notice */}
            <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/80 p-3.5 flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-[#526FF0] shrink-0 mt-0.5" />
              <p className="text-xs text-zinc-700 leading-relaxed">
                <span className="font-semibold text-zinc-900">Stronger password protection:</span>{' '}
                Choose a unique, strong password that hasn&apos;t appeared in public data breaches.
              </p>
            </div>

            <div className="pt-3 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-zinc-900">Sign out</p>
                <p className="text-xs text-zinc-500">
                  End your active session on this browser.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-sm font-semibold inline-flex items-center gap-2 transition-colors dn-focus-ring"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </section>

          {/* Legal & Trust footer */}
          <footer className="dn-card px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <nav aria-label="Legal and trust links" className="flex flex-wrap items-center gap-1">
              <Link
                to="/privacy"
                className="min-h-[44px] inline-flex items-center px-2.5 rounded-lg font-semibold text-[#1E293B] dark:text-slate-200 hover:text-[#526FF0] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] transition-colors dn-focus-ring"
              >
                Privacy Policy
              </Link>
              <Link
                to="/terms"
                className="min-h-[44px] inline-flex items-center px-2.5 rounded-lg font-semibold text-[#1E293B] dark:text-slate-200 hover:text-[#526FF0] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] transition-colors dn-focus-ring"
              >
                Terms of Use
              </Link>
              <Link
                to="/guidelines"
                className="min-h-[44px] inline-flex items-center px-2.5 rounded-lg font-semibold text-[#1E293B] dark:text-slate-200 hover:text-[#526FF0] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] transition-colors dn-focus-ring"
              >
                Community Guidelines
              </Link>
              <Link
                to="/about"
                className="min-h-[44px] inline-flex items-center px-2.5 rounded-lg font-semibold text-[#1E293B] dark:text-slate-200 hover:text-[#526FF0] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] transition-colors dn-focus-ring"
              >
                About
              </Link>
            </nav>
            <span className="px-2">Decide Nepal © {new Date().getFullYear()}</span>
          </footer>
        </div>
      </div>
    </Layout>
  );
}
