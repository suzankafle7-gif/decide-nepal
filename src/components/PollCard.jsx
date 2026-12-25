import { Link } from 'react-router-dom';
import { Calendar, Users, MapPin, Share2 } from 'lucide-react';
import React from 'react';

export default function PollCard({ poll }) {
  const totalVotes = poll.voteCount || poll.options.reduce((sum, option) => sum + (option.votes || 0), 0);

  // Find the winning option
  const winningOption = poll.options.reduce((max, option) =>
    option.votes > max.votes ? option : max,
    { votes: 0 }
  );

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-zinc-200/80 p-5 hover:shadow-md transition-all">
      <h3 className="font-semibold text-gray-900 mb-3">{poll.question}</h3>

      <div className="flex flex-wrap gap-2 mb-3">
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
          {poll.category}
        </span>
        {poll.city && (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
            <MapPin className="h-3 w-3 mr-1" />
            {poll.city}
          </span>
        )}
      </div>

      <div className="space-y-3 mb-4">
        {poll.options.map((option) => {
          const percentage = totalVotes > 0 ? Math.round((option.votes / totalVotes) * 100) : 0;
          const isWinning = option.id === winningOption.id;

          return (
            <div key={option.id} className="flex items-center">
              <div className="w-3/4 pr-2">
                <div className="h-6 bg-gray-200 rounded-full overflow-hidden relative">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isWinning ? 'bg-indigo-600' : 'bg-indigo-300'
                    }`}
                    style={{ width: `${percentage}%` }}
                  ></div>
                  {option.text && (
                    <span className="absolute inset-y-0 left-0 flex items-center pl-2 text-xs font-medium text-gray-700">
                      {option.text}
                    </span>
                  )}
                </div>
              </div>
              <div className={`w-1/4 text-right text-sm font-semibold ${
                isWinning ? 'text-indigo-700' : 'text-gray-700'
              }`}>
                {percentage}%
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex justify-between items-center text-sm text-zinc-500">
        <div className="flex items-center space-x-2">
          <Users className="h-4 w-4" />
          <span>{totalVotes} votes</span>
        </div>
        <button className="text-zinc-400 hover:text-indigo-600 transition-colors">
          <Share2 className="h-4 w-4" />
        </button>
      </div>

      <Link
        to={`/poll/${poll.id}`}
        className="mt-3 inline-block text-indigo-600 hover:text-indigo-800 text-sm font-medium"
      >
        View Details
      </Link>
    </div>
  );
}