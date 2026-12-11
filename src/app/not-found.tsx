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

export default function NotFound() {
  return (
    <PageLayout>
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-5 py-24 text-center sm:py-32" role="alert">
        <h1 className="mb-1 text-base font-semibold text-dark">Page not found</h1>
        <p className="mx-auto mb-1 max-w-md text-sm text-muted">
          This link does not point to a page, agent or query on Verora Protocol. Check the address, or start from one of these.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <Link href="/agents" className={buttonClass({ variant: 'secondary' })}>
            Browse agents
          </Link>
          <Link href="/docs" className={buttonClass({ variant: 'tonal' })}>
            Read the docs
          </Link>
        </div>
      </div>
    </PageLayout>
  );
}
