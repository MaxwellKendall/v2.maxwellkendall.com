// The resume's content lives in resume/resume.yaml. It feeds both the PDF
// (scripts/build-resume.mjs) and the interactive page at /resume.

export type Role = {
  title: string;
  dates?: string;
  highlights?: string[];
};

export type Company = {
  company: string;
  url?: string;
  dates?: string;
  roles: Role[];
};

export type Resume = {
  name: string;
  title: string;
  contact?: string[];
  summary?: string;
  skills?: { name: string; items: string }[];
  experience?: Company[];
  education?: { heading?: string; entries: Role[] };
};

export type Inline =
  | { type: 'text'; text: string; bold?: boolean }
  | { type: 'link'; href: string; children: Inline[] };

/** Splits the YAML's inline markdown (**bold** and [text](url)) into tokens. */
export function parseInline(source: string, bold = false): Inline[] {
  const tokens: Inline[] = [];
  const pattern = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*(.+?)\*\*/g;
  let last = 0;
  for (const match of source.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > last) tokens.push({ type: 'text', text: source.slice(last, index), bold });
    if (match[1] !== undefined) {
      tokens.push({ type: 'link', href: match[2], children: parseInline(match[1], bold) });
    } else {
      tokens.push(...parseInline(match[3], true));
    }
    last = index + match[0].length;
  }
  if (last < source.length) tokens.push({ type: 'text', text: source.slice(last), bold });
  return tokens;
}

/** The text a reader sees, without markdown syntax. */
export function plainText(source: string): string {
  const flatten = (tokens: Inline[]): string =>
    tokens.map((t) => (t.type === 'text' ? t.text : flatten(t.children))).join('');
  return flatten(parseInline(source));
}

/**
 * Parses "06/2021 – Present" into fractional years, for the timeline.
 * Returns null when the range can't be read.
 */
export function parseRange(
  dates: string | undefined,
  now: Date = new Date()
): { start: number; end: number } | null {
  if (!dates) return null;
  const [from, to] = dates.split(/\s*[–—-]\s*/);
  const toYears = (s: string | undefined): number | null => {
    if (!s) return null;
    if (/present/i.test(s)) return now.getFullYear() + now.getMonth() / 12;
    const m = s.trim().match(/^(\d{1,2})\/(\d{4})$/);
    return m ? Number(m[2]) + (Number(m[1]) - 1) / 12 : null;
  };
  const start = toYears(from);
  const end = toYears(to);
  return start !== null && end !== null && end >= start ? { start, end } : null;
}
