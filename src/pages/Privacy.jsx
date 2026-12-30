import { Link } from 'react-router-dom';
import { ArrowLeft, Shield, EyeOff, Eye, Trash2, Mail } from 'lucide-react';
import Layout from '../components/Layout';

export default function Privacy() {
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
              Privacy Policy
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              How Decide Nepal handles your data &amp; votes
            </p>
          </div>
        </div>

        <div className="p-4 space-y-4 max-w-2xl mx-auto">
          {/* Hero summary */}
          <section className="rounded-2xl dn-midnight-surface p-5 space-y-2 border border-slate-700/60">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8EA2FF]">
              <Shield className="h-4 w-4 text-[#526FF0]" />
              <span>Privacy &amp; Data Protection</span>
            </div>
            <h2 className="text-lg font-extrabold text-white">
              Built for open civic dialogue, without selling your data.
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Anyone can browse public polls, discussions, and communities on Decide Nepal without
              creating an account. When you sign up, we store only what is needed to run your
              profile, polls, and participation reliably.
            </p>
          </section>

          {/* Data stored in Supabase */}
          <section className="dn-card p-5 space-y-3">
            <h2 className="text-base font-extrabold text-[#1E293B] dark:text-white">
              1. Information Stored in Supabase
            </h2>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              Decide Nepal uses Supabase (PostgreSQL, Authentication, and Storage) with row-level
              security (RLS) to store:
            </p>
            <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed list-disc pl-5">
              <li>
                <strong className="text-[#1E293B] dark:text-white">Account &amp; Profile:</strong>{' '}
                Your login email (or Google Sign-In identity), display name, username, bio, optional
                city/age group, avatar, cover photo, and saved UI/privacy preferences.
              </li>
              <li>
                <strong className="text-[#1E293B] dark:text-white">Polls, Posts &amp; Activity:</strong>{' '}
                Polls and social posts you publish, uploaded poll/post media, comments and replies,
                likes, saved items, follows, and moderation reports.
              </li>
              <li>
                <strong className="text-[#1E293B] dark:text-white">No Data Sales:</strong> We do not
                sell your personal information or email address to third-party advertisers or brokers.
              </li>
            </ul>
          </section>

          {/* Anonymous vs Public Voters */}
          <section className="dn-card p-5 space-y-3">
            <h2 className="text-base font-extrabold text-[#1E293B] dark:text-white">
              2. Anonymous vs. Public Voter Polls
            </h2>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              Every poll clearly displays its vote visibility badge before you vote:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-[#F8FAFC]/70 dark:bg-[#111827] p-3.5 space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E293B] dark:text-white">
                  <EyeOff className="h-4 w-4 text-[#526FF0]" />
                  <span>Anonymous Polls (Default)</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Your account ID is used internally only to enforce one vote per user and allow you
                  to switch your vote while the poll is open. Individual voter identities are never
                  queried or shown publicly on anonymous polls.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-[#F8FAFC]/70 dark:bg-[#111827] p-3.5 space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E293B] dark:text-white">
                  <Eye className="h-4 w-4 text-[#526FF0]" />
                  <span>Public Voters Polls</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Marked with a <span className="font-semibold">Public Voters</span> badge. When you
                  vote on these polls, your public profile name and avatar may appear in the voter
                  list on the poll detail page.
                </p>
              </div>
            </div>
          </section>

          {/* Controls, Avatar Removal & Account Deletion */}
          <section className="dn-card p-5 space-y-3">
            <h2 className="text-base font-extrabold text-[#1E293B] dark:text-white">
              3. Avatar Removal, Privacy Controls &amp; Account Deletion
            </h2>
            <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed list-disc pl-5">
              <li>
                <strong className="text-[#1E293B] dark:text-white">Avatar &amp; Cover Removal:</strong>{' '}
                You can replace or remove your profile picture and cover banner anytime inside{' '}
                <Link to="/profile" className="text-[#526FF0] font-semibold hover:underline">
                  Edit Profile
                </Link>
                .
              </li>
              <li>
                <strong className="text-[#1E293B] dark:text-white">Profile Privacy Settings:</strong>{' '}
                Toggle private profile mode or hide your follower/following lists in{' '}
                <Link to="/settings#privacy" className="text-[#526FF0] font-semibold hover:underline">
                  Settings → Privacy
                </Link>
                .
              </li>
              <li>
                <strong className="text-[#1E293B] dark:text-white">Content Removal:</strong> You can
                delete your own polls, posts, and comments directly from the app at any time.
              </li>
            </ul>

            <div className="rounded-xl border border-[#526FF0]/25 bg-[#526FF0]/[0.06] dark:bg-[#526FF0]/12 p-4 flex items-start gap-3">
              <Trash2 className="h-4 w-4 text-[#526FF0] shrink-0 mt-0.5" />
              <div className="min-w-0 space-y-1 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                <p className="font-bold text-[#1E293B] dark:text-white">
                  Requesting Full Account Deletion
                </p>
                <p>
                  To permanently delete your Decide Nepal account and associated personal data, send
                  a request from your registered email address to{' '}
                  <a
                    href="mailto:privacy@decidenepal.org?subject=Account%20Deletion%20Request"
                    className="inline-flex items-center gap-1 font-semibold text-[#526FF0] dark:text-[#9CB0FF] hover:underline break-all"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    privacy@decidenepal.org
                  </a>
                  . We verify ownership and process deletion requests promptly.
                </p>
              </div>
            </div>
          </section>

          {/* Legal footer nav */}
          <footer className="dn-card px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-1">
              <Link
                to="/terms"
                className="min-h-[44px] inline-flex items-center px-2.5 rounded-lg font-semibold text-[#1E293B] dark:text-slate-200 hover:text-[#526FF0] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] transition-colors dn-focus-ring"
              >
                Terms of Use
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
