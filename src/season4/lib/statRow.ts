import { ballsToOvers, oversToBalls } from "./overs";

/**
 * One player's figures for one match, as typed in the scorecard admin screen.
 * The database keeps exactly one row per match + player (STAT_ROW_KEY), and the screen saves
 * with "insert or overwrite that row", so a correction replaces the old entry.
 */
export const STAT_ROW_KEY = "match_id,person_id";

export interface StatForm {
  batted: boolean;
  batting_position: string;
  bat_runs: string;
  bat_balls: string;
  bat_fours: string;
  bat_sixes: string;
  is_out: boolean;
  how_out: string;
  bowl_overs: string;
  bowl_maidens: string;
  bowl_runs: string;
  bowl_wickets: string;
  bowling_position: string;
  catches: string;
  stumpings: string;
  run_outs: string;
}

export const emptyStatForm = (): StatForm => ({
  batted: false, batting_position: "", bat_runs: "", bat_balls: "", bat_fours: "", bat_sixes: "", is_out: false, how_out: "",
  bowl_overs: "", bowl_maidens: "", bowl_runs: "", bowl_wickets: "", bowling_position: "",
  catches: "", stumpings: "", run_outs: "",
});

export interface StatRow {
  match_id: string;
  person_id: string;
  team_id: string;
  batted: boolean;
  batting_position: number | null;
  bat_runs: number;
  bat_balls: number;
  bat_fours: number;
  bat_sixes: number;
  is_out: boolean;
  how_out: string | null;
  bowling_position: number | null;
  bowl_balls: number;
  bowl_maidens: number;
  bowl_runs: number;
  bowl_wickets: number;
  catches: number;
  stumpings: number;
  run_outs: number;
}

const show = (n: number | null | undefined) => (n ? String(n) : "");

export const statRowToForm = (r: Omit<StatRow, "match_id" | "person_id" | "team_id">): StatForm => ({
  batted: r.batted, batting_position: show(r.batting_position), bat_runs: r.batted ? String(r.bat_runs) : "", bat_balls: r.batted ? String(r.bat_balls) : "",
  bat_fours: show(r.bat_fours), bat_sixes: show(r.bat_sixes), is_out: r.is_out, how_out: r.how_out ?? "",
  bowl_overs: r.bowl_balls > 0 ? ballsToOvers(r.bowl_balls) : "", bowl_maidens: show(r.bowl_maidens), bowl_runs: r.bowl_balls > 0 ? String(r.bowl_runs) : "",
  bowl_wickets: r.bowl_balls > 0 ? String(r.bowl_wickets) : "", bowling_position: show(r.bowling_position),
  catches: show(r.catches), stumpings: show(r.stumpings), run_outs: show(r.run_outs),
});

const whole = (text: string, label: string): number => {
  const t = text.trim();
  if (t === "") return 0;
  if (!/^\d+$/.test(t)) throw new Error(`${label} must be a whole number`);
  return Number(t);
};

/** Turns the typed figures into the row to save. Throws an Error with a plain message when they don't add up. */
export const buildStatRow = (form: StatForm, key: { match_id: string; person_id: string; team_id: string }): StatRow => {
  const bowl_balls = oversToBalls(form.bowl_overs);
  if (bowl_balls === null) throw new Error("Overs must look like 2 or 1.3 (the part after the dot is balls, 0 to 5)");

  const row: StatRow = {
    ...key,
    batted: form.batted,
    batting_position: form.batted ? whole(form.batting_position, "Batting position") || null : null,
    bat_runs: form.batted ? whole(form.bat_runs, "Runs") : 0,
    bat_balls: form.batted ? whole(form.bat_balls, "Balls faced") : 0,
    bat_fours: form.batted ? whole(form.bat_fours, "Fours") : 0,
    bat_sixes: form.batted ? whole(form.bat_sixes, "Sixes") : 0,
    is_out: form.batted && form.is_out,
    how_out: form.batted ? form.how_out.trim() || null : null,
    bowling_position: bowl_balls > 0 ? whole(form.bowling_position, "Bowling order") || null : null,
    bowl_balls,
    bowl_maidens: whole(form.bowl_maidens, "Maidens"),
    bowl_runs: whole(form.bowl_runs, "Runs conceded"),
    bowl_wickets: whole(form.bowl_wickets, "Wickets"),
    catches: whole(form.catches, "Catches"),
    stumpings: whole(form.stumpings, "Stumpings"),
    run_outs: whole(form.run_outs, "Run-outs"),
  };

  if (row.batting_position !== null && row.batting_position > 11) throw new Error("Batting position must be 1 to 11");
  if (row.bat_fours * 4 + row.bat_sixes * 6 > row.bat_runs) throw new Error("Fours and sixes add up to more than the runs");
  if (row.bowl_balls === 0 && (row.bowl_runs > 0 || row.bowl_wickets > 0 || row.bowl_maidens > 0)) throw new Error("Enter the overs bowled, or clear the bowling figures");
  if (row.bowl_maidens * 6 > row.bowl_balls) throw new Error("Maidens can't be more than the overs bowled");
  if (row.bowl_wickets > 10) throw new Error("Wickets can't be more than 10");
  return row;
};
