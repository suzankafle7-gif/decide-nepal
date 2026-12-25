import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, MapPin, LogOut, Save, Plus, Check } from 'lucide-react';
import Layout from '../components/Layout';
import PollCard from '../components/PollCard';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabaseClient';

export default function Profile() {
  const { user, profile, loading, refreshProfile, signOut } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [city, setCity] = useState('');
  const [bio, setBio] = useState('');
  const [myPolls, setMyPolls] = useState([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setCity(profile.city || '');
      setBio(profile.bio || '');
    } else if (user?.user_metadata?.full_name) {
      setFullName(user.user_metadata.full_name);
    }
  }, [profile, user]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('polls')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => setMyPolls(data || []));
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setError(null);
    setSaved(false);

    const { error: upsertError } = await supabase.from('profiles').upsert({
      id: user.id,
      full_name: fullName.trim() || null,
      city: city.trim() || null,
      bio: bio.trim() || null,
      updated_at: new Date().toISOString()
    });

    if (upsertError) {
      setError(upsertError.message);
    } else {
      await refreshProfile();
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
    setSaving(false);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  if (loading) {
    return (
      <Layout>
        <div className="max-w-2xl mx-auto p-6 text-center text-zinc-500">Loading profile...</div>
      </Layout>
    );
  }

  if (!user) {
    return (
      <Layout>
        <div className="max-w-md mx-auto p-4 py-12">
          <div className="bg-white rounded-2xl border border-zinc-200/80 p-8 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#E14D2A]/10 text-[#E14D2A] flex items-center justify-center">
              <User className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-bold text-zinc-900">Sign in to view your profile</h1>
            <p className="text-sm text-zinc-500">Manage your details and track the polls you’ve created.</p>
            <div className="flex gap-3 pt-2">
              <Link
                to="/login"
                className="flex-1 py-2.5 bg-[#E14D2A] hover:bg-[#d04526] text-white rounded-xl text-sm font-medium"
              >
                Sign In
              </Link>
              <Link
                to="/signup"
                className="flex-1 py-2.5 border border-zinc-200 hover:bg-zinc-50 text-zinc-800 rounded-xl text-sm font-medium"
              >
                Sign Up
              </Link>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-2xl mx-auto p-4 space-y-6">
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-6">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[#E14D2A]/10 text-[#E14D2A] flex items-center justify-center font-bold text-lg">
                {(fullName || user.email || '?')[0].toUpperCase()}
              </div>
              <div>
                <h1 className="text-xl font-bold text-zinc-900">{fullName || 'Decide Nepal Member'}</h1>
                <p className="text-sm text-zinc-500">{user.email}</p>
              </div>
            </div>
            <button
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-600 hover:text-red-600 border border-zinc-200 rounded-xl hover:bg-red-50 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">Display Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your name"
                  className="w-full p-2.5 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-[#E14D2A] focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">City</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Kathmandu, Chitwan, Pokhara..."
                    className="w-full pl-9 pr-3 py-2.5 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-[#E14D2A] focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Bio</label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows="2"
                placeholder="Tell the community a bit about you..."
                className="w-full p-2.5 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-[#E14D2A] focus:border-transparent"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#E14D2A] hover:bg-[#d04526] text-white rounded-xl text-sm font-medium transition-colors disabled:opacity-70"
            >
              {saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
              {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Profile'}
            </button>
          </form>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-zinc-900">Your Polls ({myPolls.length})</h2>
            <Link
              to="/create"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#E14D2A] hover:text-[#d04526]"
            >
              <Plus className="h-4 w-4" />
              New Poll
            </Link>
          </div>

          {myPolls.length === 0 ? (
            <div className="bg-white rounded-2xl border border-zinc-200/80 p-8 text-center text-sm text-zinc-500">
              You haven’t created any polls while signed in yet.
            </div>
          ) : (
            <div className="space-y-4">
              {myPolls.map((poll) => (
                <PollCard
                  key={poll.id}
                  poll={poll}
                  onDelete={(deletedId) => setMyPolls((prev) => prev.filter((p) => p.id !== deletedId))}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
