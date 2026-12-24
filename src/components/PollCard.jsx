import { Link } from 'react-router-dom';
import { Calendar, Users, MapPin } from 'lucide-react';

export default function PollCard({ poll }) {
  const totalVotes = poll.voteCount || poll.options.reduce((sum, option) => sum + (option.votes || 0), 0);

  return (
    <div className="bg-white rounded-lg shadow-sm border p-4 hover:shadow-md transition-shadow">
      <h3 className="font-semibold text-gray-900 mb-2">{poll.question}</h3>

      <div className="flex flex-wrap gap-2 mb-3">
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
          {poll.category}
        </span>
        {poll.city && (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <MapPin className="h-3 w-3 mr-1" />
            {poll.city}
          </span>
        )}
      </div>

      <div className="space-y-2 mb-3">
        {poll.options.slice(0, 2).map((option) => {
          const percentage = totalVotes > 0 ? Math.round((option.votes / totalVotes) * 100) : 0;
          return (
            <div key={option.id} className="flex items-center">
              <div className="w-3/4">
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full"
                    style={{ width: `${percentage}%` }}
                  ></div>
                </div>
              </div>
              <div className="w-1/4 text-right text-sm font-medium text-gray-700">
                {percentage}%
              </div>
            </div>
          );
        })}
        {poll.options.length > 2 && (
          <p className="text-sm text-gray-500">+{poll.options.length - 2} more options</p>
        )}
      </div>

      <div className="flex justify-between items-center text-sm text-gray-500">
        <div className="flex items-center">
          <Users className="h-4 w-4 mr-1" />
          <span>{totalVotes} votes</span>
        </div>
        {poll.expiresAt && (
          <div className="flex items-center">
            <Calendar className="h-4 w-4 mr-1" />
            <span>Expires soon</span>
          </div>
        )}
      </div>

      <Link
        to={`/poll/${poll.id}`}
        className="mt-3 inline-block text-blue-600 hover:text-blue-800 text-sm font-medium"
      >
        View Details
      </Link>
    </div>
  );
}