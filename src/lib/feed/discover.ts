import { readFeedTitle } from './parse';
import type { FeedSource } from './sources';

const TIMEOUT_MS = 10_000;
const FEED_TYPES = ['application/rss+xml', 'application/atom+xml'];

// Accepts only an absolute http(s) link; anything else is a typo or a trick
export const parseLink = (link: string) => {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    throw new Error(`"${link}" isn't a link. Paste one starting with https://`);
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error(`"${link}" isn't a web link. Paste one starting with https://`);
  }
  return url;
};

const fetchText = async (url: URL) => {
  const response = await fetch(url, {
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return { text: await response.text(), finalUrl: new URL(response.url || url) };
};

const attribute = (tag: string, name: string) =>
  tag.match(new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`, 'i'))?.[1];

// The feed a page advertises in its <head>, the way browsers and feed readers
// find it: <link rel="alternate" type="application/rss+xml" href="…">.
// YouTube channel pages advertise their videos.xml feed this way too.
export const advertisedFeed = (html: string, pageUrl: URL): URL | undefined => {
  const tag = (html.match(/<link\b[^>]*>/gi) ?? []).find(
    (link) =>
      attribute(link, 'rel')?.toLowerCase().split(/\s+/).includes('alternate') &&
      FEED_TYPES.includes(attribute(link, 'type')?.toLowerCase() ?? '') &&
      attribute(link, 'href'),
  );
  return tag ? new URL(attribute(tag, 'href')!.replace(/&amp;/g, '&'), pageUrl) : undefined;
};

// Turns any link (a feed, a blog, a YouTube channel) into a source to follow
export async function discoverFeed(link: string): Promise<FeedSource> {
  const page = await fetchText(parseLink(link));
  const ownTitle = readFeedTitle(page.text);
  if (ownTitle !== null) {
    return { name: ownTitle ?? page.finalUrl.hostname, url: page.finalUrl.toString() };
  }

  const feedUrl = advertisedFeed(page.text, page.finalUrl);
  if (!feedUrl) throw new Error(`${page.finalUrl} doesn't advertise an RSS or Atom feed`);
  const feed = await fetchText(feedUrl);
  const title = readFeedTitle(feed.text);
  if (title === null) throw new Error(`${feedUrl} isn't an RSS or Atom feed`);
  return { name: title ?? page.finalUrl.hostname, url: feedUrl.toString() };
}
