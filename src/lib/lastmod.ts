import type { PageData } from 'pzzadocs';
import config from '@/docs.config';
import manifest from './lastmod-manifest.json';

// Real modification dates for the sitemap <lastmod> and the docs "Last updated" line, from the manifest
// that `scripts/sitemap-lastmod.mjs` maintains (run at the start of every build). Files whose date is
// unknown carry no `modified`, so callers leave the date out rather than guessing.

interface ManifestEntry {
  modified?: string;
  sha256: string;
}

const entries = new Map<string, ManifestEntry>(Object.entries(manifest));

/** Modification date of one file (path relative to the project root). */
export function lastModifiedOf(file: string): Date | undefined {
  const modified = entries.get(file)?.modified;
  return modified ? new Date(modified) : undefined;
}

/** Content date of a docs page, keyed by its MDX file under the docs content directory. */
export function lastModifiedOfDoc(page: Pick<PageData, 'file'>): Date | undefined {
  return lastModifiedOf(`${config.contentDir}/${page.file}`);
}
