import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

// Crawlers that feed AI assistants and AI search, welcomed by name
const AI_CRAWLERS = [
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
];

// The OAuth, MCP and factory report endpoints are machinery, not content, and /blog-md/ is
// the internal path behind each post's /blog/<slug>.md copy
const PRIVATE_PATHS = ['/oauth/', '/api/mcp', '/api/factory/', '/blog-md/'];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: PRIVATE_PATHS },
      { userAgent: AI_CRAWLERS, allow: '/', disallow: PRIVATE_PATHS },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
