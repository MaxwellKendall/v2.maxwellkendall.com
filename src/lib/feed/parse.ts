import { XMLParser } from 'fast-xml-parser';

export type FeedItem = {
  id: string;
  source: string;
  title: string;
  url: string;
  summary?: string;
  thumbnail?: string;
  published?: string;
};

// Cards stay tweet-length; the link carries the rest
const SUMMARY_LENGTH = 280;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  isArray: (name) => ['item', 'entry', 'link'].includes(name),
});

// A node is a string, or an object holding its text beside its attributes
const text = (node: unknown): string | undefined => {
  if (node == null) return undefined;
  if (typeof node === 'object') return text((node as { '#text'?: unknown })['#text']);
  return String(node).trim() || undefined;
};

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…',
};

const toPlainText = (html: string) =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&([a-z]+);/gi, (entity, name) => NAMED_ENTITIES[name.toLowerCase()] ?? entity)
    .replace(/\s+/g, ' ')
    .trim();

const shorten = (value: string | undefined) => {
  if (!value) return undefined;
  const plain = toPlainText(value);
  if (plain.length <= SUMMARY_LENGTH) return plain || undefined;
  return `${plain.slice(0, plain.lastIndexOf(' ', SUMMARY_LENGTH))}…`;
};

const isoDate = (value: string | undefined) => {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
};

// Parsed XML has no static shape; each reader below checks what it uses
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = Record<string, any>;

const fromAtomEntry = (entry: Node, source: string): FeedItem | undefined => {
  const links: Node[] = entry.link ?? [];
  const url = (links.find((l) => (l['@_rel'] ?? 'alternate') === 'alternate') ?? links[0])?.['@_href'];
  const title = text(entry.title);
  if (!url || !title) return undefined;
  const media: Node = entry['media:group'] ?? {};
  return {
    id: text(entry.id) ?? url,
    source,
    title: toPlainText(title),
    url,
    summary: shorten(text(entry.summary) ?? text(media['media:description']) ?? text(entry.content)),
    thumbnail: media['media:thumbnail']?.['@_url'],
    published: isoDate(text(entry.published) ?? text(entry.updated)),
  };
};

const fromRssItem = (item: Node, source: string): FeedItem | undefined => {
  const url = text(item.link?.[0]);
  const title = text(item.title);
  if (!url || !title) return undefined;
  return {
    id: text(item.guid) ?? url,
    source,
    title: toPlainText(title),
    url,
    summary: shorten(text(item.description) ?? text(item['content:encoded'])),
    published: isoDate(text(item.pubDate) ?? text(item['dc:date'])),
  };
};

// Reads an RSS 2.0 or Atom document into feed items, newest-first as the
// publisher ordered them. Entries with no title or link are left out, since
// there is nothing to show or open.
export const parseFeed = (xml: string, source: string): FeedItem[] => {
  const doc: Node = parser.parse(xml);
  const entries: Node[] | undefined = doc.feed ? doc.feed.entry ?? [] : doc.rss?.channel?.item;
  if (!entries) throw new Error("response is not an RSS or Atom feed");
  const toItem = doc.feed ? fromAtomEntry : fromRssItem;
  return entries.map((entry) => toItem(entry, source)).filter((item): item is FeedItem => !!item);
};

// The feed's own title, or null when the document isn't an RSS or Atom feed
export const readFeedTitle = (xml: string): string | undefined | null => {
  const doc: Node = parser.parse(xml);
  if (doc.feed) return text(doc.feed.title);
  if (doc.rss?.channel) return text(doc.rss.channel.title);
  return null;
};
