import SearchablePosts from './components/SearchablePosts';
import Link from 'next/link';
import { getBlogPosts } from '../lib/blog-utils';
import {
  AUTHOR,
  RSS_ALTERNATE,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
} from '../lib/site';
import JsonLd from './components/JsonLd';

export type { BlogPostCard } from '../lib/blog-utils';

export const metadata = {
  alternates: { canonical: '/', types: RSS_ALTERNATE },
};

export default function Home() {
  const posts = getBlogPosts();

  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebSite',
              name: SITE_NAME,
              url: SITE_URL,
              description: SITE_DESCRIPTION,
            },
            {
              '@type': 'Person',
              ...AUTHOR,
              jobTitle: 'Staff Software Engineer',
            },
          ],
        }}
      />
      <header className="mb-16">
        <h1 className="sr-only">Maxwell Kendall</h1>
        <p className="max-w-xl text-xl leading-relaxed text-muted">
          Staff software engineer. I write here to work through algorithms,
          architecture, and the craft of building software with other people.
        </p>
        <Link
          href="/about"
          className="mt-4 inline-block text-sm text-accent hover:underline"
        >
          More about me →
        </Link>
      </header>
      <SearchablePosts posts={posts} />
    </>
  );
}
