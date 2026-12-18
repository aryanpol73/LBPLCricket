import { useEffect, useRef } from "react";
import { supabase } from "@/season4/data/client";

/**
 * Calls `onChange` whenever a Season 4 match changes. Live scoring updates the match row on
 * every ball (and the player figures with it), so this keeps stats in step with the score.
 * Calls are grouped: a burst of balls reloads once, `delayMs` after the last one.
 */
export const useScoreUpdates = (onChange: () => void, delayMs = 2000) => {
  const latest = useRef(onChange);
  latest.current = onChange;

  useEffect(() => {
    let timer: number | undefined;
    const channel = supabase
      .channel(`s4-score-updates-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "s4_matches" }, () => {
        window.clearTimeout(timer);
        timer = window.setTimeout(() => latest.current(), delayMs);
      })
      .subscribe();
    return () => {
      window.clearTimeout(timer);
      supabase.removeChannel(channel);
    };
  }, [delayMs]);
};
