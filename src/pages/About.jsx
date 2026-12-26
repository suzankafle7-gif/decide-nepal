import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Layout from '../components/Layout';

export default function About() {
  return (
    <Layout>
      <div className="min-h-screen bg-white">
        {/* Sticky header */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-zinc-200 px-4 py-3 flex items-center gap-3">
          <Link
            to="/"
            className="p-1.5 -ml-1.5 rounded-full text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
            aria-label="Back to home"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <h1 className="text-[17px] font-bold text-zinc-900">About</h1>
        </div>

        <div className="divide-y divide-zinc-200">
          {/* Intro */}
          <section className="px-4 py-5 space-y-2">
            <h2 className="text-[15px] font-bold text-zinc-900">
              Decide<span className="text-[#b91c3c]">.</span>np
            </h2>
            <p className="text-[14px] text-zinc-700 leading-relaxed">
              A simple community polling platform for Nepal. Ask everyday questions,
              vote on what matters locally, and see what people across Kathmandu,
              Chitwan, Pokhara, Lalitpur, and beyond actually think.
            </p>
          </section>

          {/* Community Guidelines */}
          <section className="px-4 py-5 space-y-2.5">
            <h2 className="text-[15px] font-bold text-zinc-900">
              Community Guidelines
            </h2>
            <ul className="space-y-2 text-[14px] text-zinc-700 leading-relaxed list-disc pl-5">
              <li>Keep polls and comments respectful and focused on the topic.</li>
              <li>No spam, misleading links, or duplicate polls.</li>
              <li>No hate speech, harassment, or personal attacks against individuals.</li>
              <li>Avoid sharing private phone numbers, addresses, or personal data.</li>
              <li>
                Polls or comments that break these guidelines may be removed to keep the
                feed useful for everyone.
              </li>
            </ul>
          </section>

          {/* Privacy */}
          <section className="px-4 py-5 space-y-2.5">
            <h2 className="text-[15px] font-bold text-zinc-900">Privacy</h2>
            <p className="text-[14px] text-zinc-700 leading-relaxed">
              Anyone can browse polls without an account. If you choose to sign up to
              vote, create polls, like, save, or comment, we store your account email and
              optional profile details (such as name, city, and age group) securely
              through Supabase.
            </p>
            <p className="text-[14px] text-zinc-700 leading-relaxed">
              Your individual votes are used to calculate poll totals and prevent
              duplicate voting. We do not sell your personal information to third
              parties.
            </p>
          </section>

          {/* Footer link */}
          <section className="px-4 py-5 text-[13px] text-zinc-500">
            <p>Decide Nepal © {new Date().getFullYear()}</p>
          </section>
        </div>
      </div>
    </Layout>
  );
}
