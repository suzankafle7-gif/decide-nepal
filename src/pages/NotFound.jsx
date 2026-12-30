import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import DecideNepalLogo from '../components/DecideNepalLogo';

export default function NotFound() {
  return (
    <Layout>
      <div className="min-h-screen bg-white dark:bg-[#0B1120] flex flex-col">
        {/* Sticky top header */}
        <div className="sticky top-14 lg:top-0 z-10 dn-frosted border-b border-[#E2E8F0] dark:border-[#1E293B] px-4 py-3">
          <h1 className="font-display text-[17px] font-extrabold text-[#1E293B] dark:text-[#F8FAFC]">
            Not found
          </h1>
        </div>

        {/* Minimal centered message */}
        <div className="px-4 py-20 text-center space-y-4">
          <DecideNepalLogo variant="stacked" className="mx-auto" />
          <p className="font-display text-4xl font-extrabold tracking-tight text-[#E2E8F0] dark:text-[#1E293B] pt-2">
            404
          </p>
          <h2 className="text-[16px] font-bold text-[#1E293B] dark:text-[#F8FAFC]">
            This page doesn’t exist
          </h2>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] max-w-xs mx-auto">
            The link may be broken or the poll may have been removed.
          </p>
          <div className="pt-2">
            <Link
              to="/"
              className="dn-btn-primary !rounded-full !px-6 text-sm"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </Layout>
  );
}
