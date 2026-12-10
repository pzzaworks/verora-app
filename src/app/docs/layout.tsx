import type { ReactNode } from 'react';
import { DocsLayout } from 'pzzadocs/ui';
import { siteConfig } from '@/config/site';
import config from '@/docs.config';
import { source } from '@/lib/source';

const creditLinkClass = 'underline-offset-2 transition-colors hover:text-[var(--pd-foreground)] hover:underline';

// The docs section has its own header and sidebar from the framework, so the
// site PageLayout header and footer are intentionally not rendered here. The
// studio and maker credit the site footer carries sits at the bottom of the sidebar.
export default async function DocsSectionLayout({ children }: { children: ReactNode }) {
  const tree = await source.getPageTree();

  return (
    <DocsLayout
      tree={tree}
      config={config}
      sidebarFooter={
        <p className="mt-6 px-2 pb-4 text-[0.8rem] leading-5 text-[var(--pd-muted-foreground)]">
          A{' '}
          <a href={siteConfig.links.studio} target="_blank" rel="noreferrer" className={creditLinkClass}>
            pzza.works
          </a>{' '}
          project by{' '}
          <a href={siteConfig.links.maker} target="_blank" rel="noreferrer" className={creditLinkClass}>
            {siteConfig.makerName}
          </a>
        </p>
      }
    >
      {children}
    </DocsLayout>
  );
}
