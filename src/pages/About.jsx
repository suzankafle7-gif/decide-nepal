import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Layout from '../components/Layout';

export default function About() {
  return (
    <Layout>
      <div className="min-h-screen bg-[#F2F4F8] dark:bg-[#0A1120] overflow-x-clip">
        {/* Sticky header */}
        <div className="sticky top-14 lg:top-0 z-10 dn-frosted border-b border-slate-200/90 dark:border-slate-800 px-4 py-2.5 flex items-center gap-2">
          <Link
            to="/"
            className="min-h-[44px] min-w-[44px] -ml-2 rounded-full inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#101F3A] dark:hover:text-white transition-colors dn-focus-ring"
            aria-label="Back to home"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1 className="text-[17px] font-extrabold text-[#101F3A] dark:text-white">About</h1>
        </div>

        <div className="p-4 space-y-4 max-w-2xl mx-auto">
          {/* Intro */}
          <section className="rounded-2xl dn-midnight-surface p-5 space-y-2 border border-slate-700/60">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#8EA2FF]">
              Discover · Vote · Discuss · Decide
            </p>
            <h2 className="text-lg font-extrabold text-white">
              Decide<span className="text-[#E33B55]">.</span>np
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Every opinion matters. Decide Nepal is a community polling and civic discussion
              platform built for Nepal and expanding worldwide. Ask everyday questions, vote on
              what matters locally, and see what people across Kathmandu, Chitwan, Pokhara,
              Lalitpur, and beyond think.
            </p>
          </section>

          {/* Community Guidelines summary */}
          <section className="dn-card p-5 space-y-2.5">
            <h2 className="text-base font-extrabold text-[#101F3A] dark:text-white">
              Community Standards
            </h2>
            <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed list-disc pl-5">
              <li>Keep polls and comments respectful and focused on the topic.</li>
              <li>No spam, vote manipulation, misleading links, or duplicate polls.</li>
              <li>No hate speech, harassment, or personal attacks against individuals.</li>
              <li>Avoid sharing private phone numbers, addresses, or personal data.</li>
              <li>
                Voluntary polls reflect self-selected participant sentiment, not a national
                probability sample.
              </li>
            </ul>
          </section>

          {/* Privacy summary */}
          <section className="dn-card p-5 space-y-2.5">
            <h2 className="text-base font-extrabold text-[#101F3A] dark:text-white">
              Privacy &amp; Trust
            </h2>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              Anyone can browse polls without an account. If you sign up to vote, create polls,
              post, save, or comment, your account and profile data are stored securely in
              Supabase with row-level security. Anonymous poll votes never expose voter identities,
              and we do not sell your personal information.
            </p>
          </section>

          {/* Footer links */}
          <footer className="dn-card px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <nav aria-label="Legal and trust links" className="flex flex-wrap items-center gap-1">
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
                to="/guidelines"
                className="min-h-[44px] inline-flex items-center px-2.5 rounded-lg font-semibold text-[#101F3A] dark:text-slate-200 hover:text-[#526FF0] hover:bg-[#F2F4F8] dark:hover:bg-[#192845] transition-colors dn-focus-ring"
              >
                Community Guidelines
              </Link>
            </nav>
            <span className="px-2">Decide Nepal © {new Date().getFullYear()}</span>
          </footer>
        </div>
      </div>
    </Layout>
  );
}
