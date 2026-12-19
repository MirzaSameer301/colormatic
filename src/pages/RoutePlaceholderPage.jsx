import { Link } from 'react-router-dom';
import { Hammer } from 'lucide-react';
import { EmptyState, SeoHead } from '@/components/common';
import { Button } from '@/components/ui';
import { ROUTE_PATHS } from '@/routes/routePaths';

export default function RoutePlaceholderPage({ title, phaseLabel, noindex = false }) {
  return (
    <>
      <SeoHead title={title} noindex={noindex} />
      <section className="container py-14 sm:py-20">
        <EmptyState
          icon={Hammer}
          title={title}
          description={`Route registered in Phase 1. Full implementation is scheduled for ${phaseLabel}.`}
          action={
            <Link to={ROUTE_PATHS.HOME}>
              <Button variant="outline">Back to Foundation Preview</Button>
            </Link>
          }
        />
      </section>
    </>
  );
}
