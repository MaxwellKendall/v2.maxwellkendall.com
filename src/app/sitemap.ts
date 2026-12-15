import type { MetadataRoute } from 'next';
import { getPublishedPosts } from '@/lib/blog-utils';
import { SITE_URL, postUrl } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getPublishedPosts();
  const latest = posts[0]?.date ? new Date(posts[0].date) : new Date();

  return [
    { url: SITE_URL, lastModified: latest, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/about`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/resume`, changeFrequency: 'monthly', priority: 0.8 },
    ...posts.map((post) => ({
      url: postUrl(post.slug),
      lastModified: post.date ? new Date(post.date) : undefined,
      changeFrequency: 'yearly' as const,
      priority: 0.7,
    })),
  ];
}
