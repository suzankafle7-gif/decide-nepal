/**
 * Reusable Decide Nepal brand mark & lockup.
 * Renders the geometric D monogram (#1E293B light / #F8FAFC dark) with the single
 * #526FF0 diagonal accent bar, "Decide Nepal" wordmark, and optional pill-outlined
 * "EVERY OPINION MATTERS." slogan with zero box background.
 */
export function DecideNepalMark({ className = 'h-8 w-8', inverted = false }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`${className} shrink-0 ${
        inverted ? 'text-[#F8FAFC]' : 'text-[#1E293B] dark:text-[#F8FAFC]'
      }`}
    >
      {/* Geometric D monogram */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M9 7H22.5C32.7173 7 40 14.2827 40 24C40 33.7173 32.7173 41 22.5 41H9V7ZM17 14V34H22.2C28.1 34 32 29.9 32 24C32 18.1 28.1 14 22.2 14H17Z"
        fill="currentColor"
      />
      {/* Single Electric Blue #526FF0 diagonal accent bar */}
      <path
        d="M11.5 36.5L34.5 13.5"
        stroke="#526FF0"
        strokeWidth="5.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function DecideNepalLogo({
  variant = 'full', // 'full' | 'compact' | 'stacked' | 'icon'
  inverted = false,
  className = '',
}) {
  if (variant === 'icon') {
    return <DecideNepalMark className={className || 'h-8 w-8'} inverted={inverted} />;
  }

  const wordmarkColor = inverted
    ? 'text-[#F8FAFC]'
    : 'text-[#1E293B] dark:text-[#F8FAFC]';

  if (variant === 'compact') {
    return (
      <span className={`inline-flex items-center gap-2 min-w-0 ${className}`}>
        <DecideNepalMark className="h-7 w-7" inverted={inverted} />
        <span
          className={`font-display text-[16.5px] font-extrabold tracking-tight leading-none truncate ${wordmarkColor}`}
        >
          Decide Nepal
        </span>
      </span>
    );
  }

  if (variant === 'stacked') {
    return (
      <div className={`inline-flex flex-col items-center text-center gap-2 ${className}`}>
        <div className="inline-flex items-center gap-2.5">
          <DecideNepalMark className="h-10 w-10" inverted={inverted} />
          <span
            className={`font-display text-[24px] font-extrabold tracking-tight leading-none ${wordmarkColor}`}
          >
            Decide Nepal
          </span>
        </div>
        <span
          className={`inline-flex items-center rounded-full border px-3 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.14em] leading-tight ${
            inverted
              ? 'border-[#526FF0] text-[#8FA2F6]'
              : 'border-[#526FF0]/80 text-[#3F5CE0] dark:border-[#526FF0] dark:text-[#8FA2F6]'
          }`}
        >
          EVERY OPINION MATTERS.
        </span>
      </div>
    );
  }

  // 'full' lockup (sidebar / hero)
  return (
    <div className={`inline-flex items-start gap-2.5 min-w-0 ${className}`}>
      <DecideNepalMark className="h-9 w-9 mt-0.5" inverted={inverted} />
      <div className="min-w-0 flex flex-col items-start gap-1">
        <span
          className={`font-display text-[18px] font-extrabold tracking-tight leading-none ${wordmarkColor}`}
        >
          Decide Nepal
        </span>
        <span
          className={`inline-flex items-center rounded-full border px-2 py-[2px] text-[8.5px] font-bold uppercase tracking-[0.11em] leading-tight whitespace-nowrap ${
            inverted
              ? 'border-[#526FF0] text-[#8FA2F6]'
              : 'border-[#526FF0]/75 text-[#3F5CE0] dark:border-[#526FF0] dark:text-[#8FA2F6]'
          }`}
        >
          EVERY OPINION MATTERS.
        </span>
      </div>
    </div>
  );
}
