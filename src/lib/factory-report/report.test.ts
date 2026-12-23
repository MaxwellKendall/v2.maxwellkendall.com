/**
 * @jest-environment node
 */
import { EMPTY_REPORT, MAX_BODY_BYTES, handleReportPost, isAuthorized, parseReport } from './report';
import type { ReportStore } from './report';

const SECRET = 's'.repeat(64);

const window = (n: number) => ({
  report: `The last ${n} hours went fine.`,
  runs: 3,
  succeeded: 2,
  failed: 1,
  limited: 0,
  landed: 1,
  items: [
    { at: '2026-12-23T02:40:00Z', key: 'TKL-1', title: 'A thing', skill: 'build', result: 'landed' },
  ],
});

const validReport = () => ({
  version: 1,
  generatedAt: '2026-12-23T03:00:00Z',
  windows: { '1': window(1), '4': window(4), '8': window(8), '24': window(24) },
  now: [{ key: 'TKL-2', title: 'Another', skill: 'build', startedAt: '2026-12-23T02:55:00Z' }],
  problems: ['one line'],
});

const memoryStore = (): ReportStore & { saved: unknown[] } => {
  const saved: unknown[] = [];
  return {
    saved,
    save: async (report) => {
      saved.push(report);
    },
    load: async () => saved.at(-1) ?? null,
  };
};

const post = (body: string, auth?: string) =>
  new Request('https://blog.test/api/factory/report', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(auth ? { authorization: auth } : {}) },
    body,
  });

describe('isAuthorized', () => {
  it('accepts only the exact bearer secret', () => {
    expect(isAuthorized(`Bearer ${SECRET}`, SECRET)).toBe(true);
    expect(isAuthorized(`Bearer ${SECRET}x`, SECRET)).toBe(false);
    expect(isAuthorized(`Bearer ${'t'.repeat(64)}`, SECRET)).toBe(false);
    expect(isAuthorized(SECRET, SECRET)).toBe(false);
    expect(isAuthorized(null, SECRET)).toBe(false);
  });

  it('rejects everything when no secret is configured', () => {
    expect(isAuthorized('Bearer ', undefined)).toBe(false);
    expect(isAuthorized('Bearer anything', undefined)).toBe(false);
    expect(isAuthorized('Bearer ', '')).toBe(false);
  });
});

describe('parseReport', () => {
  it('accepts the documented shape', () => {
    expect(parseReport(validReport())).toEqual(validReport());
  });

  it.each([
    ['a missing window', () => {
      const r = validReport();
      return { ...r, windows: { '1': r.windows['1'], '4': r.windows['4'], '8': r.windows['8'] } };
    }],
    ['the wrong version', () => ({ ...validReport(), version: 2 })],
    ['a report over 600 characters', () => {
      const r = validReport();
      r.windows['1'].report = 'x'.repeat(601);
      return r;
    }],
    ['more than 20 items in a window', () => {
      const r = validReport();
      r.windows['4'].items = Array.from({ length: 21 }, () => r.windows['4'].items[0]);
      return r;
    }],
    ['a negative count', () => {
      const r = validReport();
      r.windows['8'].runs = -1;
      return r;
    }],
    ['a bad timestamp', () => ({ ...validReport(), generatedAt: 'yesterday' })],
    ['problems that are not strings', () => ({ ...validReport(), problems: [1] })],
    ['an array', () => [validReport()]],
  ])('rejects %s', (_name, make) => {
    expect(parseReport(make())).toBeNull();
  });
});

describe('handleReportPost', () => {
  it.each([
    ['no header', undefined],
    ['a wrong secret', 'Bearer wrong'],
    ['a non-bearer header', `Basic ${SECRET}`],
  ])('returns 401 and stores nothing for %s', async (_name, auth) => {
    const store = memoryStore();
    const res = await handleReportPost(post(JSON.stringify(validReport()), auth), {
      secret: SECRET,
      store,
    });
    expect(res.status).toBe(401);
    expect(store.saved).toHaveLength(0);
  });

  it('returns 401 when the server has no secret configured', async () => {
    const store = memoryStore();
    const res = await handleReportPost(post(JSON.stringify(validReport()), 'Bearer '), {
      secret: undefined,
      store,
    });
    expect(res.status).toBe(401);
    expect(store.saved).toHaveLength(0);
  });

  it('returns 400 for a wrong shape or invalid JSON', async () => {
    const store = memoryStore();
    const deps = { secret: SECRET, store };
    const bad = await handleReportPost(post(JSON.stringify({ version: 1 }), `Bearer ${SECRET}`), deps);
    const garbled = await handleReportPost(post('{not json', `Bearer ${SECRET}`), deps);
    expect(bad.status).toBe(400);
    expect(garbled.status).toBe(400);
    expect(store.saved).toHaveLength(0);
  });

  it('returns 413 for a body over 100 KB', async () => {
    const store = memoryStore();
    const r = validReport();
    r.problems = ['x'.repeat(MAX_BODY_BYTES)];
    const res = await handleReportPost(post(JSON.stringify(r), `Bearer ${SECRET}`), {
      secret: SECRET,
      store,
    });
    expect(res.status).toBe(413);
    expect(store.saved).toHaveLength(0);
  });

  it('stores a valid report so the next read returns it', async () => {
    const store = memoryStore();
    const res = await handleReportPost(post(JSON.stringify(validReport()), `Bearer ${SECRET}`), {
      secret: SECRET,
      store,
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, generatedAt: '2026-12-23T03:00:00Z' });
    expect(await store.load()).toEqual(validReport());
  });

  it('starts empty', () => {
    expect(EMPTY_REPORT).toEqual({ generatedAt: null });
  });
});
