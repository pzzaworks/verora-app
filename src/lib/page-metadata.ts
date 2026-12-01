import type { Metadata } from 'next';
import { siteConfig } from '@/config/site';

/**
 * Self-referencing canonical and Open Graph block for a route. Open Graph is
 * replaced (not merged) per segment, so every route sets its own `og:url`;
 * the Open Graph and Twitter titles and descriptions fall back to the page's
 * own title and description.
 */
export function buildPageMetadata(path: string): Pick<Metadata, 'alternates' | 'openGraph'> {
  const url = path === '/' ? siteConfig.url : `${siteConfig.url}${path}`;

  return {
    alternates: {
      canonical: url,
    },
    openGraph: {
      type: 'website',
      siteName: siteConfig.name,
      url,
      images: [siteConfig.ogImage],
    },
  };
}
