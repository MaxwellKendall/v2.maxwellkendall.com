// Site identity shared by pages, metadata, feeds and crawler files. Safe to
// import from client components (no Node APIs).
import { links } from './links';

// Canonical origin. Previews and the apex domain point here so crawlers
// consolidate on one host.
export const SITE_URL = 'https://www.maxwellkendall.com';
export const SITE_NAME = 'Maxwell Kendall';
export const SITE_DESCRIPTION =
  'Writing by Maxwell Kendall, a staff software engineer, on algorithms, architecture, and building software with other people.';

export const AUTHOR = {
  name: 'Maxwell Kendall',
  url: `${SITE_URL}/about`,
  sameAs: [links.github, links.linkedin],
};

// Advertised in each page's <head> so feed readers find the feed
export const RSS_ALTERNATE = { 'application/rss+xml': `${SITE_URL}/rss.xml` };

// Posts with these tags stay off listings, feeds and search indexes
export const UNLISTED_TAGS = ['private', 'draft'];

export const isUnlisted = (tags: string[]) =>
  tags.some((tag) => UNLISTED_TAGS.includes(tag));

export const postUrl = (slug: string) => `${SITE_URL}/blog/${slug}`;
export const postMarkdownUrl = (slug: string) => `${postUrl(slug)}.md`;
