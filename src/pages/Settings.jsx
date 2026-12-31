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
  LogOut,
  Mail,
  KeyRound,
  UserX,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Switch } from '@astryxdesign/core/Switch';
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

function RouterLink({ href, ...props }) {
  return <Link to={href} {...props} />;
}

const DEFAULT_NOTIF_PREFS = {
  in_app: true,
  follows: true,
  poll_updates: true,
};

function ToggleRow({
  label,
  description,
  checked,
  disabled,
  onChange,
}) {
  return (
    <div className="py-3 first:pt-0 last:pb-0">
      <Switch
        label={label}
        description={description}
        value={checked}
        isDisabled={disabled}
        onChange={onChange}
        labelPosition="start"
        labelSpacing="spread"
        width="100%"
      />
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
      <div className="min-h-screen bg-white dark:bg-[#0B1120]">
        {/* Sticky Editorial Breadcrumb Header */}
        <div className="sticky top-14 lg:top-0 z-10 dn-frosted border-b border-[#E2E8F0] dark:border-[#1E293B] px-4 py-3">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1"
          >
            <Link
              to="/"
              className="inline-flex items-center min-h-[32px] px-1.5 -ml-1.5 rounded-lg hover:text-[#3F5CE0] dark:hover:text-[#8FA2F6] transition-colors dn-focus-ring"
            >
              Feed
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8]" />
            <Link
              to="/profile"
              className="inline-flex items-center min-h-[32px] px-1.5 rounded-lg hover:text-[#3F5CE0] dark:hover:text-[#8FA2F6] transition-colors dn-focus-ring"
            >
              Profile
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8]" />
            <span className="text-[#1E293B] dark:text-[#F8FAFC] font-semibold px-1">Settings</span>
          </nav>

          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-lg font-bold tracking-tight text-[#1E293B] dark:text-[#F8FAFC]">
                Settings
              </h1>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Profile, privacy, notifications, appearance, and security
              </p>
            </div>
            <Button
              as={RouterLink}
              href="/profile"
              label="View profile"
              variant="secondary"
              size="sm"
              icon={<User className="h-3.5 w-3.5" aria-hidden="true" />}
            />
          </div>

          {/* Quick section jump pills */}
          <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
            {sections.map((sec) => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                className="min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] text-xs font-medium text-[#1E293B] dark:text-[#E2E8F0] hover:text-[#3F5CE0] dark:hover:text-[#8FA2F6] hover:border-[#526FF0]/45 inline-flex items-center gap-1.5 shrink-0 transition-colors dn-focus-ring"
              >
                <sec.icon className="h-3.5 w-3.5" />
                <span>{sec.label}</span>
              </a>
            ))}
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-5 max-w-2xl mx-auto">
          {/* 1. Account & Profile */}
          <section id="account" className="scroll-mt-44">
            <Card padding={5}>
              <div className="space-y-5">
                <div className="flex items-center gap-2.5 pb-3 border-b border-[#E2E8F0] dark:border-[#1E293B]">
                  <span className="h-9 w-9 rounded-xl bg-[#EEF2FF] dark:bg-[#526FF0]/15 text-[#3F5CE0] dark:text-[#8FA2F6] inline-flex items-center justify-center">
                    <User className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-base font-bold text-[#1E293B] dark:text-[#F8FAFC]">Account and profile</h2>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Update your public identity and profile picture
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
              <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1120] p-3.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Mail className="h-4 w-4 text-[#64748B] dark:text-[#94A3B8] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                      Account email
                    </p>
                    <p className="text-sm font-medium text-[#1E293B] dark:text-[#F8FAFC] truncate">
                      {user?.email || 'No email linked'}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B] dark:text-[#94A3B8] capitalize">
                  {authProvider}
                </span>
              </div>

              {accountError && (
                <div role="alert">
                  <Banner status="error" title={accountError} />
                </div>
              )}

              {accountSaved && (
                <div role="status" aria-live="polite">
                  <Banner status="success" title={accountSaved} />
                </div>
              )}

              <div className="pt-1">
                <Button
                  type="submit"
                  variant="primary"
                  isLoading={savingAccount}
                  icon={<Save className="h-4 w-4" aria-hidden="true" />}
                  label={savingAccount ? 'Saving' : 'Save profile changes'}
                />
              </div>
            </form>
              </div>
            </Card>
          </section>

          {/* 2. Privacy & Social */}
          <section id="privacy" className="scroll-mt-44">
            <Card padding={5}>
              <div className="space-y-4">
                <div className="flex items-center gap-2.5 pb-3 border-b border-[#E2E8F0] dark:border-[#1E293B]">
                  <span className="h-9 w-9 rounded-xl bg-[#EEF2FF] dark:bg-[#526FF0]/15 text-[#3F5CE0] dark:text-[#8FA2F6] inline-flex items-center justify-center">
                    <Shield className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-base font-bold text-[#1E293B] dark:text-[#F8FAFC]">Privacy and social</h2>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Control who can inspect your activity and social graph
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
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
                    label="Hide follower and following lists"
                    description="Prevent other people from opening your Followers and Following lists."
                    checked={hideFollowerLists}
                    disabled={savingPrivacy}
                    onChange={(val) => handleUpdatePrivacy({ hide_follower_lists: val })}
                  />
                </div>

                {privacyError && (
                  <div role="alert">
                    <Banner status="error" title={privacyError} />
                  </div>
                )}
                {privacyStatus && (
                  <div role="status" aria-live="polite">
                    <Banner status="success" title={privacyStatus} />
                  </div>
                )}

                <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h3 className="text-sm font-semibold text-[#1E293B] dark:text-[#F8FAFC]">
                      Blocked and muted accounts
                    </h3>
                    <span className="text-xs text-[#64748B] dark:text-[#94A3B8] dn-tabular">0 accounts</span>
                  </div>
                  <div className="rounded-xl border border-dashed border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] p-4 flex items-center gap-3">
                    <span className="h-10 w-10 rounded-full bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] text-[#64748B] dark:text-[#94A3B8] inline-flex items-center justify-center shrink-0">
                      <UserX className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#1E293B] dark:text-[#F8FAFC]">
                        No blocked or muted accounts
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                        Report abusive polls from any poll card. Accounts you mute or block will appear here.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </section>

          {/* 3. Notifications */}
          <section id="notifications" className="scroll-mt-44">
            <Card padding={5}>
              <div className="space-y-4">
                <div className="flex items-center gap-2.5 pb-3 border-b border-[#E2E8F0] dark:border-[#1E293B]">
                  <span className="h-9 w-9 rounded-xl bg-[#EEF2FF] dark:bg-[#526FF0]/15 text-[#3F5CE0] dark:text-[#8FA2F6] inline-flex items-center justify-center">
                    <Bell className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-base font-bold text-[#1E293B] dark:text-[#F8FAFC]">Notifications</h2>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Choose which alerts appear in your notification feed
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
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
                    label="Poll and vote updates"
                    description="Get notified about comments, milestones, and updates on your polls."
                    checked={notifPrefs.poll_updates}
                    disabled={savingNotif || !notifPrefs.in_app}
                    onChange={(val) => handleUpdateNotif('poll_updates', val)}
                  />
                </div>

                {notifError && (
                  <div role="alert">
                    <Banner status="error" title={notifError} />
                  </div>
                )}
                {notifStatus && (
                  <div role="status" aria-live="polite">
                    <Banner status="success" title={notifStatus} />
                  </div>
                )}
              </div>
            </Card>
          </section>

          {/* 4. Appearance & Accessibility */}
          <section id="appearance" className="scroll-mt-44">
            <Card padding={5}>
              <div className="space-y-4">
                <div className="flex items-center gap-2.5 pb-3 border-b border-[#E2E8F0] dark:border-[#1E293B]">
                  <span className="h-9 w-9 rounded-xl bg-[#EEF2FF] dark:bg-[#526FF0]/15 text-[#3F5CE0] dark:text-[#8FA2F6] inline-flex items-center justify-center">
                    <Eye className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-base font-bold text-[#1E293B] dark:text-[#F8FAFC]">
                      Appearance and accessibility
                    </h2>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Tune theme, contrast, and motion for reading comfort
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-semibold text-[#1E293B] dark:text-[#F8FAFC]">Theme</p>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    Choose Light, Dark, or follow your device&apos;s system setting
                  </p>
                  <ThemeToggle
                    variant="segmented"
                    onThemeChange={(updated) => handleUpdateUiPrefs({ theme: updated.theme })}
                  />
                </div>

                <div className="space-y-2 pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                  <p className="text-sm font-semibold text-[#1E293B] dark:text-[#F8FAFC]">Contrast preference</p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {[
                      {
                        id: 'standard',
                        label: 'Standard',
                        desc: 'Balanced borders and ink',
                      },
                      {
                        id: 'high',
                        label: 'High contrast',
                        desc: 'Stronger borders and darker ink',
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
                          className={`min-h-[56px] p-3.5 rounded-xl border text-left transition-colors dn-focus-ring ${
                            active
                              ? 'border-[#526FF0] bg-[#EEF2FF] dark:bg-[#526FF0]/15 ring-1 ring-[#526FF0]/30'
                              : 'border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0B1120] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/60'
                          }`}
                        >
                          <p className="text-sm font-semibold text-[#1E293B] dark:text-[#F8FAFC]">{opt.label}</p>
                          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">{opt.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                  <ToggleRow
                    id="toggle-reduced-motion"
                    label="Reduce motion"
                    description="Disable animated vote-bar transitions, pointer figures, and modal motion."
                    checked={uiPrefs.reduced_motion}
                    disabled={savingUi}
                    onChange={(val) => handleUpdateUiPrefs({ reduced_motion: val })}
                  />
                </div>

                {uiError && (
                  <div role="alert">
                    <Banner status="error" title={uiError} />
                  </div>
                )}
                {uiStatus && (
                  <div role="status" aria-live="polite">
                    <Banner status="success" title={uiStatus} />
                  </div>
                )}
              </div>
            </Card>
          </section>

          {/* 5. Security & Session */}
          <section id="security" className="scroll-mt-44">
            <Card padding={5}>
              <div className="space-y-5">
                <div className="flex items-center gap-2.5 pb-3 border-b border-[#E2E8F0] dark:border-[#1E293B]">
                  <span className="h-9 w-9 rounded-xl bg-[#EEF2FF] dark:bg-[#526FF0]/15 text-[#3F5CE0] dark:text-[#8FA2F6] inline-flex items-center justify-center">
                    <Lock className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-base font-bold text-[#1E293B] dark:text-[#F8FAFC]">Security and session</h2>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Update your password, send a recovery link, or sign out
                    </p>
                  </div>
                </div>

                <form onSubmit={handleChangePassword} className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label
                        htmlFor="settings-new-password"
                        className="block text-xs font-semibold text-[#334155] dark:text-[#E2E8F0] mb-1.5"
                      >
                        New password
                      </label>
                      <input
                        id="settings-new-password"
                        type="password"
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="At least 8 characters"
                        className="w-full min-h-[44px] px-3.5 py-2.5 border border-[#E2E8F0] dark:border-[#334155] rounded-xl text-sm focus:ring-2 focus:ring-[#526FF0]/25 focus:border-[#526FF0] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="settings-confirm-password"
                        className="block text-xs font-semibold text-[#334155] dark:text-[#E2E8F0] mb-1.5"
                      >
                        Confirm new password
                      </label>
                      <input
                        id="settings-confirm-password"
                        type="password"
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Repeat new password"
                        className="w-full min-h-[44px] px-3.5 py-2.5 border border-[#E2E8F0] dark:border-[#334155] rounded-xl text-sm focus:ring-2 focus:ring-[#526FF0]/25 focus:border-[#526FF0] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <Button
                      type="submit"
                      variant="primary"
                      isLoading={updatingPassword}
                      isDisabled={!newPassword}
                      icon={<KeyRound className="h-4 w-4" aria-hidden="true" />}
                      label={updatingPassword ? 'Updating' : 'Update password'}
                    />

                    {user?.email && (
                      <Button
                        variant="secondary"
                        isLoading={sendingReset}
                        icon={<Mail className="h-4 w-4" aria-hidden="true" />}
                        label="Email reset link"
                        onClick={handleSendResetEmail}
                      />
                    )}
                  </div>
                </form>

                {securityError && (
                  <div role="alert">
                    <Banner status="error" title={securityError} />
                  </div>
                )}
                {securityStatus && (
                  <div role="status" aria-live="polite">
                    <Banner status="success" title={securityStatus} />
                  </div>
                )}

                <div className="rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1120] p-3.5 flex items-start gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-[#3F5CE0] dark:text-[#8FA2F6] shrink-0 mt-0.5" />
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                    <span className="font-semibold text-[#1E293B] dark:text-[#F8FAFC]">Password protection:</span>{' '}
                    Choose a unique password that hasn&apos;t appeared in public data breaches.
                  </p>
                </div>

                <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#1E293B] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#1E293B] dark:text-[#F8FAFC]">Sign out</p>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      End your active session on this browser
                    </p>
                  </div>
                  <Button
                    variant="destructive"
                    icon={<LogOut className="h-4 w-4" aria-hidden="true" />}
                    label="Sign out"
                    onClick={handleSignOut}
                  />
                </div>
              </div>
            </Card>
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
