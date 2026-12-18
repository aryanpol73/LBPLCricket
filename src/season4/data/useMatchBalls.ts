import { useEffect, useState } from "react";
import { supabase as database } from "@/integrations/supabase/client";
import { loadBalls } from "@/season4/data/liveScoringDb";
import type { Ball } from "@/season4/lib/liveScoring";

/**
 * Every ball of a Season 4 match, kept up to date while it is being scored
 * (the scorer's taps arrive through realtime on s4_balls). Read only.
 */
export const useMatchBalls = (matchId: string | null | undefined, enabled = true) => {
  const [balls, setBalls] = useState<Ball[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setBalls([]);
    setLoaded(false);
    if (!matchId || !enabled) return;
    let alive = true;
    let timer: number | undefined;
    const load = () =>
      loadBalls(matchId)
        .then((b) => {
          if (alive) setBalls(b);
        })
        .catch(() => undefined)
        .finally(() => alive && setLoaded(true));
    load();
    const channel = database
      .channel(`s4-balls-${matchId}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "s4_balls", filter: `match_id=eq.${matchId}` }, () => {
        window.clearTimeout(timer);
        timer = window.setTimeout(load, 400);
      })
      .subscribe();
    return () => {
      alive = false;
      window.clearTimeout(timer);
      database.removeChannel(channel);
    };
  }, [matchId, enabled]);

  return { balls, loaded };
};
