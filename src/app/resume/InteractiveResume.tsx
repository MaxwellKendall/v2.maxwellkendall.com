'use client';

import { Fragment, useMemo, useState } from 'react';
import { links } from '@/lib/links';
import { parseInline, parseRange, plainText, type Inline, type Resume, type Role } from '@/lib/resume';

const QUICK_FILTERS = ['AI', 'ARR', 'Led', 'AWS', 'Documentation'];

const roleId = (company: string, title: string) =>
  `${company}-${plainText(title)}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Matches the query at the start of a word, so "AI" doesn't match "maintain". */
const queryPattern = (query: string) => new RegExp(`(?<![\\p{L}\\p{N}])(${escapeRegExp(query)})`, 'giu');

const matches = (text: string, query: string) =>
  !query.trim() || queryPattern(query.trim()).test(plainText(text));

/** Renders inline tokens, wrapping occurrences of the query in <mark>. */
function Rich({ source, query = '' }: { source: string; query?: string }) {
  const mark = (text: string) => {
    if (!query.trim()) return text;
    const parts = text.split(queryPattern(query.trim()));
    return parts.map((part, i) =>
      i % 2 === 1 ? (
        <mark key={i} className="rounded-sm bg-[color-mix(in_srgb,var(--accent)_22%,transparent)] px-0.5 text-foreground">
          {part}
        </mark>
      ) : (
        <Fragment key={i}>{part}</Fragment>
      )
    );
  };
  const render = (tokens: Inline[]) =>
    tokens.map((t, i) =>
      t.type === 'link' ? (
        <a key={i} href={t.href} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
          {render(t.children)}
        </a>
      ) : t.bold ? (
        <strong key={i} className="font-semibold text-foreground">
          {mark(t.text)}
        </strong>
      ) : (
        <Fragment key={i}>{mark(t.text)}</Fragment>
      )
    );
  return <>{render(parseInline(source))}</>;
}

type TimelineRole = { id: string; company: string; title: string; start: number; end: number; lane: number };

function Timeline({ roles, active, onSelect }: { roles: TimelineRole[]; active: string | null; onSelect: (id: string) => void }) {
  if (!roles.length) return null;
  const min = Math.floor(Math.min(...roles.map((r) => r.start)));
  const max = Math.max(...roles.map((r) => r.end));
  const span = max - min;
  const years = Array.from({ length: Math.floor(max) - min + 1 }, (_, i) => min + i);
  const companies = [...new Set(roles.map((r) => r.company))];
  const tones = ['bg-accent', 'bg-[color-mix(in_srgb,var(--accent)_60%,transparent)]', 'bg-[color-mix(in_srgb,var(--accent)_35%,transparent)]', 'bg-[color-mix(in_srgb,var(--accent)_20%,transparent)]'];

  return (
    <div className="mt-8" aria-label="Career timeline">
      <div className="relative h-4">
        {roles.map((r) => (
          <button
            key={r.id}
            type="button"
            title={`${plainText(r.title)} · ${r.company}`}
            onClick={() => onSelect(r.id)}
            className={`absolute h-3 rounded-sm transition-all hover:h-4 hover:-translate-y-0.5 ${
              tones[companies.indexOf(r.company) % tones.length]
            } ${active === r.id ? 'outline outline-2 outline-offset-2 outline-foreground' : ''}`}
            style={{
              left: `${((r.start - min) / span) * 100}%`,
              width: `calc(${((r.end - r.start) / span) * 100}% - 2px)`,
              top: r.lane * 16,
            }}
          >
            <span className="sr-only">{plainText(r.title)}</span>
          </button>
        ))}
      </div>
      <div className="relative mt-1 h-4 text-[11px] tabular-nums text-subtle">
        {years.map((y) => (
          <span key={y} className="absolute -translate-x-1/2" style={{ left: `${((y - min) / span) * 100}%` }}>
            {y % 2 === 0 || years.length < 8 ? `’${String(y).slice(2)}` : ''}
          </span>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {companies.map((c, i) => (
          <span key={c} className="inline-flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-sm ${tones[i % tones.length]}`} />
            {c}
          </span>
        ))}
      </div>
    </div>
  );
}

