import { siteConfig } from '@/config/site';

/**
 * JSON-LD value type. Schema.org nodes are nested trees of strings, numbers,
 * arrays, and child nodes, so this is the smallest precise shape that covers
 * every structured-data object emitted here.
 */
export type JsonLdValue = string | number | boolean | JsonLdNode | JsonLdValue[];

export interface JsonLdNode {
  [key: string]: JsonLdValue;
}

const organizationId = `${siteConfig.url}/#organization`;
const websiteId = `${siteConfig.url}/#website`;

const author: JsonLdNode = {
  '@type': 'Person',
  name: 'Berke (pzzaworks)',
  url: 'https://pzza.works',
  sameAs: ['https://github.com/pzzaworks'],
};

/**
 * Site-wide structured data: the Verora organization, the website, and the web
 * app itself. Every value comes from the site config and README; no ratings or
 * prices are emitted because queries are priced per agent on-chain.
 */
export const siteJsonLd: JsonLdNode[] = [
  {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': organizationId,
    name: siteConfig.name,
    url: siteConfig.url,
    logo: `${siteConfig.url}/icon-512.png`,
    description: siteConfig.description,
    sameAs: [siteConfig.links.github],
    founder: author,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': websiteId,
    name: siteConfig.name,
    url: siteConfig.url,
    description: siteConfig.description,
    publisher: { '@id': organizationId },
    inLanguage: 'en',
  },
  {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    '@id': `${siteConfig.url}/#app`,
    name: siteConfig.name,
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Web',
    url: siteConfig.url,
    description: siteConfig.description,
    license: 'https://opensource.org/licenses/MIT',
    publisher: { '@id': organizationId },
    author,
    isPartOf: { '@id': websiteId },
  },
];

/** Serializes JSON-LD for an inline script, escaping `<` so the payload can never close the tag. */
export function serializeJsonLd(data: JsonLdNode[]): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
