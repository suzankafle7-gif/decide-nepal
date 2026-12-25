import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  LogOut,
  Trash2,
  ExternalLink,
  BarChart3,
  CheckCircle2,
  Settings,
  Save,
  Loader2,
  PlusCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

export default function ProfilePage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('polls'); // 'polls' | 'votes' | 'settings'
  const [myPolls, setMyPolls] = useState([]);
  const [myVotes, setMyVotes] = useState([]);
  const [loading, setLoading] = useState(true);

  // Settings state
  const [fullName, setFullName] = useState(
    user?.user_metadata?.full_name || user?.email?.split('@')[0] || ''
  );
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  useEffect(() => {
    if (!user) return;
    fetchProfileData();
  }, [user]);

  const fetchProfileData = async () => {
    setLoading(true);
    try {
      const [{ data: pollsData }, { data: votesData }] = await Promise.all([
        supabase
          .from('polls')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('poll_votes')
          .select('*, polls(id, question, category, city)')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
      ]);

      setMyPolls(pollsData || []);
      setMyVotes(votesData || []);
    } catch (err) {
      console.error('Error loading profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePoll = async (pollId) => {
    if (!window.confirm('Delete this poll permanently?')) return;
    const { error } = await supabase
      .from('polls')
      .delete()
      .eq('id', pollId)
      .eq('user_id', user.id);

    if (!error) {
      setMyPolls((prev) => prev.filter((p) => p.id !== pollId));
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveMessage('');
    try {
      const { error } = await supabase.auth.updateUser({
        data: { full_name: fullName.trim() },
      });
      if (error) throw error;

      // Best-effort sync to public.profiles if the table has a matching row
      await supabase
        .from('profiles')
        .upsert({ id: user.id, full_name: fullName.trim() });

      setSaveMessage('Profile updated.');
    } catch (err) {
      setSaveMessage(err.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const initials = (fullName || user?.email || 'U')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="max-w-3xl mx-auto w-full px-4 py-6 space-y-6">
      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-zinc-200/70 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          <div className="h-16 w-16 rounded-full bg-[#E14D2A]/10 text-[#E14D2A] flex items-center justify-center text-xl font-bold flex-shrink-0">
            {initials}
          </div>
          <div>
            <h1 className="text-xl font-bold text-zinc-900">
              {fullName || 'Decide Nepal User'}
            </h1>
            <p className="text-sm text-zinc-500">{user?.email}</p>
            <div className="flex items-center space-x-4 mt-2 text-xs font-medium text-zinc-600">
              <span>
                <strong className="text-zinc-900">{myPolls.length}</strong> Polls
              </span>
              <span>
                <strong className="text-zinc-900">{myVotes.length}</strong> Votes
              </span>
            </div>
          </div>
        </div>

        <button
          onClick={handleSignOut}
          className="flex items-center justify-center space-x-2 px-4 py-2 rounded-lg border border-zinc-200 text-zinc-700 hover:bg-zinc-100 text-sm font-medium transition-colors"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex space-x-2 border-b border-zinc-200/70 pb-2">
        {[
          { id: 'polls', label: 'My Polls', icon: BarChart3 },
          { id: 'votes', label: 'My Votes', icon: CheckCircle2 },
          { id: 'settings', label: 'Settings', icon: Settings },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-[#E14D2A] text-white'
                : 'text-zinc-600 hover:bg-zinc-100'
            }`}
          >
            <tab.icon className="h-4 w-4" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {loading ? (
        <div className="flex items-center justify-center py-12 text-zinc-500">
          <Loader2 className="h-5 w-5 animate-spin mr-2" />
          Loading profile...
        </div>
      ) : activeTab === 'polls' ? (
        <div className="space-y-3">
          {myPolls.length === 0 ? (
            <div className="bg-white rounded-2xl border border-zinc-200/70 p-8 text-center space-y-3">
              <p className="text-zinc-600 text-sm">You haven't created any polls yet.</p>
              <Link
                to="/create"
                className="inline-flex items-center space-x-2 bg-[#E14D2A] hover:bg-[#d04526] text-white px-4 py-2 rounded-lg text-sm font-medium"
              >
                <PlusCircle className="h-4 w-4" />
                <span>Ask Your First Question</span>
              </Link>
            </div>
          ) : (
            myPolls.map((poll) => (
              <div
                key={poll.id}
                className="bg-white rounded-xl border border-zinc-200/70 p-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center space-x-2 text-xs text-zinc-500 mb-1">
                    {poll.category && (
                      <span className="text-[#E14D2A] font-medium">{poll.category}</span>
                    )}
                    {poll.city && <span>• {poll.city}</span>}
                  </div>
                  <Link
                    to={`/poll/${poll.id}`}
                    className="font-semibold text-zinc-900 hover:text-[#E14D2A] transition-colors truncate block"
                  >
                    {poll.question}
                  </Link>
                </div>
                <div className="flex items-center space-x-2 flex-shrink-0">
                  <Link
                    to={`/poll/${poll.id}`}
                    className="p-2 rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
                    title="View Poll"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Link>
                  <button
                    onClick={() => handleDeletePoll(poll.id)}
                    className="p-2 rounded-lg text-zinc-500 hover:bg-red-50 hover:text-red-600"
                    title="Delete Poll"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : activeTab === 'votes' ? (
        <div className="space-y-3">
          {myVotes.length === 0 ? (
            <div className="bg-white rounded-2xl border border-zinc-200/70 p-8 text-center">
              <p className="text-zinc-600 text-sm">You haven't voted on any polls yet.</p>
            </div>
          ) : (
            myVotes.map((vote) => (
              <div
                key={vote.id}
                className="bg-white rounded-xl border border-zinc-200/70 p-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-xs text-zinc-500 mb-1">
                    Voted on {new Date(vote.created_at).toLocaleDateString()}
                  </p>
                  <Link
                    to={`/poll/${vote.poll_id}`}
                    className="font-semibold text-zinc-900 hover:text-[#E14D2A] transition-colors truncate block"
                  >
                    {vote.polls?.question || 'View Poll'}
                  </Link>
                </div>
                <Link
                  to={`/poll/${vote.poll_id}`}
                  className="p-2 rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 flex-shrink-0"
                >
                  <ExternalLink className="h-4 w-4" />
                </Link>
              </div>
            ))
          )}
        </div>
      ) : (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white rounded-2xl border border-zinc-200/70 p-6 space-y-4"
        >
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">
              Display Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-[#E14D2A]/30 focus:border-[#E14D2A]"
              placeholder="Your name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-500 cursor-not-allowed"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-sm text-zinc-600">{saveMessage}</span>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center space-x-2 bg-[#E14D2A] hover:bg-[#d04526] disabled:opacity-60 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
