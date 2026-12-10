/**
 * @jest-environment node
 */
import { parseFeed } from './parse';
import { getFeed } from './get-feed';

jest.mock('./sources', () => ({
  FEED_SOURCES: [
    { name: 'Videos', url: 'https://example.com/videos.xml' },
    { name: 'Essays', url: 'https://example.com/essays.rss' },
    { name: 'Down', url: 'https://example.com/down.rss' },
  ],
}));

const youtubeAtom = (ids: string[]) => `<?xml version="1.0"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/" xmlns="http://www.w3.org/2005/Atom">
  <title>Channel</title>
  ${ids
    .map(
      (id) => `<entry>
    <id>yt:video:${id}</id>
    <title>Video ${id}</title>
    <link rel="alternate" href="https://www.youtube.com/watch?v=${id}"/>
    <published>2026-12-08T22:26:15+00:00</published>
    <media:group>
      <media:thumbnail url="https://i1.ytimg.com/vi/${id}/hqdefault.jpg" width="480" height="360"/>
      <media:description>About ${id}</media:description>
    </media:group>
  </entry>`,
    )
    .join('')}
</feed>`;

const rss = (titles: string[]) => `<?xml version="1.0"?>
<rss version="2.0"><channel><title>Blog</title>
  ${titles
    .map(
      (title) => `<item>
    <title>${title}</title>
    <link>https://example.com/${title}</link>
    <pubDate>Mon, 06 Jan 2020 18:06:47 +0000</pubDate>
    <description><![CDATA[<p>Here&#8217;s <b>${title}</b> &amp; more</p>]]></description>
  </item>`,
    )
    .join('')}
</channel></rss>`;

describe('parseFeed', () => {
  it('reads a YouTube Atom feed into video cards', () => {
    expect(parseFeed(youtubeAtom(['abc']), 'Videos')).toEqual([
      {
        id: 'yt:video:abc',
        source: 'Videos',
        title: 'Video abc',
        url: 'https://www.youtube.com/watch?v=abc',
        summary: 'About abc',
        thumbnail: 'https://i1.ytimg.com/vi/abc/hqdefault.jpg',
        published: '2026-12-08T22:26:15.000Z',
      },
    ]);
  });

  it('reads an RSS feed, turning its HTML description into plain text', () => {
    expect(parseFeed(rss(['habits']), 'Essays')).toEqual([
      {
        id: 'https://example.com/habits',
        source: 'Essays',
        title: 'habits',
        url: 'https://example.com/habits',
        summary: 'Here’s habits & more',
        published: '2020-01-06T18:06:47.000Z',
      },
    ]);
  });

  it('shortens a long summary to tweet length at a word boundary', () => {
    const long = Array.from({ length: 100 }, () => 'word').join(' ');
    const xml = `<rss><channel><item><title>t</title><link>https://x.y</link><description>${long}</description></item></channel></rss>`;
    const [item] = parseFeed(xml, 'Essays');
    expect(item.summary!.length).toBeLessThanOrEqual(281);
    expect(item.summary).toMatch(/word…$/);
  });

  it('leaves out an item with no link', () => {
    const xml = '<rss><channel><item><title>orphan</title></item></channel></rss>';
    expect(parseFeed(xml, 'Essays')).toEqual([]);
  });

  it('rejects a document that is not a feed', () => {
    expect(() => parseFeed('<html><body>Not found</body></html>', 'Essays')).toThrow(
      'response is not an RSS or Atom feed',
    );
  });
});

describe('getFeed', () => {
  const responses: Record<string, Response> = {};

  beforeEach(() => {
    responses['https://example.com/videos.xml'] = new Response(youtubeAtom(['v1', 'v2']));
    responses['https://example.com/essays.rss'] = new Response(rss(['e1']));
    responses['https://example.com/down.rss'] = new Response('gone', { status: 503 });
    global.fetch = jest.fn(async (url) => responses[String(url)]);
  });

  it('takes one item from each source in turn', async () => {
    const { items } = await getFeed();
    expect(items.map((item) => item.title)).toEqual(['Video v1', 'e1', 'Video v2']);
  });

  it('reports a source that failed while the rest still load', async () => {
    const { failures } = await getFeed();
    expect(failures).toEqual([
      { source: 'Down', reason: 'https://example.com/down.rss answered 503' },
    ]);
  });
});
