'use server';

import { revalidatePath } from 'next/cache';
import { MAIN_BRANCH, putFile } from '@/lib/publishing/github';
import { discoverFeed } from '@/lib/feed/discover';
import { requireOwner } from '@/lib/feed/owner';
import { SOURCES_PATH, serializeSources } from '@/lib/feed/sources';
import { readCommittedSources } from '@/lib/feed/committed-sources';

export type EditResult = { ok: boolean; message: string } | null;

const LIVE_NOTE = 'The feed updates when Vercel finishes redeploying, in about a minute.';

// Every failure comes back as a message on the page rather than a crash
const attempt = async (edit: () => Promise<string>): Promise<EditResult> => {
  try {
    const message = await edit();
    revalidatePath('/feed/sources');
    return { ok: true, message };
  } catch (error) {
    return { ok: false, message: (error as Error).message };
  }
};

const formText = (form: FormData, field: string) => {
  const value = form.get(field);
  if (typeof value !== 'string' || !value.trim()) throw new Error(`${field} is required`);
  return value.trim();
};

export const addSource = async (_: EditResult, form: FormData) =>
  attempt(async () => {
    await requireOwner();
    const source = await discoverFeed(formText(form, 'link'));
    const sources = await readCommittedSources();
    if (sources.some((s) => s.url === source.url)) {
      throw new Error(`You already follow ${source.name}`);
    }
    await putFile({
      filePath: SOURCES_PATH,
      content: serializeSources([...sources, source]),
      message: `[feed] follow ${source.name}\n\n${source.url}`,
      branch: MAIN_BRANCH,
    });
    return `Following ${source.name}. ${LIVE_NOTE}`;
  });

export const removeSource = async (_: EditResult, form: FormData) =>
  attempt(async () => {
    await requireOwner();
    const url = formText(form, 'url');
    const sources = await readCommittedSources();
    const removed = sources.find((s) => s.url === url);
    if (!removed) throw new Error(`${url} isn't in your sources`);
    await putFile({
      filePath: SOURCES_PATH,
      content: serializeSources(sources.filter((s) => s !== removed)),
      message: `[feed] unfollow ${removed.name}\n\n${removed.url}`,
      branch: MAIN_BRANCH,
    });
    return `Unfollowed ${removed.name}. ${LIVE_NOTE}`;
  });
