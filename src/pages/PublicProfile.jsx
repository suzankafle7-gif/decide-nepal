import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import RecentActivity from '../components/RecentActivity';
import FollowButton from '../components/FollowButton';
import PollCard from '../components/PollCard';

export default function PublicProfile() {
  const { user } = useAuth();
  const { username } = useParams();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('polls');

  useEffect(() => {
    const fetchProfileData = async () => {
      if (!username) {
        setError('No username provided');
        setLoading(false);
        return;
      }

      try {
        // Fetch user profile by username
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('username', username)
          .single();

        if (profileError) {
          if (profileError.code === 'PGRST116') {
            setError('User not found');
          } else {
            setError(profileError.message);
          }
          setLoading(false);
          return;
        }

        // Set the profile
        setProfile(profileData);

        // Fetch user's polls
        const { data: pollsData, error: pollsError } = await supabase
          .from('polls_with_meta')
          .select('*')
          .eq('user_id', profileData.id)
          .order('created_at', { ascending: false });

        if (pollsError) {
          setError(pollsError.message);
        } else {
          setPolls(pollsData || []);
        }

        setLoading(false);
      } catch (err) {
        setError(err.message);
        setLoading(false);
      }
    };

    fetchProfileData();
  }, [username]);

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-6">
        <p className="text-sm text-zinc-500">Loading profile...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-6 max-w-md text-center">
          <p className="text-sm text-red-600">{error}</p>
          <button
            onClick={() => navigate('/')}
            className="mt-4 px-4 py-2 bg-[#0f294a] hover:bg-[#173b69] text-white rounded-xl text-sm font-medium"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-6">
        <p className="text-sm text-zinc-500">Profile not found</p>
      </div>
    );
  }

  const displayName = profile.full_name || profile.user_metadata?.full_name || 'Decide Nepal Member';
  const initials = (displayName || profile.email || '?')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const followerCount = profile.follower_count || 0;
  const followingCount = profile.following_count || 0;

  return (
    <div className="min-h-screen bg-zinc-50">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-zinc-200/80">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 text-sm font-medium text-zinc-700 hover:text-[#0f294a]"
          >
            <span>←</span> Back
          </button>
          <span className="text-sm font-bold text-[#0f294a]">Profile</span>
          <div></div>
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
                {user && user.id !== profile.id && (
                  <FollowButton userId={profile.id} username={username} />
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-zinc-900">{displayName}</h1>
                {profile.city && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-100 text-zinc-700">
                    <span className="h-3 w-3 text-[#b91c3c]">📍</span>
                    {profile.city}
                  </span>
                )}
              </div>
              <p className="text-xs text-zinc-500">{profile.email}</p>
              {profile.bio && <p className="text-sm text-zinc-700 pt-1">{profile.bio}</p>}

              {/* Follower/Following counts */}
              <div className="flex gap-4 mt-3">
                <span className="text-sm font-medium text-zinc-700">
                  <span className="font-bold">{followerCount}</span> followers
                </span>
                <span className="text-sm font-medium text-zinc-700">
                  <span className="font-bold">{followingCount}</span> following
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Recent Activity */}
        <section>
          <h2 className="text-lg font-bold text-zinc-900 mb-4">Recent Activity</h2>
          <RecentActivity />
        </section>

        {/* Polls Section */}
        <section>
          <h2 className="text-lg font-bold text-zinc-900 mb-4">Polls</h2>

          {polls.length === 0 ? (
            <div className="bg-white rounded-2xl border border-zinc-200/80 p-8 text-center text-sm text-zinc-500">
              No polls created yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {polls.map((poll) => {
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
    </div>
  );
}