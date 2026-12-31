import { Plot } from '@lucasmarkes/hairline/react';

/**
 * Minimal, consistent Hairline empty-state block (180px Plot figure) used across
 * Feeds, Search results, Communities, Profile lists, Notifications, and Admin queues.
 * Plates automatically inherit `--hairline-plate` (#FFFFFF light / #0B1120 dark / #111827 in cards).
 */
export default function HairlineEmptyState({
  title,
  description,
  action,
  label = 'Empty ballot bars illustration',
  className = '',
  bordered = false,
}) {
  return (
    <div
      className={`px-6 py-12 text-center flex flex-col items-center justify-center ${
        bordered
          ? 'dn-card'
          : 'border-b border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#0B1120]'
      } ${className}`}
    >
      <div className="w-[180px] sm:w-[196px] mb-4 select-none">
        <Plot
          intensity={0.45}
          theme="auto"
          label={label}
        />
      </div>
      {title && (
        <p className="font-display text-base font-bold text-[#1E293B] dark:text-[#F8FAFC]">
          {title}
        </p>
      )}
      {description && (
        <p className="mt-1.5 text-sm text-[#64748B] dark:text-[#94A3B8] max-w-xs leading-relaxed">
          {description}
        </p>
      )}
      {action && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {action}
        </div>
      )}
    </div>
  );
}
