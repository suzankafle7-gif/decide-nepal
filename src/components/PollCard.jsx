import { Link } from 'react-router-dom';
import { Calendar, Users, MapPin, Share2, Flag } from 'lucide-react';
import { useState } from 'react';

export default function PollCard({ poll }) {
  const [userVote, setUserVote] = useState(null);
  const [isVoting, setIsVoting] = useState(false);

  const totalVotes = poll.voteCount || poll.options.reduce((sum, option) => sum + (option.votes || 0), 0);

  // Find the winning option
  const winningOption = poll.options.reduce((max, option) =>
    option.votes > max.votes ? option : max,
    { votes: 0 }
  );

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

  return (
    <div className="bg-white rounded-2xl border border-zinc-200/80 p-4 hover:shadow-md transition-all">
      {/* Header Row */}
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

      {/* Question Text */}
      <h3 className="text-[20px] font-bold leading-snug text-zinc-900 mb-4">
        {poll.question}
      </h3>

      {/* Image if exists */}
      {poll.image_url && (
        <div className="mb-4">
          <img
            src={poll.image_url}
            alt="Poll related"
            className="rounded-xl object-cover w-full max-h-96"
          />
        </div>
      )}

      {/* Voting Buttons */}
      <div className="space-y-3 mb-4">
        {poll.options.map((option) => {
          const percentage = totalVotes > 0 ? Math.round((option.votes / totalVotes) * 100) : 0;
          const isSelected = userVote === option.id;
          const isWinning = option.id === winningOption.id;

          return (
            <button
              key={option.id}
              onClick={() => handleVote(option.id)}
              disabled={isVoting}
              className={`w-full text-left p-3 rounded-xl border transition-all ${
                isSelected
                  ? 'border-[#E14D2A] bg-[#E14D2A]/10'
                  : 'border-zinc-200 hover:border-zinc-900 hover:bg-zinc-50'
              } ${isVoting ? 'opacity-75 cursor-not-allowed' : ''}`}
            >
              <div className="flex items-center justify-between">
                <span className="font-medium">{option.text}</span>
                {isSelected && (
                  <svg className="h-5 w-5 text-[#E14D2A]" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
              </div>

              <div className="mt-2">
                <div className="h-6 bg-zinc-200/70 rounded-full overflow-hidden relative">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isWinning ? 'bg-[#E14D2A]/15' : 'bg-zinc-200/70'
                    }`}
                    style={{ width: `${percentage}%` }}
                  ></div>
                  <span className="absolute inset-y-0 left-0 flex items-center pl-2 text-xs font-medium text-zinc-700">
                    {option.text}
                  </span>
                </div>
              </div>

              <div className="flex justify-between items-center mt-1">
                <span className="text-sm font-medium text-zinc-700">
                  {percentage}%
                </span>
                {isSelected && (
                  <span className="text-xs font-medium text-[#E14D2A]">Voted</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Footer Row */}
      <div className="flex justify-between items-center text-sm text-zinc-500">
        <div className="flex items-center space-x-2">
          <Users className="h-4 w-4" />
          <span>{totalVotes} votes</span>
        </div>
        <Link
          to={`/poll/${poll.id}`}
          className="text-[#E14D2A] hover:text-[#d04526] font-medium text-sm"
        >
          View details
        </Link>
      </div>
    </div>
  );
}