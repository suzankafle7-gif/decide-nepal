import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  MessageSquareHeart,
  Flag,
  Users,
  FlaskConical,
  Info,
} from 'lucide-react';
import Layout from '../components/Layout';

export default function Guidelines() {
  return (
    <Layout>
      <div className="min-h-screen bg-[#F2F4F8] dark:bg-[#0A1120] overflow-x-clip">
        {/* Sticky header */}
        <div className="sticky top-14 lg:top-0 z-10 dn-frosted border-b border-slate-200/90 dark:border-slate-800 px-4 py-2.5 flex items-center gap-2">
          <Link
            to="/"
            className="min-h-[44px] min-w-[44px] -ml-2 rounded-full inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#101F3A] dark:hover:text-white transition-colors dn-focus-ring"
            aria-label="Back to feed"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-[17px] font-extrabold text-[#101F3A] dark:text-white truncate">
              Community Guidelines
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Respectful debate, reporting &amp; poll transparency
            </p>
          </div>
        </div>

        <div className="p-4 space-y-4 max-w-2xl mx-auto">
          {/* Hero summary */}
          <section className="rounded-2xl dn-midnight-surface p-5 space-y-2 border border-slate-700/60">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8EA2FF]">
              <MessageSquareHeart className="h-4 w-4 text-[#E33B55]" />
              <span>Discover · Vote · Discuss · Decide</span>
            </div>
            <h2 className="text-lg font-extrabold text-white">
              Every opinion matters — keep conversations constructive.
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Decide Nepal brings people together across cities and topics to weigh everyday
              choices and civic questions. These guidelines keep discussions welcoming, fair, and
              trustworthy.
            </p>
          </section>

          {/* Respectful Debate */}
          <section className="dn-card p-5 space-y-3">
            <h2 className="text-base font-extrabold text-[#101F3A] dark:text-white">
              1. Respectful Debate
            </h2>
            <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed list-disc pl-5">
              <li>
                <strong className="text-[#101F3A] dark:text-white">Debate ideas, not people:</strong>{' '}
                Disagreement is welcome; personal insults, slurs, harassment, and threats are not.
              </li>
              <li>
                <strong className="text-[#101F3A] dark:text-white">Write clear, honest polls:</strong>{' '}
                Avoid misleading questions, duplicate spam polls, or deceptive links.
              </li>
              <li>
                <strong className="text-[#101F3A] dark:text-white">Protect privacy:</strong> Never
                share private phone numbers, home addresses, or sensitive personal data of others.
              </li>
            </ul>
          </section>

          {/* Community Poll vs Research Poll Disclaimer */}
          <section className="dn-card p-5 space-y-3.5">
            <h2 className="text-base font-extrabold text-[#101F3A] dark:text-white">
              2. Community Polls vs. Research Polls
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-[#F2F4F8]/70 dark:bg-[#0E172A] p-3.5 space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#101F3A] dark:text-white">
                  <Users className="h-4 w-4 text-[#526FF0]" />
                  <span>Community Polls</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Everyday questions, local city opinions, food, tech, culture, and civic pulses
                  open to anyone on the platform.
                </p>
              </div>
              <div className="rounded-xl border border-[#526FF0]/30 bg-[#526FF0]/[0.06] dark:bg-[#526FF0]/12 p-3.5 space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#101F3A] dark:text-white">
                  <FlaskConical className="h-4 w-4 text-[#526FF0]" />
                  <span>Research Polls</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Structured questions that include an optional creator Methodology Note explaining
                  context, audience, or framing for clearer interpretation.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#E33B55]/30 bg-[#E33B55]/[0.06] dark:bg-[#E33B55]/14 p-4 flex items-start gap-2.5">
              <Info className="h-4 w-4 text-[#E33B55] shrink-0 mt-0.5" />
              <p className="text-xs text-[#101F3A] dark:text-slate-100 leading-relaxed">
                <strong className="font-bold">Important Sampling Disclaimer:</strong> All voluntary
                polls on Decide Nepal — including both Community Polls and Research Polls — measure{' '}
                <strong className="font-semibold">self-selected sentiment</strong> from people who
                choose to participate here. They are{' '}
                <strong className="font-semibold">not a national probability sample</strong> and
                should not be presented as statistically representative of the general population.
              </p>
            </div>
          </section>

          {/* Reporting & Moderation */}
          <section className="dn-card p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Flag className="h-5 w-5 text-[#E33B55] shrink-0" />
              <h2 className="text-base font-extrabold text-[#101F3A] dark:text-white">
                3. Reporting &amp; Moderation
              </h2>
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              See a poll that breaks these guidelines? Tap the{' '}
              <strong className="text-[#101F3A] dark:text-white">Flag / Report</strong> button on
              any poll card or poll page and provide a brief reason (for example: Spam, Harassment,
              Hate speech, or 18+/NSFW). Moderators review reports and may remove offending content
              to keep the feed safe and useful.
            </p>
          </section>

          {/* Legal footer nav */}
          <footer className="dn-card px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-1">
              <Link
                to="/privacy"
                className="min-h-[44px] inline-flex items-center px-2.5 rounded-lg font-semibold text-[#101F3A] dark:text-slate-200 hover:text-[#526FF0] hover:bg-[#F2F4F8] dark:hover:bg-[#192845] transition-colors dn-focus-ring"
              >
                Privacy Policy
              </Link>
              <Link
                to="/terms"
                className="min-h-[44px] inline-flex items-center px-2.5 rounded-lg font-semibold text-[#101F3A] dark:text-slate-200 hover:text-[#526FF0] hover:bg-[#F2F4F8] dark:hover:bg-[#192845] transition-colors dn-focus-ring"
              >
                Terms of Use
              </Link>
              <Link
                to="/about"
                className="min-h-[44px] inline-flex items-center px-2.5 rounded-lg font-semibold text-[#101F3A] dark:text-slate-200 hover:text-[#526FF0] hover:bg-[#F2F4F8] dark:hover:bg-[#192845] transition-colors dn-focus-ring"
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
