import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Share2, Flag, Heart, MessageCircle, MapPin, Users, Calendar } from 'lucide-react';
import VoteBreakdown from '../components/VoteBreakdown';
import ShareModal from '../components/ShareModal';
import ReportModal from '../components/ReportModal';
import Layout from '../components/Layout';
import { supabase } from '../lib/supabaseClient';

export default function PollDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [poll, setPoll] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [userVote, setUserVote] = useState(null);
  const [isVoting, setIsVoting] = useState(false);

  useEffect(() => {
    const fetchPoll = async () => {
      try {
        const { data, error } = await supabase
          .from('polls')
          .select('*')
          .eq('id', id)
          .single();

        if (error) {
          throw new Error(`Failed to fetch poll: ${error.message}`);
        }

        if (!data) {
          throw new Error('Poll not found');
        }

        setPoll(data);
        setLoading(false);
      } catch (err) {
        console.error('Error fetching poll:', err);
        setError(err.message);
        setLoading(false);
      }
    };

    fetchPoll();
  }, [id]);

  const handleVote = (optionId) => {
    if (userVote === optionId) return;

    setIsVoting(true);
    setUserVote(optionId);

    // Simulate API call
    setTimeout(() => {
      setIsVoting(false);
      // In a real app, this would update the backend
    }, 500);
  };

  const totalVotes = poll?.voteCount || (poll?.options?.reduce((sum, option) => sum + (option.votes || 0), 0) || 0);

  if (loading) {
    return (
      <Layout>
        <div className="flex-1">
          <div className="p-4">
            <div className="animate-pulse">
              <div className="h-6 bg-zinc-200 rounded w-1/3 mb-4"></div>
              <div className="h-4 bg-zinc-200 rounded w-full mb-2"></div>
              <div className="h-4 bg-zinc-200 rounded w-5/6 mb-2"></div>
              <div className="h-4 bg-zinc-200 rounded w-4/6 mb-6"></div>
              <div className="space-y-3">
                <div className="h-16 bg-zinc-200 rounded"></div>
                <div className="h-16 bg-zinc-200 rounded"></div>
              </div>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="flex-1">
          <div className="p-4">
            <button
              onClick={() => navigate(-1)}
              className="text-[#E14D2A] hover:text-[#d04526] mb-4 flex items-center"
            >
              ← Back to feed
            </button>

            <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg">
              Failed to load poll: {error}
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (!poll) {
    return (
      <Layout>
        <div className="flex-1">
          <div className="p-4">
            <button
              onClick={() => navigate(-1)}
              className="text-[#E14D2A] hover:text-[#d04526] mb-4 flex items-center"
            >
              ← Back to feed
            </button>

            <div className="bg-white rounded-xl shadow-md overflow-hidden p-6">
              <div className="text-center py-8">
                <h2 className="text-xl font-semibold text-zinc-900">Poll not found</h2>
              </div>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="flex-1">
        <div className="p-4">
          {/* Header */}
          <div className="mb-6">
            <button
              onClick={() => navigate(-1)}
              className="text-[#E14D2A] hover:text-[#d04526] mb-4 flex items-center"
            >
              ← Back to feed
            </button>

            <div className="flex justify-between items-start mb-3">
              <div className="flex items-center space-x-2">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#E14D2A]/10 text-[#E14D2A]">
                  {poll.category}
                </span>
                {poll.city && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-100 text-zinc-800">
                    <MapPin className="h-3 w-3 mr-1" />
                    {poll.city}
                  </span>
                )}
              </div>
              <div className="flex space-x-2">
                <button className="p-1.5 text-zinc-500 hover:text-zinc-700 rounded-full hover:bg-zinc-100 transition-colors">
                  <Share2 className="h-4 w-4" />
                </button>
                <button className="p-1.5 text-zinc-500 hover:text-zinc-700 rounded-full hover:bg-zinc-100 transition-colors">
                  <Flag className="h-4 w-4" />
                </button>
              </div>
            </div>

            <h1 className="text-xl font-bold text-zinc-900 mb-4">{poll.question}</h1>
          </div>

          {/* Image if exists */}
          {poll.image_url && (
            <div className="mb-6">
              <img
                src={poll.image_url}
                alt="Poll related"
                className="rounded-xl object-cover w-full max-h-96"
              />
            </div>
          )}

          {/* Vote Breakdown */}
          <div className="mb-6">
            <VoteBreakdown
              poll={poll}
              userVote={userVote}
              isVoting={isVoting}
              onVote={handleVote}
            />
          </div>

          {/* Poll Stats */}
          <div className="flex justify-between items-center text-sm text-zinc-500 mb-6">
            <div className="flex items-center space-x-2">
              <Users className="h-4 w-4" />
              <span>{totalVotes} votes</span>
            </div>
            <div className="flex items-center space-x-2">
              <Calendar className="h-4 w-4" />
              <span>Created just now</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-3 mb-6">
            <button className="flex-1 flex items-center justify-center space-x-2 bg-white border border-zinc-200 rounded-lg py-2.5 px-4 transition-colors hover:bg-zinc-50">
              <Heart className="h-4 w-4" />
              <span>Like</span>
            </button>
            <button className="flex-1 flex items-center justify-center space-x-2 bg-white border border-zinc-200 rounded-lg py-2.5 px-4 transition-colors hover:bg-zinc-50">
              <MessageCircle className="h-4 w-4" />
              <span>Comment</span>
            </button>
          </div>

          {/* Share Button */}
          <div className="mb-6">
            <button
              onClick={() => setShowShareModal(true)}
              className="w-full bg-[#E14D2A] hover:bg-[#d04526] text-white py-3 px-4 rounded-lg transition-colors font-medium"
            >
              Share Poll
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      {showShareModal && (
        <ShareModal
          poll={poll}
          onClose={() => setShowShareModal(false)}
        />
      )}

      {showReportModal && (
        <ReportModal
          poll={poll}
          onClose={() => setShowReportModal(false)}
        />
      )}
    </Layout>
  );
}