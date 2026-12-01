// Plain-Markdown copy of each published post, served at /blog/<slug>.md
// (see the rewrite in next.config.js) for AI tools that want clean text.
import { describePost, getPublishedPosts, readPostContent } from '@/lib/blog-utils';
import { AUTHOR, postUrl } from '@/lib/site';

export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return getPublishedPosts().map(({ slug }) => ({ slug }));
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const post = getPublishedPosts().find((p) => p.slug === slug);
  if (!post) return new Response('Not found', { status: 404 });

  const content = readPostContent(post);
  const tags = post.tags.filter((tag) => tag !== 'public');
  const byline = [
    `By ${AUTHOR.name}`,
    post.date && new Date(post.date).toISOString().slice(0, 10),
    tags.length && `Tags: ${tags.join(', ')}`,
  ]
    .filter(Boolean)
    .join(' · ');

  const markdown = `# ${post.title}

> ${describePost(post, content)}

${byline}
Source: ${postUrl(slug)}

${content.trim()}
`;

  return new Response(markdown, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
}
