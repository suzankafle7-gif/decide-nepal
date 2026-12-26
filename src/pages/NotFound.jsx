import { Link } from 'react-router-dom';
import Layout from '../components/Layout';

export default function NotFound() {
  return (
    <Layout>
      <div className="min-h-screen bg-white flex flex-col">
        {/* Sticky top header */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-zinc-200 px-4 py-3">
          <h1 className="text-[17px] font-bold text-zinc-900">Not found</h1>
        </div>

        {/* Minimal centered message */}
        <div className="px-4 py-20 text-center space-y-3">
          <p className="text-4xl font-extrabold tracking-tight text-zinc-200">
            404
          </p>
          <h2 className="text-[16px] font-semibold text-zinc-900">
            This page doesn’t exist
          </h2>
          <p className="text-sm text-zinc-500 max-w-xs mx-auto">
            The link may be broken or the poll may have been removed.
          </p>
          <div className="pt-2">
            <Link
              to="/"
              className="inline-block bg-[#0f294a] hover:bg-[#0a1d36] text-white text-sm font-semibold px-5 py-2 rounded-full transition-colors"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </Layout>
  );
}
