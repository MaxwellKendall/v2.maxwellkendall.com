#!/usr/bin/env node
// Builds the resume from resume/resume.yaml:
//   resume/resume.html            (generated, open it in a browser to preview)
//   resume/maxwell_kendall_resume.pdf
// The PDF is printed with the Chrome already on this machine.
// Set CHROME_PATH to use a specific browser binary.
//
// Usage: npm run build-resume [-- --html-only]

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parse } from 'yaml';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'resume');
const yamlPath = join(dir, 'resume.yaml');
const cssPath = join(dir, 'resume.css');
const htmlPath = join(dir, 'resume.html');
const pdfPath = join(dir, 'maxwell_kendall_resume.pdf');

const escape = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Inline markdown: **bold** and [text](url). Everything else is escaped.
const md = (s = '') =>
  escape(s)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, text, url) => {
      const cls = /^mailto:/.test(url) ? '' : ' class="inline"';
      return `<a${cls} href="${url}">${text}</a>`;
    })
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

const row = (left, dates) =>
  `<div class="row">${left}${dates ? `<span class="dates">${escape(dates)}</span>` : ''}</div>`;

const bullets = (items = []) =>
  items.length ? `<ul>${items.map((i) => `<li>${md(i)}</li>`).join('')}</ul>` : '';

const role = (r, titleClass = 'role-title') =>
  `<div class="role">${row(`<span class="${titleClass}">${md(r.title)}</span>`, r.dates)}${bullets(r.highlights)}</div>`;

function render(r) {
  const company = (c) => {
    const name = c.url
      ? `<a class="company-name" href="${escape(c.url)}">${escape(c.company)}</a>`
      : `<span class="company-name">${escape(c.company)}</span>`;
    return `<div class="company">${row(name, c.dates)}${c.roles.map((x) => role(x)).join('')}</div>`;
  };

  const sections = [];
  if (r.summary) sections.push(`<section><p class="summary">${md(r.summary)}</p></section>`);
  if (r.skills?.length) {
    const rows = r.skills.map((s) => `<dt>${escape(s.name)}</dt><dd>${md(s.items)}</dd>`).join('');
    sections.push(`<section><h2>Skills</h2><dl class="skills">${rows}</dl></section>`);
  }
  if (r.experience?.length) {
    sections.push(`<section><h2>Experience</h2>${r.experience.map(company).join('')}</section>`);
  }
  if (r.education?.entries?.length) {
    const heading = escape(r.education.heading ?? 'Education');
    sections.push(`<section><h2>${heading}</h2>${r.education.entries.map((e) => role(e, 'entry-title')).join('')}</section>`);
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escape(r.name)} · Resume</title>
<!-- Generated from resume/resume.yaml by npm run build-resume. Do not edit. -->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Source+Serif+4:opsz,wght@8..60,600&display=swap" rel="stylesheet">
<style>
${readFileSync(cssPath, 'utf8')}</style>
</head>
<body>
<div class="page">
<header>
  <div><h1>${escape(r.name)}</h1><div class="title">${escape(r.title)}</div></div>
  <div class="contact">${(r.contact ?? []).map(md).join('<br>')}</div>
</header>
${sections.join('\n')}
</div>
</body>
</html>
`;
}

const resume = parse(readFileSync(yamlPath, 'utf8'));
writeFileSync(htmlPath, render(resume));
console.log(`Wrote ${htmlPath}`);

if (process.argv.includes('--html-only')) process.exit(0);

const chrome = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
]
  .filter(Boolean)
  .find((p) => existsSync(p));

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
    `--print-to-pdf=${pdfPath}`,
    pathToFileURL(htmlPath).href,
  ],
  { stdio: ['ignore', 'ignore', 'inherit'] },
);

console.log(`Wrote ${pdfPath}`);
