import { useEffect, useState } from "react";
import { loadBalls } from "@/season4/data/liveScoringDb";
import { useScoreUpdates } from "@/season4/data/useScoreUpdates";
import type { Ball } from "@/season4/lib/liveScoring";

/**
 * Every ball of a Season 4 match, kept up to date while it is being scored. Each tap (and each Undo)
 * also updates the match row, so the app's shared feed tells us when to reload; no extra subscription.
 */
export const useMatchBalls = (matchId: string | null | undefined, enabled = true) => {
  const [balls, setBalls] = useState<Ball[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [reload, setReload] = useState(0);

  useScoreUpdates(() => setReload((n) => n + 1), { matchId, enabled: enabled && !!matchId });

  useEffect(() => {
    if (!matchId || !enabled) {
      setBalls([]);
      setLoaded(false);
      return;
    }
    let alive = true;
    loadBalls(matchId)
      .then((b) => {
        if (alive) setBalls(b);
      })
      .catch(() => undefined)
      .finally(() => alive && setLoaded(true));
    return () => {
      alive = false;
    };
  }, [matchId, enabled, reload]);

  // A different match: start empty rather than show the last match's balls
  useEffect(() => {
    setBalls([]);
    setLoaded(false);
  }, [matchId]);

  return { balls, loaded };
};
