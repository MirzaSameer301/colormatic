import { Link } from 'react-router-dom';
import { ShieldX } from 'lucide-react';
import { SeoHead } from '@/components/common';
import { Button, Card } from '@/components/ui';
import { ROUTE_PATHS } from '@/routes/routePaths';

export default function UnauthorizedPage() {
  return (
    <>
      <SeoHead title="Unauthorized" noindex />
      <Card className="text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger-soft text-danger">
          <ShieldX className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="mt-4 font-heading text-2xl font-extrabold text-ink">Administrator access required</h1>
        <p className="mt-2 text-sm text-muted">
          Your account is authenticated, but it does not have an active administrator role.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link to={ROUTE_PATHS.ADMIN_LOGIN}>
            <Button variant="outline" className="w-full">Sign in with another account</Button>
          </Link>
          <Link to={ROUTE_PATHS.HOME}>
            <Button className="w-full">Back to storefront</Button>
          </Link>
        </div>
      </Card>
    </>
  );
}
