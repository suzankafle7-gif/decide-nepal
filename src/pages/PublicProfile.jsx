import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  User,
  Plus,
  Check,
  Edit3,
  X,
  Bookmark,
  Vote,
  BarChart3,
  Upload,
  Heart,
  MessageCircle,
  Share2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabaseClient';
import FollowButton from '../components/FollowButton';
import FollowersModal from '../components/FollowersModal';

export default function PublicProfile() {
  const { user, profile: currentUserProfile } = useAuth();
  const { userId } = useParams();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [myPolls, setMyPolls] = useState([]);
  const [votedPolls, setVotedPolls] = useState([]);
  const [savedPolls, setSavedPolls] = useState([]);
  const [activeTab, setActiveTab] = useState('polls');
  const [dataLoading, setDataLoading] = useState(false);
  const [showFollowersModal, setShowFollowersModal] = useState(false);
  const [showFollowingModal, setShowFollowingModal] = useState(false);

  useEffect(() => {
    if (!userId) return;

    const fetchProfileData = async () => {
      setLoading(true);
      setError(null);

      try {
        // Fetch profile data
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .single();

        if (profileError) throw profileError;
        if (!profileData) throw new Error('Profile not found');

        setProfile(profileData);

        // Fetch user's polls
        const [{ data: createdData }, { data: votesData }, { data: savedData }] =
          await Promise.all([
            supabase
              .from('polls_with_meta')
              .select('*')
              .eq('user_id', userId)
              .order('created_at', { ascending: false }),
            supabase
              .from('poll_votes')
              .select('poll_id')
              .eq('user_id', userId),
            supabase
              .from('saved_polls')
              .select('poll_id')
              .eq('user_id', userId),
          ]);

        setMyPolls(createdData || []);

        const votedIds = [...new Set((votesData || []).map((v) => v.poll_id).filter(Boolean))];
        const savedIds = [...new Set((savedData || []).map((s) => s.poll_id).filter(Boolean))];

        const [votedRes, savedRes] = await Promise.all([
          votedIds.length
            ? supabase
                .from('polls_with_meta')
                .select('*')
                .in('id', votedIds)
                .order('created_at', { ascending: false })
            : Promise.resolve({ data: [] }),
          savedIds.length
            ? supabase
                .from('polls_with_meta')
                .select('*')
                .in('id', savedIds)
                .order('created_at', { ascending: false })
            : Promise.resolve({ data: [] }),
        ]);

        setVotedPolls(votedRes.data || []);
        setSavedPolls(savedRes.data || []);
      } catch (err) {
        setError(err.message);
        console.error('Error fetching profile:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchProfileData();
  }, [userId]);

  const currentList =
    activeTab === 'polls' ? myPolls : activeTab === 'votes' ? votedPolls : savedPolls;

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-6">
        <p className="text-sm text-zinc-500">Loading profile...</p>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl border border-zinc-200/80 p-8 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 mx-auto rounded-full bg-red-50 text-red-600 flex items-center justify-center">
            <User className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-zinc-900">Profile Not Found</h1>
          <p className="text-sm text-zinc-500">
            {error || 'The requested profile could not be found.'}
          </p>
          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0f294a] hover:bg-[#173b69] text-white rounded-xl text-sm font-medium"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Feed
          </button>
        </div>
      </div>
    );
  }

  const displayName = profile.full_name || profile.username || 'User';
  const initials = (displayName || profile.email || '?')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-zinc-50">
      {/* Dedicated Top Bar */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-zinc-200/80">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 text-sm font-medium text-zinc-700 hover:text-[#0f294a]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
          <span className="text-sm font-bold text-[#0f294a]">Profile</span>
          <div className="w-6" /> {/* Spacer for alignment */}
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {/* Profile Header Card */}
        <section className="bg-white rounded-2xl border border-zinc-200/80 overflow-hidden shadow-sm">
          <div className="h-24 bg-gradient-to-r from-[#0f294a] via-[#1c3d6e] to-[#b91c3c]" />
          <div className="px-6 pb-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-10 mb-4">
              <div className="w-20 h-20 rounded-full bg-[#0f294a] text-white border-4 border-white shadow-md flex items-center justify-center font-bold text-2xl">
                {initials}
              </div>
              <div className="flex items-center gap-2">
                {currentUserProfile?.id !== userId && (
                  <FollowButton userId={userId} username={profile.username} />
                )}
                <button
                  onClick={() => navigate('/')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-zinc-600 hover:text-[#0f294a] border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-colors"
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  Home
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-zinc-900">{displayName}</h1>
                {profile.city && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-100 text-zinc-700">
                    <MapPin className="h-3 w-3 text-[#b91c3c]" />
                    {profile.city}
                  </span>
                )}
              </div>
              {profile.username && (
                <p className="text-sm text-zinc-500">@{profile.username}</p>
              )}
              {profile.bio && <p className="text-sm text-zinc-700 pt-1">{profile.bio}</p>}
            </div>

            {/* Stats */}
            <div className="flex gap-4 mt-4 pt-4 border-t border-zinc-100">
              <button
                onClick={() => setShowFollowersModal(true)}
                className="text-center flex-1"
              >
                <div className="text-lg font-bold text-zinc-900">{profile.follower_count || 0}</div>
                <div className="text-xs text-zinc-500">Followers</div>
              </button>
              <button
                onClick={() => setShowFollowingModal(true)}
                className="text-center flex-1"
              >
                <div className="text-lg font-bold text-zinc-900">{profile.following_count || 0}</div>
                <div className="text-xs text-zinc-500">Following</div>
              </button>
              <div className="text-center">
                <div className="text-lg font-bold text-zinc-900">{myPolls.length}</div>
                <div className="text-xs text-zinc-500">Polls</div>
              </div>
            </div>
          </div>
        </section>

        {/* Pill Tabs */}
        <section className="space-y-4">
          <div className="flex gap-2 bg-zinc-200/60 p-1 rounded-xl w-fit">
            {[
              { id: 'polls', label: `Polls (${myPolls.length})` },
              { id: 'votes', label: `Votes (${votedPolls.length})` },
              { id: 'saved', label: `Saved (${savedPolls.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  activeTab === tab.id
                    ? 'bg-white text-[#0f294a] shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {dataLoading ? (
            <div className="bg-white rounded-2xl border border-zinc-200/80 p-8 text-center text-sm text-zinc-500">
              Loading...
            </div>
          ) : currentList.length === 0 ? (
            <div className="bg-white rounded-2xl border border-zinc-200/80 p-8 text-center text-sm text-zinc-500">
              {activeTab === 'polls' && 'This user hasn\'t created any polls yet.'}
              {activeTab === 'votes' && 'This user hasn\'t voted on any polls yet.'}
              {activeTab === 'saved' && 'This user hasn\'t saved any polls yet.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentList.map((poll) => {
                const isClosed = poll.is_expired || poll.is_closed;
                return (
                  <Link
                    key={poll.id}
                    to={`/poll/${poll.id}`}
                    className="bg-white rounded-2xl border border-zinc-200/80 p-4 hover:border-[#0f294a]/30 hover:shadow-sm transition-all flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#0f294a]/10 text-[#0f294a] truncate">
                          {poll.category || 'General'}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                            isClosed
                              ? 'bg-zinc-100 text-zinc-500'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {isClosed ? 'Closed' : 'Active'}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-zinc-900 line-clamp-2">
                        {poll.question}
                      </h3>
                    </div>
                    <div className="flex items-center justify-between text-xs text-zinc-500 pt-2 border-t border-zinc-100">
                      <span>{poll.city || 'Nepal'}</span>
                      <span className="font-medium text-zinc-700">
                        {poll.vote_count || 0} votes
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Modals */}
      <FollowersModal
        isOpen={showFollowersModal}
        onClose={() => setShowFollowersModal(false)}
        userId={userId}
        type="followers"
      />
      <FollowersModal
        isOpen={showFollowingModal}
        onClose={() => setShowFollowingModal(false)}
        userId={userId}
        type="following"
      />
    </div>
  );
}