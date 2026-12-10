'use client';

import { useCallback, useEffect, useState } from 'react';
import { Feedback, Vote, applyVote, readFeedback } from '@/lib/feed/feedback';

const STORAGE_KEY = 'feed-feedback';

// Votes live in this browser only; the server renders without them and the
// feed re-ranks once they're read
export const useFeedback = () => {
  const [feedback, setFeedback] = useState<Feedback>({});

  useEffect(() => {
    setFeedback(readFeedback(localStorage.getItem(STORAGE_KEY)));
  }, []);

  const vote = useCallback((source: string, kind: Vote) => {
    setFeedback((current) => {
      const next = applyVote(current, source, kind);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  return { feedback, vote };
};
