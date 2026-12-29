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
              className={`group/opt dn-poll-option dn-focus-ring flex flex-col text-left rounded-xl border overflow-hidden ${
                isSelected
                  ? 'border-[#526FF0] ring-2 ring-[#526FF0]/30 text-[#101F3A] dark:text-white'
                  : isLeader
                  ? 'border-[#101F3A]/35 dark:border-[#526FF0]/45 text-[#101F3A] dark:text-white'
                  : 'border-slate-200/90 dark:border-slate-700/80 text-slate-800 dark:text-slate-200 hover:border-[#526FF0]/50'
              } ${isClosed ? 'cursor-default opacity-95' : 'cursor-pointer'}`}
            >
              {/* Fixed 4:3 media frame — zero layout shift */}
              <div className="relative w-full aspect-[4/3] bg-[#F2F4F8] dark:bg-[#0D172B] overflow-hidden">
                {opt.image_url ? (
                  <img
                    src={opt.image_url}
                    alt={opt.text}
                    loading="lazy"
                    className="dn-option-img h-full w-full object-cover"
                  />
                ) : (
                  <div className="h-full w-full flex flex-col items-center justify-center gap-1 bg-[#F2F4F8] dark:bg-[#0D172B] text-slate-400 px-3 text-center">
                    <ImageIcon className="h-5 w-5" />
                    <span className="text-[11px] font-medium line-clamp-2 text-slate-500">
                      {opt.text}
                    </span>
                  </div>
                )}

                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#526FF0] text-white shadow-sm ring-2 ring-white dark:ring-[#121D33]"
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                )}
              </div>

              {/* Label + animated vote fill bar footer */}
              <div className="relative flex-1 w-full min-h-[52px] px-3 py-2.5 flex items-center justify-between gap-2 overflow-hidden bg-white dark:bg-[#121D33]">
                <span
                  aria-hidden="true"
                  className={`dn-vote-bar pointer-events-none absolute inset-0 w-full ${
                    isSelected
                      ? 'bg-[#526FF0]/[0.18] dark:bg-[#526FF0]/[0.28]'
                      : isLeader
                      ? 'bg-[#101F3A]/[0.09] dark:bg-[#526FF0]/[0.14]'
                      : 'bg-[#F2F4F8] dark:bg-white/[0.04]'
                  }`}
                  style={{
                    transform: `scaleX(${showResults ? pct / 100 : 0})`,
                    opacity: showResults ? 1 : 0,
                  }}
                />
                {showResults && (isSelected || isLeader) && (
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full ${
                      isSelected ? 'bg-[#526FF0]' : 'bg-[#101F3A]/60 dark:bg-[#8EA2FF]'
                    }`}
                  />
                )}
                <span
                  className={`relative text-[13px] leading-snug line-clamp-2 min-w-0 ${
                    isSelected || isLeader
                      ? 'font-bold text-[#101F3A] dark:text-white'
                      : 'font-medium text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {opt.text}
                </span>
                <span
                  className={`relative shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-bold dn-tabular transition-opacity duration-200 ${
                    showResults ? 'opacity-100' : 'opacity-0'
                  } ${
                    isSelected
                      ? 'bg-[#526FF0]/15 text-[#526FF0] dark:bg-[#526FF0]/30 dark:text-[#C5D1FF]'
                      : isLeader
                      ? 'bg-[#101F3A]/10 text-[#101F3A] dark:bg-white/12 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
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
            className={`dn-poll-option dn-focus-ring w-full min-h-[48px] text-left px-4 py-3 rounded-xl border text-[14px] overflow-hidden ${
              isSelected
                ? 'border-[#526FF0] ring-2 ring-[#526FF0]/25 text-[#101F3A] dark:text-white font-semibold'
                : isLeader
                ? 'border-[#101F3A]/30 dark:border-[#526FF0]/45 text-[#101F3A] dark:text-white font-semibold'
                : 'border-slate-200/90 dark:border-slate-700/80 text-slate-800 dark:text-slate-200 hover:bg-[#F2F4F8]/60 dark:hover:bg-white/[0.04]'
            } ${isClosed ? 'cursor-default opacity-95' : 'cursor-pointer'}`}
          >
            <span
              aria-hidden="true"
              className={`dn-vote-bar pointer-events-none absolute inset-0 w-full ${
                isSelected
                  ? 'bg-[#526FF0]/[0.16] dark:bg-[#526FF0]/[0.28]'
                  : isLeader
                  ? 'bg-[#101F3A]/[0.09] dark:bg-[#526FF0]/[0.14]'
                  : 'bg-[#F2F4F8] dark:bg-white/[0.04]'
              }`}
              style={{
                transform: `scaleX(${showResults ? pct / 100 : 0})`,
                opacity: showResults ? 1 : 0,
              }}
            />
            {showResults && (isSelected || isLeader) && (
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute left-0 top-2 bottom-2 w-[3.5px] rounded-r-full ${
                  isSelected ? 'bg-[#526FF0]' : 'bg-[#101F3A]/65 dark:bg-[#8EA2FF]'
                }`}
              />
            )}
            <span className="relative flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2.5 min-w-0">
                {isSelected && (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#526FF0] text-white ring-2 ring-[#526FF0]/25 shadow-xs">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                )}
                <span className="leading-snug">{opt.text}</span>
              </span>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[12px] font-bold dn-tabular transition-opacity duration-200 ${
                  showResults ? 'opacity-100' : 'opacity-0'
                } ${
                  isSelected
                    ? 'bg-[#526FF0]/15 text-[#526FF0] dark:bg-[#526FF0]/30 dark:text-[#C5D1FF]'
                    : isLeader
                    ? 'bg-[#101F3A]/10 text-[#101F3A] dark:bg-white/12 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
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
