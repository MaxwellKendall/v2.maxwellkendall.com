// llms.txt (https://llmstxt.org): a Markdown index of the site for AI tools,
// linking each post's plain-Markdown copy.
import { describePost, getPublishedPosts } from '@/lib/blog-utils';
import {
  AUTHOR,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  postMarkdownUrl,
} from '@/lib/site';

export const dynamic = 'force-static';

export function GET() {
  const posts = getPublishedPosts()
    .map((post) => {
      const date = post.date ? ` (${new Date(post.date).toISOString().slice(0, 10)})` : '';
      return `- [${post.title}](${postMarkdownUrl(post.slug)})${date}: ${describePost(post)}`;
    })
    .join('\n');

  const body = `# ${SITE_NAME}

> ${SITE_DESCRIPTION}

Each post below links to a plain-Markdown copy. The same post renders as HTML at the URL without the \`.md\` suffix.

## About

- [About ${AUTHOR.name}](${AUTHOR.url}): background, career highlights and skills
${AUTHOR.sameAs.map((url) => `- [${new URL(url).hostname}](${url})`).join('\n')}

## Writing

${posts}

## Optional

- [RSS feed](${SITE_URL}/rss.xml)
- [Sitemap](${SITE_URL}/sitemap.xml)
`;

  return new Response(body, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
}
