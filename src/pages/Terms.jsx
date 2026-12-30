import { Link } from 'react-router-dom';
import { ArrowLeft, FileText, ShieldAlert, Scale } from 'lucide-react';
import Layout from '../components/Layout';

export default function Terms() {
  return (
    <Layout>
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] overflow-x-clip">
        {/* Sticky header */}
        <div className="sticky top-14 lg:top-0 z-10 dn-frosted border-b border-slate-200/90 dark:border-slate-800 px-4 py-2.5 flex items-center gap-2">
          <Link
            to="/"
            className="min-h-[44px] min-w-[44px] -ml-2 rounded-full inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#1E293B] dark:hover:text-white transition-colors dn-focus-ring"
            aria-label="Back to feed"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-[17px] font-extrabold text-[#1E293B] dark:text-white truncate">
              Terms of Use
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Platform rules, content standards &amp; vote integrity
            </p>
          </div>
        </div>

        <div className="p-4 space-y-4 max-w-2xl mx-auto">
          {/* Hero summary */}
          <section className="rounded-2xl dn-midnight-surface p-5 space-y-2 border border-slate-700/60">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8EA2FF]">
              <FileText className="h-4 w-4 text-[#526FF0]" />
              <span>Terms of Service</span>
            </div>
            <h2 className="text-lg font-extrabold text-white">
              Fair participation for every voice on Decide Nepal.
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              By accessing or using Decide Nepal, you agree to these Terms of Use and our{' '}
              <Link to="/guidelines" className="text-[#8EA2FF] underline hover:text-white">
                Community Guidelines
              </Link>
              .
            </p>
          </section>

          {/* Accounts & Content Ownership */}
          <section className="dn-card p-5 space-y-3">
            <h2 className="text-base font-extrabold text-[#1E293B] dark:text-white">
              1. Accounts &amp; User Content Rules
            </h2>
            <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed list-disc pl-5">
              <li>
                <strong className="text-[#1E293B] dark:text-white">Your Content:</strong> You retain
                ownership of the polls, posts, comments, and images you submit, and you grant Decide
                Nepal a non-exclusive license to host, format, and display them on the platform and
                in shared preview cards.
              </li>
              <li>
                <strong className="text-[#1E293B] dark:text-white">Prohibited Content:</strong> Do
                not post unlawful material, hate speech, targeted harassment, credible threats,
                impersonation, explicit 18+/NSFW imagery, or private personal information (such as
                phone numbers, home addresses, or ID documents) without consent.
              </li>
              <li>
                <strong className="text-[#1E293B] dark:text-white">Media Rights:</strong> Only
                upload photos or videos you own or have permission to share.
              </li>
            </ul>
          </section>

          {/* Anti-Spam & Vote Manipulation */}
          <section className="dn-card p-5 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-[#526FF0] shrink-0" />
              <h2 className="text-base font-extrabold text-[#1E293B] dark:text-white">
                2. Anti-Spam &amp; Vote Manipulation
              </h2>
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              Trustworthy polling depends on authentic human participation. The following are
              strictly prohibited:
            </p>
            <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed list-disc pl-5">
              <li>
                Creating duplicate, automated, or fake accounts to cast multiple votes on the same
                poll or artificially inflate likes, shares, or followers.
              </li>
              <li>
                Running scripts, bots, or coordinated brigading campaigns to manipulate poll outcomes
                or flood comment threads with repetitive promotional spam.
              </li>
              <li>
                Attempting to bypass poll expiration locks, server-side RLS policies, rate limits,
                or voter anonymity protections.
              </li>
            </ul>
          </section>

          {/* Moderation & Liability */}
          <section className="dn-card p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Scale className="h-5 w-5 text-[#526FF0] shrink-0" />
              <h2 className="text-base font-extrabold text-[#1E293B] dark:text-white">
                3. Moderation, Availability &amp; Disclaimers
              </h2>
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              We may remove reported polls, posts, or comments and restrict accounts that violate
              these Terms or compromise community safety. Decide Nepal is provided &ldquo;as is&rdquo;
              without warranties of uninterrupted availability, and user-created polls reflect the
              views of their authors and participants—not Decide Nepal.
            </p>
          </section>

          {/* Legal footer nav */}
          <footer className="dn-card px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-1">
              <Link
                to="/privacy"
                className="min-h-[44px] inline-flex items-center px-2.5 rounded-lg font-semibold text-[#1E293B] dark:text-slate-200 hover:text-[#526FF0] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] transition-colors dn-focus-ring"
              >
                Privacy Policy
              </Link>
              <Link
                to="/guidelines"
                className="min-h-[44px] inline-flex items-center px-2.5 rounded-lg font-semibold text-[#1E293B] dark:text-slate-200 hover:text-[#526FF0] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] transition-colors dn-focus-ring"
              >
                Community Guidelines
              </Link>
              <Link
                to="/about"
                className="min-h-[44px] inline-flex items-center px-2.5 rounded-lg font-semibold text-[#1E293B] dark:text-slate-200 hover:text-[#526FF0] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] transition-colors dn-focus-ring"
              >
                About
              </Link>
            </div>
            <span className="px-2">Decide Nepal © {new Date().getFullYear()}</span>
          </footer>
        </div>
      </div>
    </Layout>
  );
}
