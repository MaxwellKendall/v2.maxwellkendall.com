'use client';

import { useActionState } from 'react';
import { feedbackFor } from '@/lib/feed/feedback';
import type { FeedSource } from '@/lib/feed/sources';
import { useFeedback } from '../useFeedback';
import { EditResult, addSource, removeSource } from './actions';

const Result = ({ result }: { result: EditResult }) =>
  result && (
    <p role="status" className={`mt-3 text-sm ${result.ok ? 'text-accent' : 'text-red-600'}`}>
      {result.message}
    </p>
  );

export default function SourcesEditor({ sources }: { sources: FeedSource[] }) {
  const [added, add, adding] = useActionState(addSource, null);
  const [removed, remove, removing] = useActionState(removeSource, null);
  const { feedback } = useFeedback();

  return (
    <>
      <form action={add} className="flex gap-2">
        <input
          name="link"
          type="url"
          required
          placeholder="Paste a YouTube channel, blog or feed link"
          className="min-w-0 flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={adding}
          className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-background disabled:opacity-50"
        >
          {adding ? 'Adding…' : 'Add'}
        </button>
      </form>
      <Result result={added} />

      <ul className="mt-8 divide-y divide-border">
        {sources.map((source) => {
          const { up, down } = feedbackFor(feedback, source.name);
          return (
            <li key={source.url} className="flex items-center justify-between gap-4 py-3">
              <div className="min-w-0">
                <p className="font-medium">{source.name}</p>
                <p className="truncate text-xs text-subtle">{source.url}</p>
              </div>
              <div className="flex shrink-0 items-center gap-4 text-sm text-muted">
                <span>👍 {up} · 👎 {down}</span>
                <form action={remove}>
                  <input type="hidden" name="url" value={source.url} />
                  <button type="submit" disabled={removing} className="hover:text-foreground disabled:opacity-50">
                    Remove
                  </button>
                </form>
              </div>
            </li>
          );
        })}
      </ul>
      <Result result={removed} />
    </>
  );
}
