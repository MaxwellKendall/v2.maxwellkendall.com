'use client';

import { Vote, feedbackFor, isHidden } from '@/lib/feed/feedback';
import type { Feedback } from '@/lib/feed/feedback';

// Each source's thumbs in this browser, with a way back for hidden ones
export default function SourceScores({
  sources,
  feedback,
  vote,
}: {
  sources: string[];
  feedback: Feedback;
  vote: (source: string, kind: Vote) => void;
}) {
  return (
    <ul className="divide-y divide-border text-sm">
      {sources.map((source) => {
        const entry = feedbackFor(feedback, source);
        return (
          <li key={source} className="flex items-center justify-between gap-4 py-2">
            <span className={isHidden(entry) ? 'text-subtle line-through' : ''}>{source}</span>
            <span className="flex items-center gap-3 text-muted">
              👍 {entry.up} · 👎 {entry.down}
              {isHidden(entry) && (
                <button
                  type="button"
                  onClick={() => vote(source, 'unmute')}
                  className="text-accent hover:underline"
                >
                  Show again
                </button>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
