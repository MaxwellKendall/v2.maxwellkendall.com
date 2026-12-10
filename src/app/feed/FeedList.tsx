'use client';

import Image from 'next/image';
import { formatDistanceToNowStrict } from 'date-fns';
import { Vote, rankFeed } from '@/lib/feed/feedback';
import type { FeedItem } from '@/lib/feed/parse';
import SourceScores from './SourceScores';
import { useFeedback } from './useFeedback';

const VOTES: { kind: Vote; label: string; title: string }[] = [
  { kind: 'up', label: '👍', title: 'More like this' },
  { kind: 'down', label: '👎', title: 'Less like this' },
  { kind: 'mute', label: '🔇', title: 'Mute this source' },
];

const FeedCard = ({
  item,
  vote,
}: {
  item: FeedItem;
  vote: (source: string, kind: Vote) => void;
}) => (
  <li className="border-b border-border py-6">
    <p className="text-xs text-subtle">
      {item.source}
      {item.published &&
        ` · ${formatDistanceToNowStrict(new Date(item.published), { addSuffix: true })}`}
    </p>
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group mt-1 block"
    >
      <h2 className="font-semibold text-foreground group-hover:text-accent">
        {item.title}
      </h2>
      {item.thumbnail && (
        <Image
          src={item.thumbnail}
          alt=""
          width={480}
          height={360}
          className="mt-3 aspect-video w-full rounded-lg object-cover"
        />
      )}
      {item.summary && (
        <p className="mt-2 line-clamp-4 text-sm leading-relaxed text-muted">
          {item.summary}
        </p>
      )}
    </a>
    <div className="mt-3 flex gap-1">
      {VOTES.map(({ kind, label, title }) => (
        <button
          key={kind}
          type="button"
          title={title}
          aria-label={`${title}: ${item.source}`}
          onClick={() => vote(item.source, kind)}
          className="rounded-md px-2 py-1 text-sm opacity-60 transition hover:bg-surface hover:opacity-100"
        >
          {label}
        </button>
      ))}
    </div>
  </li>
);

export default function FeedList({
  items,
  sources,
}: {
  items: FeedItem[];
  sources: string[];
}) {
  const { feedback, vote } = useFeedback();

  return (
    <>
      <details className="mb-4 rounded-lg border border-border px-4 py-2">
        <summary className="cursor-pointer text-sm text-muted">Your sources</summary>
        <SourceScores sources={sources} feedback={feedback} vote={vote} />
      </details>
      <ul>
        {rankFeed(items, feedback).map((item) => (
          <FeedCard key={`${item.source}:${item.id}`} item={item} vote={vote} />
        ))}
      </ul>
    </>
  );
}
