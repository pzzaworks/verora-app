import type { Metadata } from 'next';
import Link from 'next/link';
import { PageLayout } from '@/components/shared/page-layout';
import { buttonClass } from '@/components/ui/button';

// One title and no canonical: the root layout's home canonical must not leak onto missing pages.
// Next.js adds the noindex robots tag to every not-found response on its own.
export const metadata: Metadata = {
  title: 'Page not found',
  alternates: { canonical: null },
};

/** The code, one line and a key back home. */
export default function NotFound() {
  return (
    <PageLayout>
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-5 py-24 text-center sm:py-32" role="alert">
        <h1 className="text-[96px] font-bold leading-none tracking-[-0.04em] text-dark sm:text-[120px]">404</h1>
        <p className="mx-auto mt-4 max-w-md text-sm text-muted">The page you are looking for does not exist or has moved.</p>
        <Link href="/" className={buttonClass({ className: 'mt-6' })}>
          Return home
        </Link>
      </div>
    </PageLayout>
  );
}
