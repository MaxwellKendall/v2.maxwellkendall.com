import { Feedback, applyVote, rankFeed, readFeedback } from './feedback';
import type { FeedItem } from './parse';

const item = (source: string, n: number): FeedItem => ({
  id: `${source}${n}`,
  source,
  title: `${source}${n}`,
  url: `https://example.com/${source}${n}`,
});

// The server's interleaved order: one from each source in turn
const feed = [item('a', 1), item('b', 1), item('c', 1), item('a', 2), item('b', 2), item('c', 2)];
const titles = (items: FeedItem[]) => items.map((i) => i.title);

const votes = (...cast: [string, Parameters<typeof applyVote>[2]][]) =>
  cast.reduce<Feedback>((fb, [source, vote]) => applyVote(fb, source, vote), {});

describe('rankFeed', () => {
  it('keeps the interleaved order when you have not voted', () => {
    expect(titles(rankFeed(feed, {}))).toEqual(['a1', 'b1', 'c1', 'a2', 'b2', 'c2']);
  });

  it('puts a liked source first in each round', () => {
    expect(titles(rankFeed(feed, votes(['c', 'up'])))).toEqual(['c1', 'a1', 'b1', 'c2', 'a2', 'b2']);
  });

  it('puts a disliked source last in each round', () => {
    expect(titles(rankFeed(feed, votes(['a', 'down'])))).toEqual(['b1', 'c1', 'a1', 'b2', 'c2', 'a2']);
  });

  it('hides a muted source', () => {
    expect(titles(rankFeed(feed, votes(['b', 'mute'])))).toEqual(['a1', 'c1', 'a2', 'c2']);
  });

  it('hides a source after three net thumbs-down', () => {
    const twice = votes(['a', 'down'], ['a', 'down']);
    expect(titles(rankFeed(feed, twice))).toContain('a1');
    expect(titles(rankFeed(feed, applyVote(twice, 'a', 'down')))).not.toContain('a1');
  });

  it('brings a hidden source back with a clean slate when unmuted', () => {
    const hidden = votes(['a', 'down'], ['a', 'down'], ['a', 'down'], ['a', 'mute']);
    const back = applyVote(hidden, 'a', 'unmute');
    expect(back.a).toEqual({ up: 0, down: 0, muted: false });
    expect(titles(rankFeed(feed, back))).toEqual(titles(feed));
  });
});

describe('readFeedback', () => {
  it('reads back what was stored', () => {
    const stored = votes(['a', 'up'], ['b', 'mute']);
    expect(readFeedback(JSON.stringify(stored))).toEqual(stored);
  });

  it.each([
    ['nothing stored', null],
    ['unreadable JSON', '{not json'],
    ['a non-object', '42'],
  ])('starts empty given %s', (_, raw) => {
    expect(readFeedback(raw)).toEqual({});
  });

  it('drops malformed entries and keeps the rest', () => {
    const raw = JSON.stringify({ a: { up: 1, down: 0, muted: false }, b: { up: 'lots' }, c: null });
    expect(readFeedback(raw)).toEqual({ a: { up: 1, down: 0, muted: false } });
  });
});