function RoleBlock({
  id,
  role,
  query,
  open,
  active,
  onToggle,
}: {
  id: string;
  role: Role;
  query: string;
  open: boolean;
  active: boolean;
  onToggle: () => void;
}) {
  const highlights = (role.highlights ?? []).filter((h) => matches(h, query));
  const hidden = (role.highlights?.length ?? 0) - highlights.length;
  const dimmed = query && !highlights.length;

  return (
    <div
      id={id}
      className={`scroll-mt-32 rounded-lg px-3 py-2 -mx-3 transition-colors ${active ? 'bg-surface' : ''} ${
        dimmed ? 'opacity-40' : ''
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="group flex w-full items-baseline justify-between gap-4 text-left"
      >
        <span className="font-medium">
          <span
            aria-hidden
            className={`mr-1.5 inline-block text-xs text-subtle transition-transform ${open ? 'rotate-90' : ''}`}
          >
            ▸
          </span>
          <Rich source={role.title} />
        </span>
        {role.dates && <span className="shrink-0 text-sm tabular-nums text-subtle">{role.dates}</span>}
      </button>
      {open && highlights.length > 0 && (
        <ul className="mt-2 space-y-1.5 pl-5 text-[15px] leading-relaxed text-muted">
          {highlights.map((h) => (
            <li key={h} className="relative before:absolute before:-left-3.5 before:top-[0.7em] before:h-1 before:w-1 before:rounded-full before:bg-subtle">
              <Rich source={h} query={query} />
            </li>
          ))}
        </ul>
      )}
      {open && query && hidden > 0 && highlights.length > 0 && (
        <p className="mt-1 pl-5 text-xs text-subtle">
          {hidden} more not matching “{query}”
        </p>
      )}
    </div>
  );
}

export default function InteractiveResume({ resume }: { resume: Resume }) {
  const [query, setQuery] = useState('');
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const [active, setActive] = useState<string | null>(null);

  const experience = useMemo(() => resume.experience ?? [], [resume.experience]);

  const timelineRoles = useMemo(() => {
    const out: TimelineRole[] = [];
    for (const c of experience) {
      c.roles.forEach((r) => {
        const range = parseRange(r.dates ?? (c.roles.length === 1 ? c.dates : undefined));
        if (range) out.push({ id: roleId(c.company, r.title), company: c.company, title: r.title, ...range, lane: 0 });
      });
    }
    return out;
  }, [experience]);

  const allIds = experience.flatMap((c) => c.roles.map((r) => roleId(c.company, r.title)));
  const total = experience.flatMap((c) => c.roles.flatMap((r) => r.highlights ?? [])).length;
  const shown = experience.flatMap((c) => c.roles.flatMap((r) => (r.highlights ?? []).filter((h) => matches(h, query)))).length;

  const toggle = (id: string) =>
    setClosed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const select = (id: string) => {
    setActive(id);
    setClosed((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const pickFilter = (value: string) => setQuery((q) => (q.toLowerCase() === value.toLowerCase() ? '' : value));

  return (
    <article>
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{resume.name}</h1>
          <p className="mt-1 text-lg text-accent">{resume.title}</p>
        </div>
        <a
          href={links.resume}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 self-start rounded-md border border-border px-3 py-1.5 text-sm text-muted transition-colors hover:border-accent hover:text-foreground sm:self-auto"
        >
          Download PDF <span aria-hidden>↓</span>
        </a>
      </header>

      {resume.summary && (
        <p className="mt-6 leading-relaxed text-muted">
          <Rich source={resume.summary} />
        </p>
      )}

      {resume.skills?.length ? (
        <dl className="mt-6 space-y-3">
          {resume.skills.map((s) => (
            <div key={s.name} className="sm:flex sm:gap-4">
              <dt className="w-32 shrink-0 text-sm font-medium">{s.name}</dt>
              <dd className="mt-1 flex flex-wrap gap-1.5 sm:mt-0">
                {plainText(s.items)
                  .split(/,\s*/)
                  .map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => pickFilter(item)}
                      className={`rounded-full border px-2.5 py-0.5 text-xs transition-colors ${
                        query.toLowerCase() === item.toLowerCase()
                          ? 'border-accent bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] text-foreground'
                          : 'border-border text-muted hover:border-accent hover:text-foreground'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}

      <Timeline roles={timelineRoles} active={active} onSelect={select} />

      <section className="mt-10">
        <div className="sticky top-14 z-[5] -mx-4 border-b border-border bg-background/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter experience…"
              aria-label="Filter experience"
              className="w-44 rounded-md border border-border bg-background px-2.5 py-1 text-sm outline-none focus:border-accent"
            />
            {QUICK_FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => pickFilter(f)}
                className={`rounded-full px-2.5 py-0.5 text-xs transition-colors ${
                  query.toLowerCase() === f.toLowerCase()
                    ? 'bg-accent text-background'
                    : 'bg-surface text-muted hover:text-foreground'
                }`}
              >
                {f}
              </button>
            ))}
            <span className="ml-auto flex items-center gap-3 text-xs text-subtle">
              {query && (
                <span className="tabular-nums">
                  {shown} of {total}
                </span>
              )}
              <button
                type="button"
                className="hover:text-foreground"
                onClick={() => setClosed(closed.size ? new Set() : new Set(allIds))}
              >
                {closed.size ? 'Expand all' : 'Collapse all'}
              </button>
            </span>
          </div>
        </div>

        <div className="mt-6 space-y-10">
          {experience.map((c) => (
            <div key={c.company}>
              <div className="flex items-baseline justify-between gap-4 border-b border-border pb-2">
                <h2 className="text-xl font-semibold tracking-tight">
                  {c.url ? (
                    <a href={c.url} target="_blank" rel="noopener noreferrer" className="hover:text-accent">
                      {c.company}
                    </a>
                  ) : (
                    c.company
                  )}
                </h2>
                {c.dates && <span className="shrink-0 text-sm tabular-nums text-subtle">{c.dates}</span>}
              </div>
              <div className="mt-3 space-y-2">
                {c.roles.map((r) => {
                  const id = roleId(c.company, r.title);
                  return (
                    <RoleBlock
                      key={id}
                      id={id}
                      role={r}
                      query={query}
                      open={!closed.has(id)}
                      active={active === id}
                      onToggle={() => toggle(id)}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {resume.education?.entries.length ? (
        <section className="mt-12">
          <h2 className="border-b border-border pb-2 text-xl font-semibold tracking-tight">
            {resume.education.heading ?? 'Education'}
          </h2>
          <div className="mt-3 space-y-3">
            {resume.education.entries.map((e) => (
              <div key={e.title}>
                <p>
                  <Rich source={e.title} />
                </p>
                {e.highlights?.map((h) => (
                  <p key={h} className="mt-1 text-[15px] leading-relaxed text-muted">
                    <Rich source={h} />
                  </p>
                ))}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {resume.contact?.length ? (
        <footer className="mt-12 flex flex-wrap gap-x-4 gap-y-1 border-t border-border pt-6 text-sm text-muted">
          {resume.contact.map((c) => (
            <span key={c}>
              <Rich source={c} />
            </span>
          ))}
        </footer>
      ) : null}
    </article>
  );
}
