import sources from './sources.json';

// The feeds behind /feed. sources.json is edited from /feed/sources, which
// commits it to the repo; any RSS or Atom URL works.
export type FeedSource = { name: string; url: string };

export const SOURCES_PATH = 'src/lib/feed/sources.json';

export const FEED_SOURCES: FeedSource[] = sources;

export const serializeSources = (list: FeedSource[]) =>
  `${JSON.stringify(list, null, 2)}\n`;
