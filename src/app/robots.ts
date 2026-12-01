import type { MetadataRoute } from 'next';
import { siteConfig } from '@/config/site';

// Search index JSON and the markdown mirror of the docs are for tools, not search results
const disallow = ['/api/', '/llms.mdx/'];

// Major AI crawlers and answer-engine bots we explicitly welcome so Verora can surface in AI
// answers. The wildcard rule already covers them; listing them makes the access intent explicit.
const aiCrawlers = [
  'GPTBot',
  'ChatGPT-User',
  'OAI-SearchBot',
  'ClaudeBot',
  'Claude-Web',
  'PerplexityBot',
  'Google-Extended',
  'Applebot-Extended',
  'cohere-ai',
  'Bytespider',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow },
      ...aiCrawlers.map((userAgent) => ({ userAgent, allow: '/', disallow })),
    ],
    sitemap: `${siteConfig.url}/sitemap.xml`,
    host: siteConfig.url,
  };
}
