import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/season4/components/ui/card";
import { Button } from "@/season4/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ballsToOvers, oversToBalls } from "@/season4/lib/overs";
import { STAT_ROW_KEY, buildStatRow, emptyStatForm, statRowToForm, type StatForm } from "@/season4/lib/statRow";
import { cn } from "@/lib/utils";
import { Field, fieldClass, errorText, wholeNumber, choiceClass, dialogClass, groupClass, panelClass, rowButtonClass, rowClass, rowStyle, type S4Team } from "./adminUi";
import { OwnerName } from "@/season4/components/s4/OwnerBadge";

type Innings = { runs: string; wickets: string; overs: string; extras: string };
type ResultForm = { status: string; toss_text: string; result_text: string; winner_id: string; player_of_match_id: string; a: Innings; b: Innings };
type Player = { person_id: string; name: string };

const inningsFrom = (runs: number | null, wickets: number | null, balls: number | null, extras: number | null): Innings => ({
  runs: runs === null ? "" : String(runs), wickets: wickets === null ? "" : String(wickets), overs: balls === null ? "" : ballsToOvers(balls), extras: extras === null ? "" : String(extras),
});

/** Empty boxes mean "innings not played yet" and are saved as empty, not as 0. */
const inningsToColumns = (side: "a" | "b", i: Innings, label: string) => {
  const blank = (t: string) => t.trim() === "";
  const runs = blank(i.runs) ? null : wholeNumber(i.runs);
  const wickets = blank(i.wickets) ? null : wholeNumber(i.wickets);
  const extras = blank(i.extras) ? null : wholeNumber(i.extras);
  const balls = blank(i.overs) ? null : oversToBalls(i.overs);
  if ((!blank(i.runs) && runs === null) || (!blank(i.wickets) && wickets === null) || (!blank(i.extras) && extras === null)) throw new Error(`${label}: runs, wickets and extras must be whole numbers`);
  if (!blank(i.overs) && balls === null) throw new Error(`${label}: overs must look like 10 or 9.4`);
  if (wickets !== null && wickets > 10) throw new Error(`${label}: wickets can't be more than 10`);
  if (runs === null && (wickets !== null || balls !== null || extras !== null)) throw new Error(`${label}: enter the runs too`);
  return { [`team_${side}_runs`]: runs, [`team_${side}_wickets`]: wickets, [`team_${side}_balls`]: balls, [`team_${side}_extras`]: extras };
};

