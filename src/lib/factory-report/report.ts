import { createHash, timingSafeEqual } from 'crypto';
import { z } from 'zod';

// The factory's hourly status report (TKL-1525). The factory POSTs it here;
// the MCP `factory_report` tool reads it back for Maxwell's widget. It is
// private: it lives only in a private Blob store, never in this public repo.

export const MAX_BODY_BYTES = 100 * 1024;

export const EMPTY_REPORT = { generatedAt: null } as const;

const isoTime = z.iso.datetime({ offset: true });
const count = z.number().int().nonnegative();

const reportWindow = z.object({
  report: z.string().max(600),
  runs: count,
  succeeded: count,
  failed: count,
  limited: count,
  landed: count,
  items: z
    .array(
      z.object({
        at: isoTime,
        key: z.string(),
        title: z.string(),
        skill: z.string(),
        result: z.string(),
      })
    )
    .max(20),
});

export const factoryReportSchema = z.object({
  version: z.literal(1),
  generatedAt: isoTime,
  windows: z.object({ '1': reportWindow, '4': reportWindow, '8': reportWindow, '24': reportWindow }),
  now: z.array(
    z.object({ key: z.string(), title: z.string(), skill: z.string(), startedAt: isoTime })
  ),
  problems: z.array(z.string()),
});

export type FactoryReport = z.infer<typeof factoryReportSchema>;

export interface ReportStore {
  save(report: FactoryReport): Promise<void>;
  load(): Promise<unknown | null>;
}

export const parseReport = (value: unknown): FactoryReport | null => {
  const parsed = factoryReportSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
};

// Constant-time comparison of the bearer token against the configured secret.
// Hashing both sides first gives equal-length buffers whatever was sent.
export const isAuthorized = (header: string | null, secret: string | undefined): boolean => {
  if (!secret || !header?.startsWith('Bearer ')) return false;
  const digest = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(header.slice('Bearer '.length)), digest(secret));
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

export async function handleReportPost(
  req: Request,
  { secret, store }: { secret: string | undefined; store: ReportStore }
): Promise<Response> {
  if (!isAuthorized(req.headers.get('authorization'), secret)) {
    return json(401, { error: 'unauthorized' });
  }

  const declared = Number(req.headers.get('content-length'));
  if (declared > MAX_BODY_BYTES) return json(413, { error: 'body over 100 KB' });
  const raw = new Uint8Array(await req.arrayBuffer());
  if (raw.byteLength > MAX_BODY_BYTES) return json(413, { error: 'body over 100 KB' });

  let body: unknown;
  try {
    body = JSON.parse(new TextDecoder().decode(raw));
  } catch {
    return json(400, { error: 'body is not JSON' });
  }
  const report = parseReport(body);
  if (!report) return json(400, { error: 'body does not match the report shape' });

  await store.save(report);
  return json(200, { ok: true, generatedAt: report.generatedAt });
}

export const readFactoryReport = async (store: ReportStore) =>
  (await store.load()) ?? EMPTY_REPORT;
