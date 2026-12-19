import { Link } from 'react-router-dom';
import { SeoHead } from '@/components/common';
import { Button } from '@/components/ui';
import { ROUTE_PATHS } from '@/routes/routePaths';

export default function NotFoundPage() {
  return (
    <>
      <SeoHead title="Page Not Found" noindex />
      <section className="container flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
        <p className="font-heading text-sm font-bold uppercase tracking-widest text-accent-hover">
          404
        </p>
        <h1 className="mt-2 font-heading text-3xl font-extrabold text-ink sm:text-4xl">
          Page not found
        </h1>
        <p className="mt-3 max-w-md text-sm text-muted">
          The page you are looking for doesn’t exist or may have been moved.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link to={ROUTE_PATHS.HOME}>
            <Button>Go Home</Button>
          </Link>
          <Link to={ROUTE_PATHS.PRODUCTS}>
            <Button variant="outline">Browse Products</Button>
          </Link>
        </div>
      </section>
    </>
  );
}
