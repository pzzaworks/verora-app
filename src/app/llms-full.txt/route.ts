import { source } from '@/lib/source';

export const revalidate = false;

/** Every docs page's Markdown in one file, in sidebar order, for AI answer engines and coding agents. */
export async function GET(): Promise<Response> {
  const text = await source.getLlmsFullTxt();
  return new Response(text, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, must-revalidate',
    },
  });
}
