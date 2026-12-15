/**
 * @jest-environment node
 */
import { parseInline, parseRange, plainText } from './resume';
import { loadResume } from './resume.server';

describe('parseInline', () => {
  it('splits bold and links, including bold inside a link', () => {
    expect(parseInline('Led the [**Theta Lake**](https://x.co) work: **$2M+ ARR**.')).toEqual([
      { type: 'text', text: 'Led the ', bold: false },
      { type: 'link', href: 'https://x.co', children: [{ type: 'text', text: 'Theta Lake', bold: true }] },
      { type: 'text', text: ' work: ', bold: false },
      { type: 'text', text: '$2M+ ARR', bold: true },
      { type: 'text', text: '.', bold: false },
    ]);
  });

  it('leaves plain text alone', () => {
    expect(parseInline('Tier I and II support.')).toEqual([
      { type: 'text', text: 'Tier I and II support.', bold: false },
    ]);
  });
});

describe('plainText', () => {
  it('drops the markdown syntax', () => {
    expect(plainText('Shipped [Profile Cards](https://x.co), **company-wide**.')).toBe(
      'Shipped Profile Cards, company-wide.'
    );
  });
});

describe('parseRange', () => {
  const now = new Date(2026, 11, 1);

  it('reads month/year ranges', () => {
    expect(parseRange('01/2021 – 05/2021', now)).toEqual({ start: 2021, end: 2021 + 4 / 12 });
  });

  it('treats Present as now', () => {
    expect(parseRange('06/2021 – Present', now)).toEqual({ start: 2021 + 5 / 12, end: 2026 + 11 / 12 });
  });

  it('returns null for missing or unreadable dates', () => {
    expect(parseRange(undefined)).toBeNull();
    expect(parseRange('June 2014 - May 2015')).toBeNull();
  });
});

describe('resume.yaml', () => {
  it('parses, and every dated role has a readable range', async () => {
    const resume = await loadResume();
    expect(resume.name).toBeTruthy();
    for (const company of resume.experience ?? []) {
      expect(parseRange(company.dates)).not.toBeNull();
      for (const role of company.roles) {
        if (role.dates) expect(parseRange(role.dates)).not.toBeNull();
      }
    }
  });
});
