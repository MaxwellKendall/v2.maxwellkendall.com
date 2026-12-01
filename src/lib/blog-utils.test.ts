/**
 * @jest-environment node
 */
import { describePost, getExcerpt, getPublishedPosts } from './blog-utils';
import { isUnlisted } from './site';

describe('getExcerpt', () => {
  it('reduces Markdown to plain text', () => {
    const markdown = [
      '## Introduction',
      '',
      'No one can make a [pencil](https://fee.org). It is **complex**.',
      '',
      '```js',
      'const ignored = true;',
      '```',
      '',
      '- a list item',
    ].join('\n');
    expect(getExcerpt(markdown)).toBe(
      'Introduction No one can make a pencil. It is complex. a list item'
    );
  });

  it('cuts long text at a word boundary with an ellipsis', () => {
    const excerpt = getExcerpt('word '.repeat(100), 22);
    expect(excerpt).toBe('word word word word…');
  });
});

describe('describePost', () => {
  const post = { slug: 's', title: 'T', tags: [], date: '2026-01-01', readingTime: '' };

  it('prefers the frontmatter description', () => {
    expect(describePost({ ...post, description: ' Given. ' }, 'Body')).toBe('Given.');
  });

  it('falls back to an excerpt of the body', () => {
    expect(describePost(post, 'Body text here')).toBe('Body text here');
  });
});

describe('published posts', () => {
  it('treats draft and private posts as unlisted', () => {
    expect(isUnlisted(['aws', 'draft'])).toBe(true);
    expect(isUnlisted(['private'])).toBe(true);
    expect(isUnlisted(['aws', 'public'])).toBe(false);
  });

  it('leaves unlisted posts out of the published set', () => {
    const published = getPublishedPosts();
    expect(published.length).toBeGreaterThan(0);
    expect(published.some((post) => isUnlisted(post.tags))).toBe(false);
  });
});
