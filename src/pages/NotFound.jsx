import { Link } from 'react-router-dom';
import { Button } from '@astryxdesign/core/Button';
import Layout from '../components/Layout';
import HairlineEmptyState from '../components/HairlineEmptyState';

function RouterLink({ href, ...props }) {
  return <Link to={href} {...props} />;
}

export default function NotFound() {
  return (
    <Layout>
      <div className="min-h-screen bg-white dark:bg-[#0B1120] flex flex-col">
        <div className="sticky top-14 lg:top-0 z-10 dn-frosted border-b border-[#E2E8F0] dark:border-[#1E293B] px-4 py-3">
          <h1 className="font-display text-[17px] font-bold text-[#1E293B] dark:text-[#F8FAFC]">
            Not found
          </h1>
        </div>

        <div className="flex-1 flex items-center justify-center px-4 py-12">
          <HairlineEmptyState
            className="border-b-0"
            title="Page not found"
            description="The link may be broken or the poll may have been removed"
            action={
              <Button
                as={RouterLink}
                href="/"
                label="Back to home"
                variant="primary"
              />
            }
          />
        </div>
      </div>
    </Layout>
  );
}
