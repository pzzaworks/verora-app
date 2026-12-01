import https from 'node:https';
import type { IncomingHttpHeaders, OutgoingHttpHeaders } from 'node:http';
import type { NextRequest } from 'next/server';

// First-party proxy for Rybbit analytics.
//
// The browser loads the tracker and sends its events to this same-origin endpoint (so the CSP
// stays 'self' and blockers do not drop it), and each request is forwarded to the Rybbit backend
// with the real visitor IP so events are geolocated to the visitor, not this server.
//
// The analytics host is proxied by Cloudflare, so a server-side request to it would have its
// CF-Connecting-IP rewritten to this server's IP. Instead the request goes to the internal reverse
// proxy directly (bypassing Cloudflare) while presenting the analytics host via SNI and the Host
// header, so the proxy routes it to the Rybbit stack and the TLS certificate stays valid.
const ORIGIN_HOST = process.env.RYBBIT_ORIGIN_HOST ?? 'analytics.pzza.works';
const PROXY_HOST = process.env.RYBBIT_PROXY_HOST ?? 'coolify-proxy';
const PROXY_PORT = Number(process.env.RYBBIT_PROXY_PORT ?? '443');

export const dynamic = 'force-dynamic';

// Request headers that must not be copied onto the upstream request
const HOP_BY_HOP = new Set([
  'host',
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'content-length',
  'accept-encoding',
  // This site's credentials (cookies, auth headers) never go to analytics
  'cookie',
  'authorization',
]);

// Response headers that describe the framing, which is re-derived here
const STRIPPED_RESPONSE_HEADERS = new Set([
  'content-encoding',
  'content-length',
  'transfer-encoding',
  'connection',
  'keep-alive',
]);

// 101/204/205/304 must not carry a body; the Response constructor throws if handed one
const NULL_BODY_STATUSES = new Set([101, 204, 205, 304]);

function getClientIp(req: NextRequest): string {
  const cf = req.headers.get('cf-connecting-ip');
  if (cf) return cf.trim();

  const first = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (first) return first;

  return req.headers.get('x-real-ip')?.trim() ?? '';
}

function buildResponseHeaders(upstream: IncomingHttpHeaders): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(upstream)) {
    if (value == null || STRIPPED_RESPONSE_HEADERS.has(key)) continue;
    headers.set(key, Array.isArray(value) ? value.join(', ') : value);
  }
  return headers;
}

async function proxy(req: NextRequest, path: string[]): Promise<Response> {
  const upstreamPath = `/api/${path.map(encodeURIComponent).join('/')}${req.nextUrl.search}`;

  const forwarded = [...req.headers.entries()].filter(([key]) => !HOP_BY_HOP.has(key));
  const headers: OutgoingHttpHeaders = {
    ...Object.fromEntries(forwarded),
    // Route to the Rybbit stack and keep the upstream uncompressed so the body passes through as is
    host: ORIGIN_HOST,
    'accept-encoding': 'identity',
  };

  // Make Rybbit geolocate the visitor, not this server
  const ip = getClientIp(req);
  if (ip) {
    headers['x-forwarded-for'] = ip;
    headers['cf-connecting-ip'] = ip;
  }

  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  const body = hasBody ? Buffer.from(await req.arrayBuffer()) : undefined;
  if (body) headers['content-length'] = String(body.byteLength);

  return new Promise<Response>((resolve, reject) => {
    const upstream = https.request(
      {
        host: PROXY_HOST,
        port: PROXY_PORT,
        path: upstreamPath,
        method: req.method,
        servername: ORIGIN_HOST, // SNI and certificate verification target
        headers,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('error', reject);
        res.on('end', () => {
          const status = res.statusCode ?? 502;
          // A conditional request (If-None-Match) gets a 304; building it with a body would throw
          // inside this callback and leave the request hanging
          try {
            resolve(
              new Response(NULL_BODY_STATUSES.has(status) ? null : Buffer.concat(chunks), {
                status,
                headers: buildResponseHeaders(res.headers),
              }),
            );
          } catch (error) {
            reject(error);
          }
        });
      },
    );

    upstream.on('error', reject);
    if (body) upstream.write(body);
    upstream.end();
  });
}

async function handler(
  req: NextRequest,
  { params }: { params: Promise<{ path?: string[] }> },
): Promise<Response> {
  const { path = [] } = await params;
  // Decoded dot segments could climb out of /api on the analytics host
  if (path.some((segment) => segment === '.' || segment === '..')) {
    return new Response(null, { status: 404 });
  }
  return proxy(req, path);
}

export {
  handler as GET,
  handler as POST,
  handler as PUT,
  handler as PATCH,
  handler as DELETE,
  handler as OPTIONS,
  handler as HEAD,
};
