import { Link } from 'react-router-dom';
import { Users, MapPin, Share2, Trash2, Pencil, Check } from 'lucide-react';
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';

export default function PollCard({ poll, onDelete }) {
  const [options, setOptions] = useState(poll.options || []);
  const [voteCount, setVoteCount] = useState(
    poll.vote_count || poll.voteCount || (poll.options || []).reduce((sum, o) => sum + (o.votes || 0), 0)
  );
  const [userVote, setUserVote] = useState(null);
  const [isVoting, setIsVoting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [copied, setCopied] = useState(false);

  const storageKey = `decide_vote_${poll.id}`;

  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    if (saved) setUserVote(saved);
  }, [storageKey]);

  const hasOptionImages = options.some((option) => option.image_url);

  const winningOption = options.reduce(
    (max, option) => ((option.votes || 0) > (max.votes || 0) ? option : max),
    { votes: 0 }
  );

  const handleVote = async (optionId) => {
    if (isVoting || userVote === optionId) return;
    setIsVoting(true);

    const updatedOptions = options.map((opt) => {
      if (opt.id === optionId) {
        return { ...opt, votes: (opt.votes || 0) + 1 };
      }
      if (userVote && opt.id === userVote) {
        return { ...opt, votes: Math.max(0, (opt.votes || 0) - 1) };
      }
      return opt;
    });

    const newTotal = userVote ? voteCount : voteCount + 1;

    setOptions(updatedOptions);
    setVoteCount(newTotal);
    setUserVote(optionId);
    localStorage.setItem(storageKey, optionId);

    const { error } = await supabase
      .from('polls')
      .update({ options: updatedOptions, vote_count: newTotal })
      .eq('id', poll.id);

    if (error) {
      console.error('Vote update failed:', error);
    }
    setIsVoting(false);
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this poll permanently?')) return;
    setIsDeleting(true);
    const { error } = await supabase.from('polls').delete().eq('id', poll.id);
    if (error) {
      alert(`Failed to delete poll: ${error.message}`);
      setIsDeleting(false);
      return;
    }
    if (onDelete) {
      onDelete(poll.id);
    } else {
      window.location.reload();
    }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/poll/${poll.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      prompt('Copy this poll link:', url);
    }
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
        <div className="flex space-x-1">
          <button
            onClick={handleShare}
            title="Copy link"
            className="p-1.5 text-zinc-500 hover:text-zinc-700 rounded-full hover:bg-zinc-100 transition-colors"
          >
            {copied ? <Check className="h-4 w-4 text-green-600" /> : <Share2 className="h-4 w-4" />}
          </button>
          <Link
            to={`/edit/${poll.id}`}
            title="Edit poll"
            className="p-1.5 text-zinc-500 hover:text-zinc-700 rounded-full hover:bg-zinc-100 transition-colors"
          >
            <Pencil className="h-4 w-4" />
          </Link>
          <button
            onClick={handleDelete}
            disabled={isDeleting}
            title="Delete poll"
            className="p-1.5 text-zinc-500 hover:text-red-600 rounded-full hover:bg-red-50 transition-colors disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Question Text */}
      <h3 className="text-[20px] font-bold leading-snug text-zinc-900 mb-4">
        {poll.question}
      </h3>

      {/* Single legacy poll image if present */}
      {poll.image_url && !hasOptionImages && (
        <div className="mb-4">
          <img loading="lazy"
            src={poll.image_url}
            alt="Poll related"
            className="rounded-xl object-cover w-full max-h-96"
          />
        </div>
      )}

      {/* Voting Options: Side-by-side grid when options have images */}
      {hasOptionImages ? (
        <div className={`grid gap-3 mb-4 ${options.length === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2'}`}>
          {options.map((option) => {
            const percentage = voteCount > 0 ? Math.round(((option.votes || 0) / voteCount) * 100) : 0;
            const isSelected = userVote === option.id;
            const isWinning = option.id === winningOption.id && voteCount > 0;

            return (
              <button
                key={option.id}
                onClick={() => handleVote(option.id)}
                disabled={isVoting}
                className={`group text-left rounded-xl border overflow-hidden transition-all flex flex-col ${
                  isSelected
                    ? 'border-[#E14D2A] ring-2 ring-[#E14D2A]/20 bg-[#E14D2A]/5'
                    : 'border-zinc-200 hover:border-zinc-900 bg-white'
                } ${isVoting ? 'opacity-75 cursor-not-allowed' : ''}`}
              >
                <div className="relative w-full aspect-square bg-zinc-100 overflow-hidden">
                  {option.image_url ? (
                    <img loading="lazy"
                      src={option.image_url}
                      alt={option.text}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-400 text-xs">
                      No image
                    </div>
                  )}
                  {isSelected && (
                    <div className="absolute top-2 right-2 bg-[#E14D2A] text-white rounded-full p-1 shadow">
                      <Check className="h-3.5 w-3.5" />
                    </div>
                  )}
                </div>

                <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                  <span className="font-semibold text-sm text-zinc-900 leading-tight">
                    {option.text}
                  </span>
                  <div>
                    <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isSelected || isWinning ? 'bg-[#E14D2A]' : 'bg-zinc-400'
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <div className="flex justify-between items-center mt-1 text-xs">
                      <span className="font-medium text-zinc-700">{percentage}%</span>
                      <span className="text-zinc-500">{option.votes || 0} votes</span>
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3 mb-4">
          {options.map((option) => {
            const percentage = voteCount > 0 ? Math.round(((option.votes || 0) / voteCount) * 100) : 0;
            const isSelected = userVote === option.id;
            const isWinning = option.id === winningOption.id && voteCount > 0;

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
                  {isSelected && <Check className="h-5 w-5 text-[#E14D2A]" />}
                </div>
                <div className="mt-2">
                  <div className="h-2.5 bg-zinc-200/70 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isSelected || isWinning ? 'bg-[#E14D2A]' : 'bg-zinc-400'
                      }`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
                <div className="flex justify-between items-center mt-1">
                  <span className="text-sm font-medium text-zinc-700">{percentage}%</span>
                  <span className="text-xs text-zinc-500">{option.votes || 0} votes</span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Footer Row */}
      <div className="flex justify-between items-center text-sm text-zinc-500">
        <div className="flex items-center space-x-2">
          <Users className="h-4 w-4" />
          <span>{voteCount} votes</span>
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
