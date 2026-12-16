import { supabase } from "@/integrations/supabase/client";

export interface Season4Fielding {
  name: string;
  catches: number;
  stumpings: number;
  runOuts: number;
  total: number;
}

/** Fielding leaderboard from the totals the database works out from each player's match rows. */
export const loadSeason4Fielding = async (): Promise<Season4Fielding[]> => {
  const { data } = await supabase
    .from("s4_players")
    .select("name, catches, stumpings, run_outs")
    .or("catches.gt.0,stumpings.gt.0,run_outs.gt.0");
  return (data ?? [])
    .map((p) => {
      const catches = p.catches ?? 0;
      const stumpings = p.stumpings ?? 0;
      const runOuts = p.run_outs ?? 0;
      return { name: p.name ?? "", catches, stumpings, runOuts, total: catches + stumpings + runOuts };
    })
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
};
