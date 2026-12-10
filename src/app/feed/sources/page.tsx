import Link from 'next/link';
import { currentOwner } from '@/lib/feed/owner';
import { readCommittedSources } from '@/lib/feed/committed-sources';
import SourcesEditor from './SourcesEditor';

export const metadata = {
  title: 'Feed sources',
  robots: { index: false, follow: false },
};

export default async function FeedSources() {
  const owner = await currentOwner();

  return (
    <>
      <header className="mb-8">
        <Link href="/feed" className="text-sm text-accent hover:underline">
          ← Feed
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Sources</h1>
        <p className="mt-2 text-muted">
          Each change is committed to the site&apos;s repo. Thumbs are the ones
          you gave in this browser.
        </p>
      </header>
      {owner ? (
        <SourcesEditor sources={await readCommittedSources()} />
      ) : (
        <a
          href="/feed/sources/sign-in"
          className="inline-block rounded-md bg-accent px-4 py-2 text-sm font-medium text-background"
        >
          Sign in with GitHub to edit
        </a>
      )}
    </>
  );
}
