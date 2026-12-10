import { MAIN_BRANCH, getFile } from '../publishing/github';
import { SOURCES_PATH, type FeedSource } from './sources';

const isSource = (value: unknown): value is FeedSource =>
  typeof (value as FeedSource)?.name === 'string' &&
  typeof (value as FeedSource)?.url === 'string';

// The source list as committed on main, which can be ahead of this deploy
export async function readCommittedSources(): Promise<FeedSource[]> {
  const file = await getFile(SOURCES_PATH, MAIN_BRANCH);
  if (!file) throw new Error(`${SOURCES_PATH} is missing on ${MAIN_BRANCH}`);
  const parsed: unknown = JSON.parse(file.content);
  if (!Array.isArray(parsed) || !parsed.every(isSource)) {
    throw new Error(`${SOURCES_PATH} on ${MAIN_BRANCH} isn't a list of { name, url }`);
  }
  return parsed;
}
