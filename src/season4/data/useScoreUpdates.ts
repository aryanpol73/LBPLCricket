import { useEffect, useRef } from "react";
import { scoreFeed } from "@/season4/data/scoreFeedInstance";

/**
 * Calls `onChange` when a Season 4 match changes (live scoring updates the match on every ball).
 * Uses the app's one shared feed, which spreads reloads out and pauses in the background
 * (see scoreFeed.ts). Pass matchId to hear only about that match.
 */
export const useScoreUpdates = (onChange: () => void, opts: { matchId?: string | null; enabled?: boolean } = {}) => {
  const latest = useRef(onChange);
  latest.current = onChange;
  const { matchId, enabled = true } = opts;

  useEffect(() => {
    if (!enabled) return;
    return scoreFeed.subscribe((changed) => {
      if (matchId && changed !== "all" && !changed.has(matchId)) return;
      latest.current();
    });
  }, [matchId, enabled]);
};
