import { describePost, getPublishedPosts } from '@/lib/blog-utils';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, postUrl } from '@/lib/site';

export const dynamic = 'force-static';

const escapeXml = (value: string) =>
  value.replace(
    /[<>&'"]/g,
    (char) =>
      ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[
        char
      ]!
  );

export function GET() {
  const items = getPublishedPosts()
    .map((post) => {
      const url = postUrl(post.slug);
      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <description>${escapeXml(describePost(post))}</description>${
        post.date ? `\n      <pubDate>${new Date(post.date).toUTCString()}</pubDate>` : ''
      }${post.tags
        .filter((tag) => tag !== 'public')
        .map((tag) => `\n      <category>${escapeXml(tag)}</category>`)
        .join('')}
    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_NAME)}</title>
    <link>${SITE_URL}</link>
    <description>${escapeXml(SITE_DESCRIPTION)}</description>
    <language>en-us</language>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
}
