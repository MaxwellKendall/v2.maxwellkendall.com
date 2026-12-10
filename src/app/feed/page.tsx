import Link from 'next/link';
import { getFeed } from '@/lib/feed/get-feed';
import { FEED_SOURCES } from '@/lib/feed/sources';
import FeedList from './FeedList';

// Rebuilt at most hourly, when the feeds are fetched again
export const revalidate = 3600;

// A personal reading list, not writing: kept off search indexes
export const metadata = {
  title: 'Feed',
  robots: { index: false, follow: false },
};

export default async function Feed() {
  const { items, failures } = await getFeed();

  return (
    <>
      <header className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Feed</h1>
          <p className="mt-2 text-muted">
            A little better every day. Small inputs, compounded.
          </p>
        </div>
        <Link href="/feed/sources" className="mt-1 text-sm text-accent hover:underline">
          Edit sources
        </Link>
      </header>
      {failures.length > 0 && (
        <ul className="mb-4 rounded-lg bg-surface p-4 text-sm text-muted">
          {failures.map((failure) => (
            <li key={failure.source}>Couldn&apos;t load {failure.source}: {failure.reason}</li>
          ))}
        </ul>
      )}
      <FeedList items={items} sources={FEED_SOURCES.map((source) => source.name)} />
    </>
  );
}
