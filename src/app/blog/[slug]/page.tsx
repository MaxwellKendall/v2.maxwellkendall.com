import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { format, parseISO } from 'date-fns';
import { kebabCase } from 'lodash';
import { describePost, getPostBySlug } from '../../../lib/blog-utils';
import {
  AUTHOR,
  SITE_NAME,
  SITE_URL,
  isUnlisted,
  postMarkdownUrl,
  postUrl,
} from '../../../lib/site';
import Markdown from '../../components/Markdown';
import JsonLd from '../../components/JsonLd';

const ogImageUrl = (title: string) => {
  const url = new URL(`${SITE_URL}/api/og`);
  url.searchParams.append('title', title);
  return url.toString();
};

export default async function BlogPost({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) {
    notFound();
  }

  const { post: frontmatter, content } = post;
  const formattedDate = format(parseISO(frontmatter.date), 'MMMM d, yyyy');
  const tags = (frontmatter.tags || [])
    .map(kebabCase)
    .filter((tag) => tag && tag !== 'public');

  return (
    <article>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: frontmatter.title,
          description: describePost(frontmatter, content),
          datePublished: frontmatter.date,
          url: postUrl(frontmatter.slug),
          mainEntityOfPage: postUrl(frontmatter.slug),
          image: ogImageUrl(frontmatter.title),
          keywords: tags.join(', ') || undefined,
          author: { '@type': 'Person', ...AUTHOR },
          publisher: { '@type': 'Person', name: SITE_NAME, url: SITE_URL },
        }}
      />
      <Link href="/" className="text-sm text-subtle hover:text-foreground">
        ← All writing
      </Link>
      <header className="mb-10 mt-8 border-b border-border pb-8">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {frontmatter.title}
        </h1>
        {frontmatter.description && (
          <p className="mt-3 text-lg text-muted">{frontmatter.description}</p>
        )}
        <p className="mt-4 text-sm text-subtle">
          <time dateTime={frontmatter.date}>{formattedDate}</time>
          {' · '}
          {frontmatter.readingTime}
          {tags.map((tag) => (
            <span key={tag}>
              {' · '}
              <Link
                href={`/?q=${encodeURIComponent(tag)}`}
                className="hover:text-accent"
              >
                {tag}
              </Link>
            </span>
          ))}
        </p>
      </header>
      <Markdown content={content} />
    </article>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return {};
  const { post: frontmatter, content } = post;
  const description = describePost(frontmatter, content);
  const url = postUrl(frontmatter.slug);
  const image = { url: ogImageUrl(frontmatter.title), width: 1200, height: 630 };

  return {
    title: frontmatter.title,
    description,
    alternates: {
      canonical: url,
      types: { 'text/markdown': postMarkdownUrl(frontmatter.slug) },
    },
    // Drafts and private notes load by URL but stay out of indexes
    robots: isUnlisted(frontmatter.tags) ? { index: false, follow: false } : undefined,
    openGraph: {
      type: 'article',
      url,
      title: frontmatter.title,
      description,
      publishedTime: frontmatter.date,
      authors: [AUTHOR.url],
      tags: frontmatter.tags.filter((tag) => tag !== 'public'),
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title: frontmatter.title,
      description,
      images: [image.url],
    },
  };
}
