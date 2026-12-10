import type { FeedItem } from './parse';

// Your votes on each source, kept in the browser that cast them
export type SourceFeedback = { up: number; down: number; muted: boolean };
export type Feedback = Record<string, SourceFeedback>;
export type Vote = 'up' | 'down' | 'mute' | 'unmute';

// Net thumbs-down at which a source drops out of the feed
const HIDE_AT_SCORE = -3;

const NO_FEEDBACK: SourceFeedback = { up: 0, down: 0, muted: false };

export const feedbackFor = (feedback: Feedback, source: string) =>
  feedback[source] ?? NO_FEEDBACK;

export const scoreOf = ({ up, down }: SourceFeedback) => up - down;

export const isHidden = (entry: SourceFeedback) =>
  entry.muted || scoreOf(entry) <= HIDE_AT_SCORE;

export const applyVote = (feedback: Feedback, source: string, vote: Vote): Feedback => {
  const entry = feedbackFor(feedback, source);
  const next = {
    up: { ...entry, up: entry.up + 1 },
    down: { ...entry, down: entry.down + 1 },
    mute: { ...entry, muted: true },
    // Unmuting is a fresh start, or a hidden source would stay hidden
    unmute: NO_FEEDBACK,
  }[vote];
  return { ...feedback, [source]: next };
};

// Drops hidden sources and, within each round of the interleaved feed, puts
// the sources you've liked most first
export const rankFeed = (items: FeedItem[], feedback: Feedback) => {
  const seen: Record<string, number> = {};
  return items
    .filter((item) => !isHidden(feedbackFor(feedback, item.source)))
    .map((item) => {
      const round = seen[item.source] ?? 0;
      seen[item.source] = round + 1;
      return { item, round };
    })
    .sort(
      (a, b) =>
        a.round - b.round ||
        scoreOf(feedbackFor(feedback, b.item.source)) - scoreOf(feedbackFor(feedback, a.item.source)),
    )
    .map(({ item }) => item);
};

// Untrusted: localStorage can hold anything. Malformed entries are dropped and
// unreadable JSON starts you over, rather than breaking the feed for good.
export const readFeedback = (raw: string | null): Feedback => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw ?? '{}');
  } catch {
    return {};
  }
  if (!parsed || typeof parsed !== 'object') return {};
  return Object.fromEntries(
    Object.entries(parsed).filter(
      ([, v]) =>
        Number.isInteger(v?.up) && Number.isInteger(v?.down) && typeof v?.muted === 'boolean',
    ),
  );
};