export const ScorecardsAdmin = ({ teams }: { teams: S4Team[] }) => {
  const qc = useQueryClient();
  const [matchId, setMatchId] = useState("");
  const [side, setSide] = useState<"a" | "b">("a");
  const [result, setResult] = useState<ResultForm | null>(null);
  const [editing, setEditing] = useState<{ player: Player; teamId: string; form: StatForm; saved: boolean } | null>(null);

  const teamName = (id: string | null) => (id ? teams.find((t) => t.id === id)?.name ?? "Team" : "TBD");

  const matches = useQuery({
    queryKey: ["s4-admin", "matches"],
    queryFn: async () => {
      const { data, error } = await supabase.from("s4_matches").select("*").order("match_no");
      if (error) throw error;
      return data;
    },
  });
  const match = matches.data?.find((m) => m.id === matchId);

  const squads = useQuery({
    queryKey: ["s4-admin", "squads"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("s4_squad_members")
        .select("id, team_id, role, is_key_player, person:s4_people!inner(id, full_name, s3_player_id)")
        .order("created_at")
        .order("id");
      if (error) throw error;
      return data as unknown as { team_id: string; person: { id: string; full_name: string } }[];
    },
  });

  const stats = useQuery({
    queryKey: ["s4-admin", "stats", matchId],
    enabled: !!matchId,
    queryFn: async () => {
      const { data, error } = await supabase.from("s4_player_match_stats").select("*, person:s4_people!inner(id, full_name)").eq("match_id", matchId);
      if (error) throw error;
      return data as unknown as (Parameters<typeof statRowToForm>[0] & { id: string; person_id: string; team_id: string; person: { id: string; full_name: string } })[];
    },
  });

  // Fill the result form whenever another match is opened or its saved values change
  useEffect(() => {
    if (!match) return setResult(null);
    setResult({
      status: match.status, toss_text: match.toss_text ?? "", result_text: match.result_text ?? "", winner_id: match.winner_id ?? "", player_of_match_id: match.player_of_match_id ?? "",
      a: inningsFrom(match.team_a_runs, match.team_a_wickets, match.team_a_balls, match.team_a_extras),
      b: inningsFrom(match.team_b_runs, match.team_b_wickets, match.team_b_balls, match.team_b_extras),
    });
  }, [match]);

  const teamIdOf = (s: "a" | "b") => (s === "a" ? match?.team_a_id : match?.team_b_id) ?? "";
  /** The team's current squad, plus anyone who already has a row for this team in this match. */
  const playersOf = (teamId: string): Player[] => {
    const list = new Map<string, Player>();
    for (const m of squads.data ?? []) if (m.team_id === teamId) list.set(m.person.id, { person_id: m.person.id, name: m.person.full_name });
    for (const s of stats.data ?? []) if (s.team_id === teamId) list.set(s.person_id, { person_id: s.person_id, name: s.person.full_name });
    return [...list.values()].sort((x, y) => x.name.localeCompare(y.name));
  };
  const rowOf = (personId: string) => stats.data?.find((s) => s.person_id === personId);

  const saveResult = useMutation({
    mutationFn: async (f: ResultForm) => {
      if (!match) return;
      const { error } = await supabase
        .from("s4_matches")
        .update({
          status: f.status, toss_text: f.toss_text.trim() || null, result_text: f.result_text.trim() || null,
          winner_id: f.winner_id || null, player_of_match_id: f.player_of_match_id || null,
          ...inningsToColumns("a", f.a, teamName(match.team_a_id)),
          ...inningsToColumns("b", f.b, teamName(match.team_b_id)),
        })
        .eq("id", match.id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Match result saved"); qc.invalidateQueries({ queryKey: ["s4-admin", "matches"] }); },
    onError: (e: any) => toast.error(errorText(e)),
  });

  const savePlayer = useMutation({
    mutationFn: async (e: NonNullable<typeof editing>) => {
      const row = buildStatRow(e.form, { match_id: matchId, person_id: e.player.person_id, team_id: e.teamId });
      // One row per player per match: saving again overwrites the old figures instead of adding to them.
      const { error } = await supabase.from("s4_player_match_stats").upsert(row, { onConflict: STAT_ROW_KEY });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Player figures saved"); setEditing(null); qc.invalidateQueries({ queryKey: ["s4-admin", "stats", matchId] }); },
    onError: (e: any) => toast.error(errorText(e)),
  });

  const removePlayer = useMutation({
    mutationFn: async (personId: string) => {
      const { error } = await supabase.from("s4_player_match_stats").delete().eq("match_id", matchId).eq("person_id", personId);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Removed from this match"); setEditing(null); qc.invalidateQueries({ queryKey: ["s4-admin", "stats", matchId] }); },
    onError: (e: any) => toast.error(errorText(e)),
  });

  const setInnings = (s: "a" | "b", k: keyof Innings) => (e: React.ChangeEvent<HTMLInputElement>) => setResult((r) => (r ? { ...r, [s]: { ...r[s], [k]: e.target.value } } : r));
  const setF = (k: keyof StatForm) => (e: React.ChangeEvent<HTMLInputElement>) => setEditing((ed) => (ed ? { ...ed, form: { ...ed.form, [k]: e.target.value } } : ed));
  const ready = !!match?.team_a_id && !!match?.team_b_id;
  const battersTotal = (teamId: string) => (stats.data ?? []).filter((s) => s.team_id === teamId).reduce((n, s) => n + s.bat_runs, 0);

  const inningsBoxes = (s: "a" | "b") => {
    if (!match || !result) return null;
    const i = result[s];
    const teamId = teamIdOf(s);
    // The typed totals are checked against the player rows, so a later correction can't go unnoticed
    const own = (stats.data ?? []).filter((x) => x.team_id === teamId);
    const other = (stats.data ?? []).filter((x) => x.team_id !== teamId);
    const typed = (t: string) => (t.trim() === "" ? null : wholeNumber(t));
    const warnings: string[] = [];
    if (own.some((x) => x.batted)) {
      const runs = battersTotal(teamId) + (wholeNumber(i.extras) ?? 0);
      const outs = own.filter((x) => x.is_out).length;
      if (typed(i.runs) !== null && typed(i.runs) !== runs) warnings.push(`Batters' runs + extras come to ${runs}, but the total says ${typed(i.runs)}.`);
      if (typed(i.wickets) !== null && typed(i.wickets) !== outs) warnings.push(`${outs} batters are marked out, but wickets says ${typed(i.wickets)}.`);
    }
    const bowled = other.reduce((n, x) => n + x.bowl_balls, 0);
    const typedBalls = i.overs.trim() === "" ? null : oversToBalls(i.overs);
    if (bowled > 0 && typedBalls !== null && typedBalls !== bowled) warnings.push(`The bowlers' overs come to ${ballsToOvers(bowled)}, but overs says ${i.overs.trim()}.`);
    return (
      <fieldset className={groupClass}>
        <legend className="px-1 text-base font-bold text-white">{teamName(teamId)} innings</legend>
        <div className="grid grid-cols-4 gap-2">
          <Field label="Runs" htmlFor={`sc-${s}-runs`}><input id={`sc-${s}-runs`} inputMode="numeric" className={fieldClass} value={i.runs} onChange={setInnings(s, "runs")} /></Field>
          <Field label="Wkts" htmlFor={`sc-${s}-wk`}><input id={`sc-${s}-wk`} inputMode="numeric" className={fieldClass} value={i.wickets} onChange={setInnings(s, "wickets")} /></Field>
          <Field label="Overs" htmlFor={`sc-${s}-ov`}><input id={`sc-${s}-ov`} inputMode="decimal" className={fieldClass} value={i.overs} onChange={setInnings(s, "overs")} placeholder="9.4" /></Field>
          <Field label="Extras" htmlFor={`sc-${s}-ex`}><input id={`sc-${s}-ex`} inputMode="numeric" className={fieldClass} value={i.extras} onChange={setInnings(s, "extras")} /></Field>
        </div>
        {warnings.map((w) => <p key={w} className="mt-2 text-sm text-s4-blush">{w}</p>)}
      </fieldset>
    );
  };

  return (
    <Card className={panelClass}>
      <h2 className="s4-heading mb-4 text-2xl font-bold">Scorecards</h2>
      <Field label="Match" htmlFor="sc-match">
        <select id="sc-match" className={fieldClass} value={matchId} onChange={(e) => { setMatchId(e.target.value); setSide("a"); }}>
          <option value="">Choose a match</option>
          {matches.data?.map((m) => (
            <option key={m.id} value={m.id}>Match {m.match_no}: {teamName(m.team_a_id)} vs {teamName(m.team_b_id)}</option>
          ))}
        </select>
      </Field>

      {match && !ready ? <p className="mt-4 text-sm text-muted-foreground">Set both teams for this match in Fixtures first.</p> : null}

      {match && ready && result ? (
        <>
          <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); saveResult.mutate(result); }}>
            {inningsBoxes("a")}
            {inningsBoxes("b")}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Status" htmlFor="sc-status">
                <select id="sc-status" className={fieldClass} value={result.status} onChange={(e) => setResult({ ...result, status: e.target.value })}>
                  <option value="upcoming">Upcoming</option>
                  <option value="live">Live</option>
                  <option value="completed">Completed</option>
                </select>
              </Field>
              <Field label="Winner" htmlFor="sc-winner">
                <select id="sc-winner" className={fieldClass} value={result.winner_id} onChange={(e) => setResult({ ...result, winner_id: e.target.value })}>
                  <option value="">No winner yet / tie</option>
                  <option value={match.team_a_id!}>{teamName(match.team_a_id)}</option>
                  <option value={match.team_b_id!}>{teamName(match.team_b_id)}</option>
                </select>
              </Field>
            </div>
            <Field label="Toss" htmlFor="sc-toss"><input id="sc-toss" className={fieldClass} value={result.toss_text} onChange={(e) => setResult({ ...result, toss_text: e.target.value })} /></Field>
            <Field label="Result" htmlFor="sc-result"><input id="sc-result" className={fieldClass} value={result.result_text} onChange={(e) => setResult({ ...result, result_text: e.target.value })} /></Field>
            <Field label="Player of the match" htmlFor="sc-potm">
              <select id="sc-potm" className={fieldClass} value={result.player_of_match_id} onChange={(e) => setResult({ ...result, player_of_match_id: e.target.value })}>
                <option value="">Not chosen</option>
                {[...playersOf(match.team_a_id!), ...playersOf(match.team_b_id!)].map((p) => <option key={p.person_id} value={p.person_id}>{p.name}</option>)}
              </select>
            </Field>
            <Button type="submit" className="h-11 w-full" disabled={saveResult.isPending}>{saveResult.isPending ? "Saving…" : "Save match result"}</Button>
          </form>

          <h3 className="mb-2 mt-6 text-lg font-semibold">Player figures</h3>
          <div className="grid grid-cols-2 gap-2">
            {(["a", "b"] as const).map((s) => (
              <Button key={s} type="button" variant="outline" className={cn("h-11 truncate", choiceClass(side === s))} aria-pressed={side === s} onClick={() => setSide(s)}>
                <span className="truncate">{teamName(teamIdOf(s))}</span>
              </Button>
            ))}
          </div>
          {stats.isError ? <p className="mt-3 text-sm text-destructive">Couldn't load the saved figures.</p> : null}
          {playersOf(teamIdOf(side)).length === 0 ? <p className="mt-3 text-sm text-muted-foreground">This team has no squad yet. Add players in Squads first.</p> : null}
          <ul className="mt-3 space-y-2">
            {playersOf(teamIdOf(side)).map((p, i, all) => {
              const r = rowOf(p.person_id);
              return (
                <li key={p.person_id} style={rowStyle(i, all.length)} className={cn(rowClass, "flex items-center gap-3")}>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium"><OwnerName name={p.name} /></p>
                    <p className="text-sm text-s4-lilac">
                      {r
                        ? [r.batted ? `${r.bat_runs}${r.is_out ? "" : "*"} (${r.bat_balls})` : "did not bat", r.bowl_balls > 0 ? `${r.bowl_wickets}/${r.bowl_runs} (${ballsToOvers(r.bowl_balls)})` : null, r.catches + r.stumpings + r.run_outs > 0 ? `C ${r.catches} · St ${r.stumpings} · RO ${r.run_outs}` : null].filter(Boolean).join(" · ")
                        : "Not entered for this match"}
                    </p>
                  </div>
                  <Button size="icon" variant="outline" className={rowButtonClass} aria-label={`Enter figures for ${p.name}`}
                    onClick={() => setEditing({ player: p, teamId: teamIdOf(side), form: r ? statRowToForm(r) : emptyStatForm(), saved: !!r })}>
                    <Edit />
                  </Button>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className={cn(dialogClass, "max-h-[90dvh] overflow-y-auto")}>
          <DialogHeader><DialogTitle>{editing?.player.name}</DialogTitle></DialogHeader>
          {editing ? (
            <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); savePlayer.mutate(editing); }}>
              {editing.saved ? <p className="text-sm text-s4-lilac">Saving replaces this player's earlier figures for this match.</p> : null}
              <fieldset className={cn(groupClass, "space-y-3")}>
                <legend className="px-1 text-base font-bold text-white">Batting</legend>
                <label className="flex min-h-11 items-center gap-3 text-sm">
                  <input type="checkbox" className="size-5" checked={editing.form.batted} onChange={(e) => setEditing({ ...editing, form: { ...editing.form, batted: e.target.checked } })} /> Batted
                </label>
                {editing.form.batted ? (
                  <>
                    <div className="grid grid-cols-3 gap-2">
                      <Field label="Runs" htmlFor="st-runs"><input id="st-runs" inputMode="numeric" className={fieldClass} value={editing.form.bat_runs} onChange={setF("bat_runs")} /></Field>
                      <Field label="Balls" htmlFor="st-balls"><input id="st-balls" inputMode="numeric" className={fieldClass} value={editing.form.bat_balls} onChange={setF("bat_balls")} /></Field>
                      <Field label="Position" htmlFor="st-pos"><input id="st-pos" inputMode="numeric" className={fieldClass} value={editing.form.batting_position} onChange={setF("batting_position")} /></Field>
                      <Field label="Fours" htmlFor="st-4"><input id="st-4" inputMode="numeric" className={fieldClass} value={editing.form.bat_fours} onChange={setF("bat_fours")} /></Field>
                      <Field label="Sixes" htmlFor="st-6"><input id="st-6" inputMode="numeric" className={fieldClass} value={editing.form.bat_sixes} onChange={setF("bat_sixes")} /></Field>
                    </div>
                    <label className="flex min-h-11 items-center gap-3 text-sm">
                      <input type="checkbox" className="size-5" checked={editing.form.is_out} onChange={(e) => setEditing({ ...editing, form: { ...editing.form, is_out: e.target.checked } })} /> Out
                    </label>
                    <Field label="How out" htmlFor="st-how" hint="e.g. c Fielder b Bowler, or not out"><input id="st-how" className={fieldClass} value={editing.form.how_out} onChange={setF("how_out")} /></Field>
                  </>
                ) : null}
              </fieldset>
              <fieldset className={groupClass}>
                <legend className="px-1 text-base font-bold text-white">Bowling</legend>
                <div className="grid grid-cols-3 gap-2">
                  <Field label="Overs" htmlFor="st-ov"><input id="st-ov" inputMode="decimal" className={fieldClass} value={editing.form.bowl_overs} onChange={setF("bowl_overs")} placeholder="1.3" /></Field>
                  <Field label="Runs" htmlFor="st-br"><input id="st-br" inputMode="numeric" className={fieldClass} value={editing.form.bowl_runs} onChange={setF("bowl_runs")} /></Field>
                  <Field label="Wickets" htmlFor="st-bw"><input id="st-bw" inputMode="numeric" className={fieldClass} value={editing.form.bowl_wickets} onChange={setF("bowl_wickets")} /></Field>
                  <Field label="Maidens" htmlFor="st-bm"><input id="st-bm" inputMode="numeric" className={fieldClass} value={editing.form.bowl_maidens} onChange={setF("bowl_maidens")} /></Field>
                  <Field label="Order" htmlFor="st-bo"><input id="st-bo" inputMode="numeric" className={fieldClass} value={editing.form.bowling_position} onChange={setF("bowling_position")} /></Field>
                </div>
                <p className="mt-2 text-sm text-s4-lilac">Overs: the part after the dot is balls, so 1.3 is 1 over and 3 balls.</p>
              </fieldset>
              <fieldset className={groupClass}>
                <legend className="px-1 text-base font-bold text-white">Fielding</legend>
                <div className="grid grid-cols-3 gap-2">
                  <Field label="Catches" htmlFor="st-c"><input id="st-c" inputMode="numeric" className={fieldClass} value={editing.form.catches} onChange={setF("catches")} /></Field>
                  <Field label="Stumpings" htmlFor="st-s"><input id="st-s" inputMode="numeric" className={fieldClass} value={editing.form.stumpings} onChange={setF("stumpings")} /></Field>
                  <Field label="Run-outs" htmlFor="st-ro"><input id="st-ro" inputMode="numeric" className={fieldClass} value={editing.form.run_outs} onChange={setF("run_outs")} /></Field>
                </div>
              </fieldset>
              <Button type="submit" className="h-11 w-full" disabled={savePlayer.isPending}>{savePlayer.isPending ? "Saving…" : "Save figures"}</Button>
              {editing.saved ? (
                <Button type="button" variant="destructive" className="h-11 w-full" disabled={removePlayer.isPending}
                  onClick={() => confirm(`Remove ${editing.player.name}'s figures for this match?`) && removePlayer.mutate(editing.player.person_id)}>
                  <Trash2 /> Remove from this match
                </Button>
              ) : null}
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </Card>
  );
};
