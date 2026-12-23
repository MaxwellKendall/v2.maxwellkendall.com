/**
 * @jest-environment node
 */
import { get, put } from '@vercel/blob';
import { REPORT_PATH, blobStore } from './blob-store';
import { readFactoryReport } from './report';

jest.mock('@vercel/blob', () => ({ get: jest.fn(), put: jest.fn() }));

const mockedGet = get as jest.MockedFunction<typeof get>;
const mockedPut = put as jest.MockedFunction<typeof put>;

const streamOf = (text: string) =>
  new Response(text).body as ReadableStream<Uint8Array>;

beforeEach(() => jest.resetAllMocks());

describe('blobStore', () => {
  it('overwrites one private file', async () => {
    mockedPut.mockResolvedValue({} as Awaited<ReturnType<typeof put>>);
    await blobStore.save({ generatedAt: '2026-12-23T03:00:00Z' });
    expect(REPORT_PATH).toBe('factory/last-24h.json');
    expect(mockedPut).toHaveBeenCalledWith(
      REPORT_PATH,
      JSON.stringify({ generatedAt: '2026-12-23T03:00:00Z' }),
      expect.objectContaining({
        access: 'private',
        allowOverwrite: true,
        addRandomSuffix: false,
        contentType: 'application/json',
      })
    );
  });

  it('reads the latest copy, bypassing the cache', async () => {
    mockedGet.mockResolvedValue({
      statusCode: 200,
      stream: streamOf('{"generatedAt":"2026-12-23T03:00:00Z"}'),
    } as unknown as Awaited<ReturnType<typeof get>>);
    await expect(blobStore.load()).resolves.toEqual({ generatedAt: '2026-12-23T03:00:00Z' });
    expect(mockedGet).toHaveBeenCalledWith(
      REPORT_PATH,
      expect.objectContaining({ access: 'private', useCache: false })
    );
  });

  it('returns null when nothing is stored', async () => {
    mockedGet.mockResolvedValue(null);
    await expect(blobStore.load()).resolves.toBeNull();
  });
});

describe('readFactoryReport', () => {
  it('returns {generatedAt: null} with nothing stored', async () => {
    mockedGet.mockResolvedValue(null);
    await expect(readFactoryReport(blobStore)).resolves.toEqual({ generatedAt: null });
  });
});
