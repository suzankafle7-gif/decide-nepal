import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Share2, Flag, Heart, MessageCircle } from 'lucide-react';
import VoteBreakdown from '../components/VoteBreakdown';
import ShareModal from '../components/ShareModal';
import ReportModal from '../components/ReportModal';
import React from 'react';

export default function PollDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [poll, setPoll] = useState(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [userVote, setUserVote] = useState(null);
  const [isVoting, setIsVoting] = useState(false);

  // Mock data for demonstration
  useEffect(() => {
    // In a real app, this would fetch from the backend
    const mockPoll = {
      id: 1,
      question: "Which outfit is best for Dashain celebration?",
      category: "Fashion",
      city: "Kathmandu",
      options: [
        { id: 1, text: "Traditional Dhoti and Kurta", votes: 45 },
        { id: 2, text: "Modern Designer Dress", votes: 32 }
      ],
      voteCount: 77,
      createdAt: new Date().toISOString(),
      expiresAt: null
    };
    setPoll(mockPoll);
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

  const handleReport = () => {
    setShowReportModal(true);
  };

  if (!poll) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const totalVotes = poll.voteCount || poll.options.reduce((sum, option) => sum + (option.votes || 0), 0);

  return (
    <div className="max-w-3xl mx-auto">
      <button
        onClick={() => navigate('/')}
        className="mb-4 text-blue-600 hover:text-blue-800 flex items-center"
      >
        ← Back to polls
      </button>

      <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
        <div className="flex justify-between items-start mb-4">
          <h1 className="text-xl font-bold text-gray-900">{poll.question}</h1>
          <div className="flex space-x-2">
            <button
              onClick={() => setShowShareModal(true)}
              className="p-2 text-gray-500 hover:text-gray-700"
            >
              <Share2 className="h-5 w-5" />
            </button>
            <button
              onClick={handleReport}
              className="p-2 text-gray-500 hover:text-gray-700"
            >
              <Flag className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
            {poll.category}
          </span>
          {poll.city && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
              {poll.city}
            </span>
          )}
        </div>

        <p className="text-sm text-gray-500 mb-6">
          {totalVotes} votes • Created: {new Date(poll.createdAt).toLocaleDateString()}
        </p>

        <div className="mb-6">
          <VoteBreakdown poll={poll} onVote={handleVote} userVote={userVote} isVoting={isVoting} />
        </div>

        <div className="flex justify-center space-x-4">
          <button
            onClick={() => setShowShareModal(true)}
            className="flex items-center px-4 py-2 text-gray-700 hover:text-gray-900 border border-gray-300 rounded-md"
          >
            <Share2 className="h-4 w-4 mr-2" />
            Share
          </button>
          <button
            onClick={handleReport}
            className="flex items-center px-4 py-2 text-gray-700 hover:text-gray-900 border border-gray-300 rounded-md"
          >
            <Flag className="h-4 w-4 mr-2" />
            Report
          </button>
        </div>
      </div>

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
    </div>
  );
}