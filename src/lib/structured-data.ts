import type { PageData } from 'pzzadocs';
import { siteConfig } from '@/config/site';
import { lastModifiedOfDoc } from '@/lib/lastmod';

/**
 * JSON-LD value type. Schema.org nodes are nested trees of strings, numbers,
 * arrays, and child nodes, so this is the smallest precise shape that covers
 * every structured-data object emitted here.
 */
export type JsonLdValue = string | number | boolean | JsonLdNode | JsonLdValue[];

export interface JsonLdNode {
  [key: string]: JsonLdValue;
}

/**
 * Shared entity ids. The studio (pzzaworks) and the maker (Berke Kiran) are
 * described in full on pzza.works and berkekiran.com; every product site emits
 * the same compact nodes under the same @id so search engines merge them into
 * one entity graph.
 */
const organizationId = 'https://pzza.works/#organization';
const personId = 'https://berkekiran.com/#person';
const websiteId = `${siteConfig.url}/#website`;
const appId = `${siteConfig.url}/#app`;

const organization: JsonLdNode = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': organizationId,
  name: 'pzzaworks',
  url: 'https://pzza.works',
  logo: 'https://pzza.works/icon-512.png',
  sameAs: ['https://github.com/pzzaworks', 'https://x.com/pzzaworks'],
};

const person: JsonLdNode = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  '@id': personId,
  name: 'Berke Kiran',
  alternateName: 'Berke Kıran',
  url: 'https://berkekiran.com/',
};

/**
 * Site-wide structured data: the publisher and maker, the website, and the web
 * app itself. Every value comes from the site config and README; no ratings or
 * prices are emitted because queries are priced per agent on-chain.
 */
export const siteJsonLd: JsonLdNode[] = [
  organization,
  person,
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': websiteId,
    name: siteConfig.name,
    alternateName: [...siteConfig.alternateNames],
    url: siteConfig.url,
    description: siteConfig.description,
    publisher: { '@id': organizationId },
    inLanguage: 'en',
  },
  {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': appId,
    name: siteConfig.name,
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Web',
    url: siteConfig.url,
    description: siteConfig.description,
    license: 'https://opensource.org/licenses/MIT',
    // The protocol's public source repositories and the SDK's npm package
    sameAs: [...siteConfig.links.repositories, siteConfig.links.npm],
    publisher: { '@id': organizationId },
    author: { '@id': personId },
    creator: { '@id': personId },
    isPartOf: { '@id': websiteId },
  },
];

/**
 * BreadcrumbList and TechArticle for one docs page. Breadcrumbs run from the
 * docs root to the page; the section folders (guides, reference) have no pages
 * of their own, so they are not listed. dateModified is the page's real content
 * date and is left out when unknown.
 */
export function buildDocJsonLd(page: PageData): JsonLdNode[] {
  const url = `${siteConfig.url}${page.url}`;
  const crumbs = [{ name: 'Documentation', url: `${siteConfig.url}/docs` }];
  if (page.url !== '/docs') crumbs.push({ name: page.title, url });

  const dateModified = lastModifiedOfDoc(page);

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: crumb.name,
        item: crumb.url,
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'TechArticle',
      headline: page.title,
      ...(page.description ? { description: page.description } : {}),
      url,
      mainEntityOfPage: url,
      inLanguage: 'en',
      ...(dateModified ? { dateModified: dateModified.toISOString() } : {}),
      author: { '@id': personId },
      publisher: { '@id': organizationId },
      isPartOf: { '@id': websiteId },
      about: { '@id': appId },
    },
  ];
}

/** Serializes JSON-LD for an inline script, escaping `<` so the payload can never close the tag. */
export function serializeJsonLd(data: JsonLdNode[]): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
