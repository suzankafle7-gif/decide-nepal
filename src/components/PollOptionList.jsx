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

          return (
            <button
              key={opt.id || idx}
              type="button"
              onClick={() => onVote(idx)}
              disabled={isClosed || voting}
              aria-pressed={isSelected}
              className={`group/opt dn-poll-option dn-focus-ring flex flex-col text-left rounded-xl border overflow-hidden bg-white ${
                isSelected
                  ? 'border-[#0f294a] ring-2 ring-[#0f294a]/25 text-zinc-950'
                  : 'border-zinc-200/90 text-zinc-800 hover:border-zinc-300'
              } ${isClosed ? 'cursor-default opacity-95' : 'cursor-pointer'}`}
            >
              {/* Fixed 4:3 media frame — zero layout shift */}
              <div className="relative w-full aspect-[4/3] bg-zinc-100 overflow-hidden">
                {opt.image_url ? (
                  <img
                    src={opt.image_url}
                    alt={opt.text}
                    loading="lazy"
                    className="dn-option-img h-full w-full object-cover"
                  />
                ) : (
                  <div className="h-full w-full flex flex-col items-center justify-center gap-1 bg-zinc-50 text-zinc-400 px-3 text-center">
                    <ImageIcon className="h-5 w-5" />
                    <span className="text-[11px] font-medium line-clamp-2 text-zinc-500">
                      {opt.text}
                    </span>
                  </div>
                )}

                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#0f294a] text-white shadow-sm ring-2 ring-white"
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                )}
              </div>

              {/* Label + animated vote fill bar footer */}
              <div className="relative flex-1 w-full min-h-[48px] px-3 py-2.5 flex items-center justify-between gap-2 overflow-hidden bg-white">
                <span
                  aria-hidden="true"
                  className={`dn-vote-bar pointer-events-none absolute inset-0 w-full ${
                    isSelected ? 'bg-[#0f294a]/[0.14]' : 'bg-zinc-100/95'
                  }`}
                  style={{
                    transform: `scaleX(${showResults ? pct / 100 : 0})`,
                    opacity: showResults ? 1 : 0,
                  }}
                />
                <span
                  className={`relative text-[13px] leading-snug line-clamp-2 min-w-0 ${
                    isSelected ? 'font-semibold text-zinc-950' : 'font-medium text-zinc-800'
                  }`}
                >
                  {opt.text}
                </span>
                <span
                  className={`relative shrink-0 text-right text-[12px] font-semibold tabular-nums transition-opacity duration-200 ${
                    showResults ? 'opacity-100' : 'opacity-0'
                  } ${isSelected ? 'text-[#0f294a]' : 'text-zinc-600'}`}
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

        return (
          <button
            key={opt.id || idx}
            type="button"
            onClick={() => onVote(idx)}
            disabled={isClosed || voting}
            aria-pressed={isSelected}
            className={`dn-poll-option dn-focus-ring w-full min-h-[48px] text-left px-4 py-3 rounded-xl border text-[14px] overflow-hidden bg-white ${
              isSelected
                ? 'border-[#0f294a] ring-1 ring-[#0f294a]/20 text-zinc-950 font-semibold'
                : 'border-zinc-200/90 text-zinc-800 hover:border-zinc-300 hover:bg-zinc-50/40'
            } ${isClosed ? 'cursor-default opacity-90' : 'cursor-pointer'}`}
          >
            <span
              aria-hidden="true"
              className={`dn-vote-bar pointer-events-none absolute inset-0 w-full ${
                isSelected ? 'bg-[#0f294a]/[0.13]' : 'bg-zinc-100/95'
              }`}
              style={{
                transform: `scaleX(${showResults ? pct / 100 : 0})`,
                opacity: showResults ? 1 : 0,
              }}
            />
            <span className="relative flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 min-w-0">
                {isSelected && (
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#0f294a] text-white">
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  </span>
                )}
                <span className="leading-snug">{opt.text}</span>
              </span>
              <span
                className={`min-w-[3.25rem] text-right text-[12px] font-semibold tabular-nums shrink-0 transition-opacity duration-200 ${
                  showResults ? 'opacity-100' : 'opacity-0'
                } ${isSelected ? 'text-[#0f294a]' : 'text-zinc-600'}`}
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
