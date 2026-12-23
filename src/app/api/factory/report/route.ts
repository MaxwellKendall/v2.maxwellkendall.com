import { readEnv } from '@/lib/env';
import { blobStore } from '@/lib/factory-report/blob-store';
import { handleReportPost } from '@/lib/factory-report/report';

// The factory posts its hourly status report here (TKL-1525)
export const dynamic = 'force-dynamic';

export const POST = (req: Request) =>
  handleReportPost(req, { secret: readEnv('FACTORY_REPORT_SECRET'), store: blobStore });
