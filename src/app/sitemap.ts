import type { MetadataRoute } from 'next';
import { siteConfig } from '@/config/site';
import { lastModifiedOf, lastModifiedOfDoc } from '@/lib/lastmod';
import { source } from '@/lib/source';

/**
 * Public pages worth indexing; wallet-specific pages (dashboard, registration) are left out. A URL's
 * lastmod is the real content date of the file it is built from (see `src/lib/lastmod.ts`); the agents
 * list is live registry data with no such file, so it carries none instead of a build-time stamp.
 */
const STATIC_ROUTES: ReadonlyArray<{
  path: string;
  /** File whose content date becomes the URL's lastmod */
  file?: string;
  changeFrequency: 'daily' | 'monthly' | 'yearly';
  priority: number;
}> = [
  { path: '/', file: 'src/app/page.tsx', changeFrequency: 'monthly', priority: 1 },
  { path: '/agents', changeFrequency: 'daily', priority: 0.8 },
];

/** Spread into an entry only when the date is known, so no lastmod is ever guessed */
function lastModifiedField(lastModified: Date | undefined): { lastModified?: Date } {
  return lastModified ? { lastModified } : {};
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const docs = await source.getPages();

  return [
    ...STATIC_ROUTES.map(({ path, file, changeFrequency, priority }) => ({
      url: path === '/' ? siteConfig.url : `${siteConfig.url}${path}`,
      ...lastModifiedField(file ? lastModifiedOf(file) : undefined),
      changeFrequency,
      priority,
    })),
    ...docs.map((page) => ({
      url: `${siteConfig.url}${page.url}`,
      ...lastModifiedField(lastModifiedOfDoc(page)),
      changeFrequency: 'weekly' as const,
      priority: page.url === '/docs' ? 0.9 : 0.6,
    })),
  ];
}
