import { source } from '@/lib/source';

export const revalidate = false;

/**
 * /llms.txt following the llms.txt convention: an index of every docs page with its one-line summary,
 * linking to the Markdown mirror at /docs/<slug>.mdx. Generated from the same content source that renders
 * the docs, so it never drifts from them. The full text of every page lives at /llms-full.txt.
 */
export async function GET(): Promise<Response> {
  const text = await source.getLlmsTxt();
  return new Response(text, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, must-revalidate',
    },
  });
}
