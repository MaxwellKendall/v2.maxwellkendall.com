import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'yaml';
import type { Resume } from './resume';

/** Reads and parses resume/resume.yaml. */
export async function loadResume(): Promise<Resume> {
  const text = await readFile(join(process.cwd(), 'resume', 'resume.yaml'), 'utf8');
  return parse(text) as Resume;
}
