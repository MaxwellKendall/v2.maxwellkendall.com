import { get, put } from '@vercel/blob';
import type { ReportStore } from './report';

export const REPORT_PATH = 'factory/last-24h.json';

// The SDK finds the store's credentials itself (BLOB_READ_WRITE_TOKEN, or
// BLOB_STORE_ID with Vercel OIDC), set on Vercel when the private store is
// connected to the project

export const blobStore: ReportStore = {
  async save(report) {
    await put(REPORT_PATH, JSON.stringify(report), {
      access: 'private',
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: 'application/json',
      cacheControlMaxAge: 60,
    });
  },

  async load() {
    // useCache: false reads origin storage, so a POST shows up on the next read
    const found = await get(REPORT_PATH, { access: 'private', useCache: false });
    if (!found || !found.stream) return null;
    return JSON.parse(await new Response(found.stream).text());
  },
};
