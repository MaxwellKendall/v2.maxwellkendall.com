#!/usr/bin/env node
// Renders resume/resume.html to resume/maxwell_kendall_resume.pdf with headless Chrome.
// No npm dependencies: it uses the Chrome already on this machine.
// Set CHROME_PATH to use a specific browser binary.
//
// Usage: npm run build-resume

import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = join(root, 'resume', 'resume.html');
const pdf = join(root, 'resume', 'maxwell_kendall_resume.pdf');

const candidates = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);

const chrome = candidates.find((p) => existsSync(p));
if (!chrome) {
  console.error('No Chrome found. Set CHROME_PATH to a Chrome or Chromium binary.');
  process.exit(1);
}

execFileSync(
  chrome,
  [
    '--headless',
    '--no-sandbox',
    '--disable-gpu',
    '--no-pdf-header-footer',
    '--virtual-time-budget=5000', // let the web fonts load
    `--print-to-pdf=${pdf}`,
    pathToFileURL(html).href,
  ],
  { stdio: ['ignore', 'ignore', 'inherit'] },
);

console.log(`Wrote ${pdf}`);
