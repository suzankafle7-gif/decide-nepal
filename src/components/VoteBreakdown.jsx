import { useState } from 'react';
import { Users } from 'lucide-react';

export default function VoteBreakdown({ poll, onVote, userVote, isVoting }) {
  const totalVotes = poll.voteCount || poll.options.reduce((sum, option) => sum + (option.votes || 0), 0);

  return (
    <div className="space-y-4">
      {poll.options.map((option) => {
        const percentage = totalVotes > 0 ? Math.round((option.votes / totalVotes) * 100) : 0;
        const isSelected = userVote === option.id;

        return (
          <div key={option.id} className="space-y-2">
            <button
              onClick={() => onVote(option.id)}
              disabled={isVoting}
              className={`w-full text-left p-4 rounded-lg border transition-colors ${
                isSelected
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              } ${isVoting ? 'opacity-75 cursor-not-allowed' : ''}`}
            >
              <div className="flex items-center justify-between">
                <span className="font-medium text-gray-900">{option.text}</span>
                <span className="text-sm font-medium text-gray-700">{percentage}%</span>
              </div>

              <div className="mt-2">
                <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      isSelected ? 'bg-blue-600' : 'bg-blue-400'
                    }`}
                    style={{ width: `${percentage}%` }}
                  ></div>
                </div>
              </div>
            </button>

            <div className="flex items-center text-sm text-gray-500 ml-4">
              <Users className="h-4 w-4 mr-1" />
              <span>{option.votes} votes</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}