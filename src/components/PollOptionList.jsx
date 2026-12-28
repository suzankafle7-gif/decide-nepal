import { Check, Image as ImageIcon } from 'lucide-react';
import { normalizePollOptions, hasOptionImages } from '../lib/pollHelpers';

export default function PollOptionList({
  options: rawOptions,
  selectedOption,
  voteCount,
  voteCountsByOption,
  isClosed,
  voting,
  showResults,
  showVoteCount = false,
  onVote,
}) {
  const options = normalizePollOptions(rawOptions);
  const visualMode = hasOptionImages(options);

  if (options.length === 0) return null;

  // Identify winning option(s) when results are displayed so the leader subtly stands out
  const maxVotes = showResults
    ? options.reduce((max, _, idx) => {
        const c = voteCountsByOption[idx] || voteCountsByOption[String(idx)] || 0;
        return Math.max(max, c);
      }, 0)
    : 0;

  if (visualMode) {
    return (
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        {options.map((opt, idx) => {
          const count = voteCountsByOption[idx] || voteCountsByOption[String(idx)] || 0;
          const pct = voteCount > 0 ? Math.round((count / voteCount) * 100) : 0;
          const isSelected =
            selectedOption !== null &&
            selectedOption !== undefined &&
            String(selectedOption) === String(idx);
          const isLeader = showResults && maxVotes > 0 && count === maxVotes;

          return (
            <button
              key={opt.id || idx}
              type="button"
              onClick={() => onVote(idx)}
              disabled={isClosed || voting}
              aria-pressed={isSelected}
              className={`group/opt dn-poll-option dn-focus-ring flex flex-col text-left rounded-xl border overflow-hidden bg-white ${
                isSelected
                  ? 'border-[#2563eb] ring-2 ring-[#2563eb]/25 text-[#0b1f3a]'
                  : isLeader
                  ? 'border-[#0b1f3a]/35 text-[#0b1f3a]'
                  : 'border-slate-200/90 text-slate-800 hover:border-[#2563eb]/40'
              } ${isClosed ? 'cursor-default opacity-95' : 'cursor-pointer'}`}
            >
              {/* Fixed 4:3 media frame — zero layout shift */}
              <div className="relative w-full aspect-[4/3] bg-slate-100 overflow-hidden">
                {opt.image_url ? (
                  <img
                    src={opt.image_url}
                    alt={opt.text}
                    loading="lazy"
                    className="dn-option-img h-full w-full object-cover"
                  />
                ) : (
                  <div className="h-full w-full flex flex-col items-center justify-center gap-1 bg-slate-50 text-slate-400 px-3 text-center">
                    <ImageIcon className="h-5 w-5" />
                    <span className="text-[11px] font-medium line-clamp-2 text-slate-500">
                      {opt.text}
                    </span>
                  </div>
                )}

                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#2563eb] text-white shadow-sm ring-2 ring-white"
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                )}
              </div>

              {/* Label + animated vote fill bar footer */}
              <div className="relative flex-1 w-full min-h-[50px] px-3 py-2.5 flex items-center justify-between gap-2 overflow-hidden bg-white">
                <span
                  aria-hidden="true"
                  className={`dn-vote-bar pointer-events-none absolute inset-0 w-full ${
                    isSelected
                      ? 'bg-[#2563eb]/[0.14]'
                      : isLeader
                      ? 'bg-[#0b1f3a]/[0.09]'
                      : 'bg-slate-100/95'
                  }`}
                  style={{
                    transform: `scaleX(${showResults ? pct / 100 : 0})`,
                    opacity: showResults ? 1 : 0,
                  }}
                />
                <span
                  className={`relative text-[13px] leading-snug line-clamp-2 min-w-0 ${
                    isSelected || isLeader
                      ? 'font-bold text-[#0b1f3a]'
                      : 'font-medium text-slate-800'
                  }`}
                >
                  {opt.text}
                </span>
                <span
                  className={`relative shrink-0 text-right text-[12px] font-bold tabular-nums transition-opacity duration-200 ${
                    showResults ? 'opacity-100' : 'opacity-0'
                  } ${
                    isSelected
                      ? 'text-[#2563eb]'
                      : isLeader
                      ? 'text-[#0b1f3a]'
                      : 'text-slate-600'
                  }`}
                >
                  {showResults ? (showVoteCount ? `${pct}% (${count})` : `${pct}%`) : ''}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    );
  }

  // Compact text-only layout (never renders empty image containers)
  return (
    <div className="space-y-2">
      {options.map((opt, idx) => {
        const count = voteCountsByOption[idx] || voteCountsByOption[String(idx)] || 0;
        const pct = voteCount > 0 ? Math.round((count / voteCount) * 100) : 0;
        const isSelected =
          selectedOption !== null &&
          selectedOption !== undefined &&
          String(selectedOption) === String(idx);
        const isLeader = showResults && maxVotes > 0 && count === maxVotes;

        return (
          <button
            key={opt.id || idx}
            type="button"
            onClick={() => onVote(idx)}
            disabled={isClosed || voting}
            aria-pressed={isSelected}
            className={`dn-poll-option dn-focus-ring w-full min-h-[48px] text-left px-4 py-3 rounded-xl border text-[14px] overflow-hidden bg-white ${
              isSelected
                ? 'border-[#2563eb] ring-2 ring-[#2563eb]/20 text-[#0b1f3a] font-semibold'
                : isLeader
                ? 'border-[#0b1f3a]/30 text-[#0b1f3a] font-semibold'
                : 'border-slate-200/90 text-slate-800 hover:bg-slate-50/50'
            } ${isClosed ? 'cursor-default opacity-95' : 'cursor-pointer'}`}
          >
            <span
              aria-hidden="true"
              className={`dn-vote-bar pointer-events-none absolute inset-0 w-full ${
                isSelected
                  ? 'bg-[#2563eb]/[0.14]'
                  : isLeader
                  ? 'bg-[#0b1f3a]/[0.08]'
                  : 'bg-slate-100/90'
              }`}
              style={{
                transform: `scaleX(${showResults ? pct / 100 : 0})`,
                opacity: showResults ? 1 : 0,
              }}
            />
            <span className="relative flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 min-w-0">
                {isSelected && (
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#2563eb] text-white shadow-xs">
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  </span>
                )}
                <span className="leading-snug">{opt.text}</span>
              </span>
              <span
                className={`min-w-[3.5rem] text-right text-[12px] font-bold tabular-nums shrink-0 transition-opacity duration-200 ${
                  showResults ? 'opacity-100' : 'opacity-0'
                } ${
                  isSelected
                    ? 'text-[#2563eb]'
                    : isLeader
                    ? 'text-[#0b1f3a]'
                    : 'text-slate-600'
                }`}
              >
                {showResults ? (showVoteCount ? `${pct}% (${count})` : `${pct}%`) : ''}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
