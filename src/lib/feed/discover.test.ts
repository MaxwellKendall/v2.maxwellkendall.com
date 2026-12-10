/**
 * @jest-environment node
 */
import { advertisedFeed, discoverFeed, parseLink } from './discover';

const atom = (title: string) =>
  `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><title>${title}</title></feed>`;
const rss = (title: string) => `<rss version="2.0"><channel><title>${title}</title></channel></rss>`;
const page = (head: string) =>
  `<!DOCTYPE html><html><head><meta charset="utf-8">${head}</head><body><p>Hi<br></p></body></html>`;

const serve = (pages: Record<string, string>) => {
  global.fetch = jest.fn(async (url) => {
    const body = pages[String(url)];
    const response = new Response(body ?? 'missing', { status: body ? 200 : 404 });
    Object.defineProperty(response, 'url', { value: String(url) });
    return response;
  });
};

describe('parseLink', () => {
  it.each(['not a link', 'javascript:alert(1)', 'file:///etc/passwd'])('rejects %s', (link) => {
    expect(() => parseLink(link)).toThrow(/Paste one starting with https:\/\//);
  });

  it('accepts a web link, ignoring surrounding spaces', () => {
    expect(parseLink('  https://fs.blog/  ').href).toBe('https://fs.blog/');
  });
});

describe('advertisedFeed', () => {
  it('finds the feed a YouTube channel page advertises', () => {
    const html = page(
      '<link rel="alternate" type="application/rss+xml" title="RSS" href="https://www.youtube.com/feeds/videos.xml?channel_id=UC1&amp;x=1">',
    );
    expect(advertisedFeed(html, new URL('https://www.youtube.com/@x'))?.href).toBe(
      'https://www.youtube.com/feeds/videos.xml?channel_id=UC1&x=1',
    );
  });

  it('resolves a relative Atom link against the page', () => {
    const html = page(`<link href='/atom.xml' type='application/atom+xml' rel='alternate'>`);
    expect(advertisedFeed(html, new URL('https://blog.example/post/1'))?.href).toBe(
      'https://blog.example/atom.xml',
    );
  });

  it('ignores links that are not feeds', () => {
    const html = page('<link rel="stylesheet" href="/a.css"><link rel="alternate" hreflang="fr" href="/fr">');
    expect(advertisedFeed(html, new URL('https://blog.example/'))).toBeUndefined();
  });
});

describe('discoverFeed', () => {
  it('follows a feed link directly, named by its title', async () => {
    serve({ 'https://fs.blog/feed/': rss('Farnam Street') });
    await expect(discoverFeed('https://fs.blog/feed/')).resolves.toEqual({
      name: 'Farnam Street',
      url: 'https://fs.blog/feed/',
    });
  });

  it('finds the feed behind a page', async () => {
    serve({
      'https://www.youtube.com/@3blue1brown': page(
        '<link rel="alternate" type="application/rss+xml" href="https://www.youtube.com/feeds/videos.xml?channel_id=UC1">',
      ),
      'https://www.youtube.com/feeds/videos.xml?channel_id=UC1': atom('3Blue1Brown'),
    });
    await expect(discoverFeed('https://www.youtube.com/@3blue1brown')).resolves.toEqual({
      name: '3Blue1Brown',
      url: 'https://www.youtube.com/feeds/videos.xml?channel_id=UC1',
    });
  });

  it('says so when a page has no feed', async () => {
    serve({ 'https://example.com/': page('<title>Nothing</title>') });
    await expect(discoverFeed('https://example.com/')).rejects.toThrow(
      "https://example.com/ doesn't advertise an RSS or Atom feed",
    );
  });

  it('reports a page that cannot be fetched', async () => {
    serve({});
    await expect(discoverFeed('https://gone.example/')).rejects.toThrow('https://gone.example/ answered 404');
  });
});
