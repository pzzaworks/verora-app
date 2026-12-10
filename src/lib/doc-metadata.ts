import type { Metadata } from 'next';
import type { PageData } from 'pzzadocs';
import { siteConfig } from '@/config/site';

/**
 * Metadata for a documentation page built from its frontmatter. The canonical
 * always points at the `/docs/*` URL on the public site.
 */
export function buildDocMetadata(page: PageData): Metadata {
  const description = page.description ?? '';
  const canonical = `${siteConfig.url}${page.url}`;
  // Short page labels ("Treasury", "Overview") read as protocol docs in search results with this suffix
  const fullTitle = `${page.title} | ${siteConfig.name} Documentation`;

  return {
    title: { absolute: fullTitle },
    description,
    alternates: {
      canonical,
    },
    openGraph: {
      title: fullTitle,
      description,
      url: canonical,
      siteName: siteConfig.name,
      type: 'article',
      images: [siteConfig.ogImage],
    },
    twitter: {
      card: 'summary_large_image',
      images: [siteConfig.ogImage.url],
      title: fullTitle,
      description,
    },
  };
}
