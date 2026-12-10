import { FEED_SOURCES } from './sources';
import { FeedItem, parseFeed } from './parse';

// Each source contributes its newest few, so a prolific one can't bury the rest
const ITEMS_PER_SOURCE = 8;
const REFRESH_SECONDS = 60 * 60;
const TIMEOUT_MS = 10_000;

export type FeedFailure = { source: string; reason: string };

const fetchSource = async (name: string, url: string) => {
  const response = await fetch(url, {
    next: { revalidate: REFRESH_SECONDS },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return parseFeed(await response.text(), name).slice(0, ITEMS_PER_SOURCE);
};

// One from each source in turn, so the scroll keeps changing subject
const interleave = (lists: FeedItem[][]) =>
  Array.from({ length: Math.max(0, ...lists.map((l) => l.length)) }, (_, i) =>
    lists.flatMap((list) => list[i] ?? []),
  ).flat();

// Every source is fetched; one that fails is reported, not hidden, and the
// others still fill the feed
export const getFeed = async () => {
  const results = await Promise.allSettled(
    FEED_SOURCES.map(({ name, url }) => fetchSource(name, url)),
  );
  const failures: FeedFailure[] = [];
  const lists = results.flatMap((result, i) => {
    if (result.status === 'fulfilled') return [result.value];
    failures.push({ source: FEED_SOURCES[i].name, reason: String(result.reason?.message ?? result.reason) });
    return [];
  });
  return { items: interleave(lists), failures };
};
