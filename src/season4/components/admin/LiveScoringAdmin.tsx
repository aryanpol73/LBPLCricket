import { useEffect, useMemo, useState } from "react";
import { alertsForBall, resultAlert, startAlert } from "@/season4/lib/alerts";
import { sendAlert } from "@/season4/data/push";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeftRight, CircleDot, RotateCcw, Undo2, UserMinus, Zap } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/season4/components/ui/card";
import { Button } from "@/season4/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  LBPL_RULES, NEEDS_FIELDER, WICKET_LABEL, allowedWickets, ballLabel, bowlerBalls, bowlerBlocked, creaseAfter, inningsState,
  isSuperOver, matchState, maxWickets, onlyPlaying, tookPart, withPlaying,
  type Ball, type Crease, type ExtraType, type MatchRules, type WicketType,
} from "@/season4/lib/liveScoring";
import { ballsToOvers } from "@/season4/lib/overs";
import {
  battingTeamFor, clearMatch, deleteBall, finishMatch, insertBall, loadBalls, loadPlayingLists, loadScoring, savePlaying, saveScoring, startScoring, sync,
  type Scoring,
} from "@/season4/data/liveScoringDb";
import { Field, choiceClass, dialogClass, fieldClass, errorText, groupClass, panelClass, type S4Team } from "./adminUi";
import { FULL_SIDE, PlayingElevenPicker } from "./PlayingElevenPicker";
import { OwnerBadge, OwnerName } from "@/season4/components/s4/OwnerBadge";
import { isOwner } from "@/season4/lib/owner";

type Member = { team_id: string; role: string | null; person: { id: string; full_name: string } };

/** Big tap target used for every scoring button (audience 30–65: large, plain words). */
const pad = "flex min-h-16 items-center justify-center rounded-xl text-2xl font-bold transition active:scale-95 disabled:opacity-40";

type Pending =
  | { kind: "wide" }
  | { kind: "noball" }
  | { kind: "bye" }
  | { kind: "legbye" }
  | { kind: "wicket" }
  | { kind: "retire" }
  | { kind: "penalty" };

/** sub = caught by a substitute: someone outside the Playing 11, so no player gets the catch or the match. */
type WicketForm = { type: WicketType | null; outId: string | null; fielderId: string | null; sub: boolean; runs: number; extra: ExtraType | null };
const NO_WICKET: WicketForm = { type: null, outId: null, fielderId: null, sub: false, runs: 0, extra: null };

/** Ticks made before "Start scoring", kept on this phone so opening Squads or another app doesn't lose them. */
type PlayingDraft = { matchId: string; playing: Record<string, string[]> };
const DRAFT_KEY = "s4_playing_draft";
const readDraft = (): PlayingDraft => {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "") as PlayingDraft;
    if (d?.matchId && d.playing) return d;
  } catch { /* nothing saved */ }
  return { matchId: "", playing: {} };
};

export const LiveScoringAdmin = ({ teams }: { teams: S4Team[] }) => {
  const qc = useQueryClient();
  const [matchId, setMatchId] = useState(() => localStorage.getItem("s4_live_match") ?? "");
  const [pending, setPending] = useState<Pending | null>(null);
  const [wicket, setWicket] = useState<WicketForm>(NO_WICKET);
  const [draft, setDraft] = useState<PlayingDraft>(readDraft);
  const [confirmShort, setConfirmShort] = useState(false);
  const [setup, setSetup] = useState({ tossWinner: "", choseTo: "bat" as "bat" | "bowl", overs: 10, maxOvers: "2", minBowlers: "6", lbw: false });
  const [openerStep, setOpenerStep] = useState<string | null>(null);
  const [resultText, setResultText] = useState("");

  useEffect(() => { localStorage.setItem("s4_live_match", matchId); }, [matchId]);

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
      return data as unknown as Member[];
    },
  });

  const scoringQ = useQuery({ queryKey: ["s4-live", "scoring", matchId], enabled: !!matchId, queryFn: () => loadScoring(matchId) });
  const ballsQ = useQuery({ queryKey: ["s4-live", "balls", matchId], enabled: !!matchId, queryFn: () => loadBalls(matchId) });
  const scoring = scoringQ.data ?? null;
  const balls = useMemo(() => ballsQ.data ?? [], [ballsQ.data]);

  const nameMap = useMemo(() => new Map((squads.data ?? []).map((m) => [m.person.id, m.person.full_name])), [squads.data]);
  const name = (id: string | null) => (id ? nameMap.get(id) ?? "Player" : "—");
  const short = (id: string | null) => name(id).split(" ").slice(0, 2).join(" ");

  const otherTeam = (t: string | null) => (match && t ? (t === match.team_a_id ? match.team_b_id : match.team_a_id) : null);
  const batting = scoring?.batting_first_team_id && match ? battingTeamFor(scoring.current_innings, scoring.batting_first_team_id, otherTeam(scoring.batting_first_team_id)!) : null;
  const bowling = otherTeam(batting);
  const squadOf = (teamId: string | null) => (squads.data ?? []).filter((m) => m.team_id === teamId).map((m) => ({ ...m.person, role: m.role }));
  /** Who can bat, bowl and field in this match: the ticked Playing 11 */
  const playersOf = (teamId: string | null) => onlyPlaying(squadOf(teamId), scoring?.rules, teamId);

  // Before the start: the ticks on this phone. A squad of 11 or fewer starts fully ticked.
  const tickedFor = (teamId: string) => {
    const squad = squadOf(teamId).map((p) => p.id);
    const saved = draft.matchId === matchId ? draft.playing[teamId] : undefined;
    return saved ? squad.filter((id) => saved.includes(id)) : squad.length <= FULL_SIDE ? squad : [];
  };
  const saveDraft = (teamId: string, ids: string[]) => {
    const next = { matchId, playing: { ...(draft.matchId === matchId ? draft.playing : {}), [teamId]: ids } };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(next));
    setDraft(next);
  };
  const playingLists = useQuery({ queryKey: ["s4-live", "playing-lists"], queryFn: loadPlayingLists });
  const lastPlaying = (teamId: string) => playingLists.data?.find((l) => l.match_id !== matchId && l.playing?.[teamId]?.length)?.playing?.[teamId];

  const ms = useMemo(
    () => (scoring ? matchState(balls, scoring.rules, scoring.penalties, scoring.current_innings, teamName) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [balls, scoring, teams],
  );
  const cur = ms?.current ?? null;
  const crease: Crease = { striker_id: scoring?.striker_id ?? null, non_striker_id: scoring?.non_striker_id ?? null, bowler_id: scoring?.bowler_id ?? null };

  useEffect(() => { if (ms?.result) setResultText(ms.result.text); }, [ms?.result]);

  const refresh = (newBalls: Ball[], newScoring: Scoring) => {
    qc.setQueryData(["s4-live", "balls", matchId], newBalls);
    qc.setQueryData(["s4-live", "scoring", matchId], newScoring);
  };
  const doSync = async (newBalls: Ball[], newScoring: Scoring, newCrease: Crease) => {
    if (!match) return;
    await sync(match, newScoring, newBalls, newCrease, name, teamName);
    qc.invalidateQueries({ queryKey: ["s4-admin", "stats", matchId] });
  };

  // ---------------------------------------------------------------- actions
  const act = useMutation({
    mutationFn: async (fn: () => Promise<void>) => fn(),
    onError: (e: Error) => toast.error(`Not saved: ${errorText(e)}. Check the internet and tap again.`, { duration: 8000 }),
  });
  const busy = act.isPending;

  /** Saves one delivery (or a retirement) and moves everyone to where they now stand. */
  const record = (input: Partial<Ball>) =>
    act.mutate(async () => {
      if (!scoring || !cur || !batting || !bowling) return;
      const ball: Ball = {
        innings: scoring.current_innings,
        seq: (cur.balls[cur.balls.length - 1]?.seq ?? 0) + 1,
        batting_team_id: batting, bowling_team_id: bowling,
        striker_id: crease.striker_id!, non_striker_id: crease.non_striker_id!, bowler_id: crease.bowler_id ?? "",
        runs_bat: 0, runs_extra: 0, penalty: 0, extra_type: null, is_wicket: false, wicket_type: null, out_player_id: null, fielder_id: null,
        free_hit: input.extra_type === "retired" ? false : cur.freeHitNext,
        ...input,
      };
      const saved = await insertBall(matchId, ball);
      const newBalls = [...balls, saved];
      const after = inningsState(newBalls, scoring.current_innings, scoring.rules, { target: cur.target, penaltyRuns: cur.penaltyRuns });
      const next = creaseAfter(saved, after);
      const newScoring = { ...scoring, ...next };
      await saveScoring(matchId, next);
      refresh(newBalls, newScoring);
      await doSync(newBalls, newScoring, next);
      if (match) {
        const label = `Match ${match.match_no}: ${teamName(match.team_a_id)} vs ${teamName(match.team_b_id)}`;
        for (const alert of alertsForBall(saved, after, { matchLabel: label, battingTeam: teamName(batting), outName: name, superOver: isSuperOver(saved.innings) })) {
          sendAlert(match.id, [match.team_a_id, match.team_b_id], alert);
        }
      }
      if (after.ended) toast.success("Innings over");
      else if (after.overJustEnded && saved.extra_type !== "retired") toast.success(`End of over ${Math.floor(after.legalBalls / 6)}`);
    });

  const undo = () =>
    act.mutate(async () => {
      if (!scoring) return;
      const last = [...balls].sort((x, y) => x.innings - y.innings || x.seq - y.seq).pop();
      if (!last?.id) {
        // nothing bowled yet: undo the opener / bowler choice
        const cleared = { striker_id: null, non_striker_id: null, bowler_id: null };
        await saveScoring(matchId, cleared);
        refresh(balls, { ...scoring, ...cleared });
        return;
      }
      await deleteBall(last.id);
      const newBalls = balls.filter((b) => b.id !== last.id);
      const back = { striker_id: last.striker_id, non_striker_id: last.non_striker_id, bowler_id: last.bowler_id || null, current_innings: last.innings, finished: false };
      const newScoring = { ...scoring, ...back };
      await saveScoring(matchId, back);
      refresh(newBalls, newScoring);
      await doSync(newBalls, newScoring, back);
      toast(`Undone: ${ballLabel(last)}`);
    });

  const setCrease = (patch: Partial<Crease>) =>
    act.mutate(async () => {
      if (!scoring) return;
      const newScoring = { ...scoring, ...patch };
      await saveScoring(matchId, patch);
      refresh(balls, newScoring);
      await doSync(balls, newScoring, { striker_id: newScoring.striker_id, non_striker_id: newScoring.non_striker_id, bowler_id: newScoring.bowler_id });
    });

  const nextInnings = () =>
    act.mutate(async () => {
      if (!scoring) return;
      const patch = { current_innings: scoring.current_innings + 1, striker_id: null, non_striker_id: null, bowler_id: null };
      await saveScoring(matchId, patch);
      refresh(balls, { ...scoring, ...patch });
      setOpenerStep(null);
    });

  const addPenalty = (teamId: string, runs: number) =>
    act.mutate(async () => {
      if (!scoring || !match) return;
      // The runs go on the innings this team bats in (the match innings, or the current Super Over)
      const pair = Math.floor((scoring.current_innings - 1) / 2) * 2;
      const inn = [pair + 1, pair + 2].find((i) => battingTeamFor(i, scoring.batting_first_team_id!, otherTeam(scoring.batting_first_team_id)!) === teamId)!;
      const penalties = { ...scoring.penalties, [String(inn)]: Math.max(0, (scoring.penalties[String(inn)] ?? 0) + runs) };
      const newScoring = { ...scoring, penalties };
      await saveScoring(matchId, { penalties });
      refresh(balls, newScoring);
      await doSync(balls, newScoring, crease);
      toast.success(`${runs > 0 ? "+" : ""}${runs} penalty runs to ${teamName(teamId)}`);
      setPending(null);
    });

  const start = () =>
    act.mutate(async () => {
      if (!match || !setup.tossWinner) throw new Error("Choose who won the toss");
      const battingFirst = setup.choseTo === "bat" ? setup.tossWinner : otherTeam(setup.tossWinner)!;
      const base: MatchRules = {
        ...LBPL_RULES,
        overs_per_innings: setup.overs,
        max_overs_per_bowler: setup.maxOvers.trim() === "" ? null : Number(setup.maxOvers),
        min_bowlers: Number(setup.minBowlers) || 0,
        lbw_allowed: setup.lbw,
      };
      const rules = [match.team_a_id!, match.team_b_id!].reduce((r, id) => withPlaying(r, id, tickedFor(id)), base);
      const s: Scoring = { match_id: match.id, rules, batting_first_team_id: battingFirst, current_innings: 1, striker_id: null, non_striker_id: null, bowler_id: null, penalties: {}, finished: false };
      const toss = `${teamName(setup.tossWinner)} won the toss and chose to ${setup.choseTo}`;
      await startScoring(s, toss);
      sendAlert(match.id, [match.team_a_id, match.team_b_id], startAlert(`Match ${match.match_no}: ${teamName(match.team_a_id)} vs ${teamName(match.team_b_id)}`, toss));
      refresh([], s);
      qc.invalidateQueries({ queryKey: ["s4-admin", "matches"] });
      qc.invalidateQueries({ queryKey: ["s4-live", "playing-lists"] });
      localStorage.removeItem(DRAFT_KEY);
      setDraft({ matchId: "", playing: {} });
    });

  /** Playing 11 changed after the start (a wrong tick, or someone replaced). */
  const changePlaying = (teamId: string, ids: string[]) =>
    act.mutate(async () => {
      if (!scoring) return;
      refresh(balls, await savePlaying(scoring, teamId, ids));
      qc.invalidateQueries({ queryKey: ["s4-live", "playing-lists"] });
      qc.invalidateQueries({ queryKey: ["s4-admin", "stats", matchId] });
      toast.success(`Playing ${ids.length} saved for ${teamName(teamId)}`);
    });

  const finish = () =>
    act.mutate(async () => {
      if (!ms?.result) return;
      const text = resultText.trim() || ms.result.text;
      await finishMatch(matchId, ms.result.winner_id, text);
      if (match) sendAlert(match.id, [match.team_a_id, match.team_b_id], resultAlert(`Match ${match.match_no}: ${teamName(match.team_a_id)} vs ${teamName(match.team_b_id)}`, text));
      qc.invalidateQueries({ queryKey: ["s4-admin", "matches"] });
      qc.invalidateQueries({ queryKey: ["s4-live", "scoring", matchId] });
      toast.success("Match finished and saved");
    });

  const reset = () => {
    if (!match) return;
    const typed = prompt(`This deletes every ball, player figure and score of Match ${match.match_no}. Type DELETE to confirm.`);
    if (typed?.trim().toUpperCase() !== "DELETE") return;
    act.mutate(async () => {
      await clearMatch(matchId);
      qc.invalidateQueries({ queryKey: ["s4-live"] });
      qc.invalidateQueries({ queryKey: ["s4-admin"] });
      toast.success("Match cleared");
    });
  };

  // ---------------------------------------------------------------- screens
  const header = (
    <>
      <h2 className="s4-heading mb-1 text-2xl font-bold">Live Scoring</h2>
      <p className="mb-4 text-sm text-muted-foreground">Every tap saves straight away. Everyone's app updates in a second or two, with no need to publish.</p>
      <Field label="Match" htmlFor="live-match">
        <select id="live-match" className={fieldClass} value={matchId} onChange={(e) => { setMatchId(e.target.value); setOpenerStep(null); }}>
          <option value="">Choose a match</option>
          {matches.data?.map((m) => (
            <option key={m.id} value={m.id}>Match {m.match_no}: {teamName(m.team_a_id)} vs {teamName(m.team_b_id)}{m.status === "live" ? " (LIVE)" : m.status === "completed" ? " (done)" : ""}</option>
          ))}
        </select>
      </Field>
    </>
  );

  if (!match) return <Card className={panelClass}>{header}</Card>;
  if (!match.team_a_id || !match.team_b_id) return <Card className={panelClass}>{header}<p className="mt-4 text-base text-muted-foreground">Set both teams for this match in Fixtures first.</p></Card>;
  if (scoringQ.isLoading || ballsQ.isLoading) return <Card className={panelClass}>{header}<p className="mt-4">Loading…</p></Card>;
  if (scoringQ.isError || ballsQ.isError)
    return <Card className={panelClass}>{header}<p className="mt-4 text-destructive">Couldn't load live scoring. If this is the first time, the database tables for live scoring may not have been added yet.</p></Card>;

  // ---- Setup: toss and rules
  if (!scoring) {
    const t = [match.team_a_id, match.team_b_id];
    // Enough players for the "at least 6 bowlers" rule, or the scorer would get stuck in the last overs
    const fewest = Math.max(2, Number(setup.minBowlers) || 0);
    const tooFew = t.filter((id) => tickedFor(id).length < fewest);
    const shortTeams = t.filter((id) => tickedFor(id).length < FULL_SIDE);
    const startNote = !setup.tossWinner ? "Choose who won the toss to start."
      : tooFew.length ? `Tick the Playing 11 for ${tooFew.map(teamName).join(" and ")} to start.`
      : null;
    return (
      <Card className={cn(panelClass, "space-y-5")}>
        {header}
        <div>
          <p className="mb-2 text-base font-semibold">Who won the toss?</p>
          <div className="grid grid-cols-2 gap-3">
            {t.map((id) => (
              <button key={id} type="button" className={cn(pad, "text-lg", choiceClass(setup.tossWinner === id))} onClick={() => setSetup({ ...setup, tossWinner: id })}>
                {teamName(id)}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-base font-semibold">They chose to</p>
          <div className="grid grid-cols-2 gap-3">
            {(["bat", "bowl"] as const).map((c) => (
              <button key={c} type="button" className={cn(pad, "text-lg", choiceClass(setup.choseTo === c))} onClick={() => setSetup({ ...setup, choseTo: c })}>
                {c === "bat" ? "Bat first" : "Bowl first"}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-base font-semibold">Overs per innings</p>
          <div className="grid grid-cols-2 gap-3">
            {[10, 8].map((o) => (
              <button key={o} type="button" className={cn(pad, "text-lg", choiceClass(setup.overs === o))} onClick={() => setSetup({ ...setup, overs: o, minBowlers: o === 8 ? "5" : "6" })}>
                {o} overs{o === 8 ? " (shortened)" : ""}
              </button>
            ))}
          </div>
        </div>
        {squads.isError ? <p className="text-base text-destructive">Couldn't load the squads. Check the internet and open this page again.</p> : null}
        {squads.isLoading ? <p className="text-base">Loading the squads…</p> : (
          <PlayingElevenPicker teams={t.map((id) => ({ id, name: teamName(id) }))} squadOf={squadOf} ticked={Object.fromEntries(t.map((id) => [id, tickedFor(id)]))} lastUsed={lastPlaying} disabled={busy} onSave={saveDraft} />
        )}
        <details className={groupClass}>
          <summary className="cursor-pointer text-base font-medium">Match rules (LBPL 2027 rule book)</summary>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>Wide = 1 run, no free hit. No-ball = 1 run + free hit (D3.13).</li>
            <li>No LBW. The last batter can't bat alone: 10 wickets ends the innings.</li>
            <li>Ends change after every over. A tie goes to a Super Over.</li>
          </ul>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Field label="Max overs per bowler" htmlFor="r-max"><input id="r-max" inputMode="numeric" className={fieldClass} value={setup.maxOvers} onChange={(e) => setSetup({ ...setup, maxOvers: e.target.value })} /></Field>
            <Field label="At least this many bowlers" htmlFor="r-min"><input id="r-min" inputMode="numeric" className={fieldClass} value={setup.minBowlers} onChange={(e) => setSetup({ ...setup, minBowlers: e.target.value })} /></Field>
          </div>
          <label className="mt-3 flex min-h-11 items-center gap-3 text-base"><input type="checkbox" className="size-5" checked={setup.lbw} onChange={(e) => setSetup({ ...setup, lbw: e.target.checked })} /> LBW allowed</label>
        </details>
        <div className="space-y-2">
          <Button className="h-14 w-full text-lg" disabled={busy || !!startNote} onClick={() => (shortTeams.length ? setConfirmShort(true) : start())}>Start scoring</Button>
          {startNote ? <p className="text-center text-base text-s4-lilac">{startNote}</p> : null}
        </div>
        <Dialog open={confirmShort} onOpenChange={setConfirmShort}>
          <DialogContent className={dialogClass}>
            <DialogHeader><DialogTitle className="text-2xl">Start with fewer than {FULL_SIDE}?</DialogTitle></DialogHeader>
            {shortTeams.map((id) => {
              const n = tickedFor(id).length;
              return <p key={id} className="text-lg"><b>{teamName(id)}</b> has {n} ticked, so they are all out at {n - 1} wickets.</p>;
            })}
            <Button className="h-14 w-full text-lg" onClick={() => setConfirmShort(false)}>Go back and tick more</Button>
            <Button variant="outline" className="h-14 w-full text-lg" disabled={busy} onClick={() => { setConfirmShort(false); start(); }}>Yes, start with fewer</Button>
          </DialogContent>
        </Dialog>
      </Card>
    );
  }

  if (!ms || !cur || !batting || !bowling) return <Card className={panelClass}>{header}</Card>;

  const rules = cur.rules;
  const outIds = new Set(cur.out);
  const inIds = new Set([crease.striker_id, crease.non_striker_id].filter(Boolean) as string[]);
  const fresh = playersOf(batting).filter((p) => !cur.battedOrder.includes(p.id) && !inIds.has(p.id));
  // D1.9: a retired batter comes back only after everyone else has batted
  const returners = playersOf(batting).filter((p) => cur.retired.includes(p.id) && !inIds.has(p.id));
  const canBatNext = fresh.length > 0 ? fresh : returners;
  const needBatter = !cur.ended && (!crease.striker_id || !crease.non_striker_id);
  const needBowler = !cur.ended && !needBatter && !crease.bowler_id;
  const superOver = isSuperOver(cur.innings);
  const inningsTitle = superOver ? `Super Over · ${teamName(batting)} batting` : `${cur.innings === 1 ? "1st" : "2nd"} innings · ${teamName(batting)} batting`;

  // Can be changed at any time: a wrong tick, or a player who arrives late or is replaced
  const matchTeams = [match.team_a_id, match.team_b_id];
  const playingBox = (
    <PlayingElevenPicker
      teams={matchTeams.map((id) => ({ id, name: teamName(id) }))}
      squadOf={squadOf}
      ticked={Object.fromEntries(matchTeams.map((id) => [id, scoring.rules.playing?.[id] ?? []]))}
      locked={tookPart(balls, crease)}
      lastUsed={lastPlaying}
      disabled={busy}
      onSave={changePlaying}
    />
  );

  const scoreBox = (
    <div className="s4-admin-score rounded-2xl p-4">
      <p className="text-sm text-s4-lilac">{inningsTitle}</p>
      <p className="font-score mt-1 text-5xl font-bold tabular-nums">{cur.runs}/{cur.wickets}</p>
      <p className="text-lg font-semibold text-white">{cur.overs} of {rules.overs_per_innings} overs</p>
      {cur.target != null && !cur.ended ? (
        <p className="mt-1 text-lg font-semibold">Need {Math.max(0, cur.target - cur.runs)} from {rules.overs_per_innings * 6 - cur.legalBalls} balls</p>
      ) : null}
      {cur.penaltyRuns ? <p className="text-sm text-muted-foreground">Includes {cur.penaltyRuns} penalty runs</p> : null}
      {cur.freeHitNext ? <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-s4-ruby px-3 py-1 text-base font-bold text-white"><Zap className="size-4" /> FREE HIT</p> : null}
    </div>
  );

  const pickList = (title: string, people: { id: string; full_name: string }[], onPick: (id: string) => void, blocked?: (id: string) => string | null) => (
    <div>
      <p className="mb-2 text-lg font-semibold">{title}</p>
      {people.length === 0 ? <p className="text-muted-foreground">No players in this team's squad. Add them in Squads first.</p> : null}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {people.map((p) => {
          const why = blocked?.(p.id) ?? null;
          return (
            <button key={p.id} type="button" disabled={busy || !!why} onClick={() => onPick(p.id)}
              className="flex min-h-14 flex-col items-start justify-center s4-admin-key rounded-xl px-4 text-left text-lg font-medium active:scale-[0.98] disabled:opacity-40">
              <span>{p.full_name}{isOwner(p.full_name.split(" · ")[0]) && <OwnerBadge className="ml-1.5" />}</span>
              {why ? <span className="text-xs font-normal text-muted-foreground">{why}</span> : null}
            </button>
          );
        })}
      </div>
    </div>
  );

  // ---- Innings over / match over
  if (cur.ended || scoring.finished) {
    const decided = ms.result;
    return (
      <Card className={cn(panelClass, "space-y-4")}>
        {header}
        {scoreBox}
        <p className="text-lg font-semibold">
          {cur.ended === "all_out" ? "All out." : cur.ended === "target" ? "Target reached." : "Overs finished."}
        </p>
        {scoring.finished ? (
          <p className="text-lg">Match finished: <b>{match.result_text}</b></p>
        ) : decided && !decided.tied ? (
          <div className="space-y-3">
            <Field label="Result (shown in the app)" htmlFor="live-result"><input id="live-result" className={fieldClass} value={resultText} onChange={(e) => setResultText(e.target.value)} /></Field>
            <Button className="h-14 w-full text-lg" disabled={busy} onClick={finish}>Finish match</Button>
          </div>
        ) : decided?.tied ? (
          <div className="space-y-3">
            <p className="text-lg font-semibold">{decided.text}. A Super Over decides it (D1.3).</p>
            <Button className="h-14 w-full text-lg" disabled={busy} onClick={nextInnings}>Start Super Over</Button>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-lg">{teamName(otherTeam(batting))} need <b>{cur.runs + 1}</b> to win.</p>
            <Button className="h-14 w-full text-lg" disabled={busy} onClick={nextInnings}>{superOver ? "Start 2nd Super Over innings" : "Start 2nd innings"}</Button>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" className="h-12" disabled={busy} onClick={undo}><Undo2 /> Undo last ball</Button>
          <Button variant="outline" className="h-12" disabled={busy} onClick={() => setPending({ kind: "penalty" })}>Penalty runs</Button>
        </div>
        {penaltyDialog()}
        {playingBox}
        <Button variant="ghost" className="h-11 w-full text-destructive" onClick={reset}><RotateCcw /> Clear this match (practice reset)</Button>
      </Card>
    );
  }

  // ---- Choose batters
  if (needBatter) {
    const opening = cur.balls.filter((b) => b.extra_type !== "retired").length === 0 && !crease.striker_id && !crease.non_striker_id;
    return (
      <Card className={cn(panelClass, "space-y-4")}>
        {header}
        {scoreBox}
        {opening ? (
          openerStep === null ? (
            pickList(`Opening batter on strike (${teamName(batting)})`, playersOf(batting), (id) => setOpenerStep(id))
          ) : (
            <>
              <p className="text-base">On strike: <b>{name(openerStep)}</b> <button type="button" className="ml-2 underline" onClick={() => setOpenerStep(null)}>change</button></p>
              {pickList("Other opening batter (non-striker)", playersOf(batting).filter((p) => p.id !== openerStep), (id) => { setCrease({ striker_id: openerStep, non_striker_id: id }); setOpenerStep(null); })}
            </>
          )
        ) : (
          <>
            <p className="text-base">{crease.striker_id ? `${name(crease.striker_id)} is on strike.` : `${name(crease.non_striker_id)} is at the other end.`}</p>
            {pickList(
              crease.striker_id ? "New batter (non-striker end)" : "New batter (on strike)",
              canBatNext.filter((p) => !outIds.has(p.id)),
              (id) => setCrease(crease.striker_id ? { non_striker_id: id } : { striker_id: id }),
            )}
            {fresh.length === 0 && returners.length > 0 ? <p className="text-sm text-muted-foreground">Only retired batters are left, so they can come back in (D1.9).</p> : null}
          </>
        )}
        <Button variant="outline" className="h-12 w-full" disabled={busy} onClick={undo}><Undo2 /> Undo</Button>
        {playingBox}
      </Card>
    );
  }

  // ---- Choose bowler
  if (needBowler) {
    const done = bowlerBalls(cur);
    return (
      <Card className={cn(panelClass, "space-y-4")}>
        {header}
        {scoreBox}
        {pickList(
          `Who bowls over ${Math.floor(cur.legalBalls / 6) + 1}? (${teamName(bowling)})`,
          playersOf(bowling).map((p) => ({ ...p, full_name: done.get(p.id) ? `${p.full_name} · ${ballsToOvers(done.get(p.id))} ov` : p.full_name })),
          (id) => setCrease({ bowler_id: id }),
          (id) => bowlerBlocked(id, cur),
        )}
        <Button variant="outline" className="h-12 w-full" disabled={busy} onClick={undo}><Undo2 /> Undo last ball</Button>
        {playingBox}
      </Card>
    );
  }

  // ---- Scoring pad
  const stat = (id: string | null) => {
    const mine = cur.balls.filter((b) => b.striker_id === id && b.extra_type !== "retired");
    const runs = mine.reduce((n, b) => n + b.runs_bat, 0);
    const faced = mine.filter((b) => b.extra_type !== "wide").length;
    return `${runs} (${faced})`;
  };
  const bowlerFig = (id: string | null) => {
    const mine = cur.balls.filter((b) => b.bowler_id === id && b.extra_type !== "retired");
    const legal = mine.filter((b) => b.extra_type !== "wide" && b.extra_type !== "noball").length;
    const runs = mine.reduce((n, b) => n + b.runs_bat + b.penalty + (b.extra_type === "wide" ? b.runs_extra : 0), 0);
    const wk = mine.filter((b) => b.is_wicket && b.wicket_type && b.wicket_type !== "run_out").length;
    return `${ballsToOvers(legal)}-${runs}-${wk}`;
  };
  const runBtn = (r: number) => (
    <button key={r} type="button" disabled={busy} onClick={() => record({ runs_bat: r })}
      className={cn(pad, r === 4 ? "s4-admin-four" : r === 6 ? "s4-admin-six" : "s4-admin-key")}>
      {r === 0 ? "0 · Dot" : r}
    </button>
  );
  const openWicket = (extra: ExtraType | null = null) => {
    setWicket({ ...NO_WICKET, outId: crease.striker_id, extra });
    setPending({ kind: "wicket" });
  };

  return (
    <Card className={cn(panelClass, "space-y-4")}>
      {header}
      {scoreBox}

      <div className="space-y-2">
        {[crease.striker_id, crease.non_striker_id].map((id, i) => (
          <div key={id ?? i} className={cn("flex min-h-14 items-center justify-between rounded-xl px-4", i === 0 ? "s4-admin-strike" : "s4-admin-key")}>
            <span className="flex items-center gap-2 text-lg font-semibold">{i === 0 ? <CircleDot className="size-5 text-s4-sky" aria-label="On strike" /> : <span className="size-5" />}<OwnerName name={name(id)} /></span>
            <span className="text-lg tabular-nums">{stat(id)}</span>
          </div>
        ))}
        <p className="px-1 text-base text-muted-foreground">Bowling: <b className="text-foreground"><OwnerName name={name(crease.bowler_id)} /></b> {bowlerFig(crease.bowler_id)}</p>
      </div>

      <div>
        <p className="mb-1 text-sm text-muted-foreground">This over</p>
        <div className="flex min-h-10 flex-wrap gap-2">
          {cur.thisOver.length === 0 ? <span className="text-sm text-muted-foreground">No balls yet</span> : null}
          {cur.thisOver.map((b, i) => (
            <span key={b.id ?? i} className={cn("flex h-10 min-w-10 items-center justify-center rounded-full border px-2 text-base font-bold",
              b.is_wicket ? "border-s4-ruby bg-s4-ruby text-white" : b.runs_bat === 4 ? "border-s4-sky text-s4-sky" : b.runs_bat === 6 ? "border-s4-blush text-s4-blush" : b.extra_type ? "border-s4-violet bg-s4-violet/30 text-white" : "border-s4-lilac/40")}>
              {ballLabel(b)}
            </span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">{[0, 1, 2, 3, 4, 6].map(runBtn)}</div>
      <div className="grid grid-cols-4 gap-2">
        {([["wide", "Wide"], ["noball", "No-ball"], ["bye", "Bye"], ["legbye", "Leg bye"]] as const).map(([k, label]) => (
          <button key={k} type="button" disabled={busy} onClick={() => setPending({ kind: k })} className={cn(pad, "s4-admin-extra min-h-14 text-base text-white")}>{label}</button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" disabled={busy} onClick={() => openWicket()} className={cn(pad, "s4-admin-wicket text-white")}>
          <span className="mr-2" aria-hidden>☝</span> Wicket
        </button>
        <button type="button" disabled={busy || cur.balls.length === 0} onClick={undo} className={cn(pad, "s4-admin-key text-xl")}>
          <Undo2 className="mr-2 size-6" /> Undo
        </button>
      </div>
      <p className="text-center text-sm text-muted-foreground" aria-live="polite">{busy ? "Saving…" : "Saved"}</p>

      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" className="h-12" disabled={busy} onClick={() => setCrease({ striker_id: crease.non_striker_id, non_striker_id: crease.striker_id })}><ArrowLeftRight /> Swap strike</Button>
        <Button variant="outline" className="h-12" disabled={busy} onClick={() => setCrease({ bowler_id: null })}>Change bowler</Button>
        <Button variant="outline" className="h-12" disabled={busy} onClick={() => setPending({ kind: "retire" })}><UserMinus /> Retire batter</Button>
        <Button variant="outline" className="h-12" disabled={busy} onClick={() => setPending({ kind: "penalty" })}>Penalty runs</Button>
      </div>
      {playingBox}
      <Button variant="ghost" className="h-11 w-full text-destructive" onClick={reset}><RotateCcw /> Clear this match (practice reset)</Button>

      {/* Wide / no-ball / byes: how many runs */}
      <Dialog open={!!pending && ["wide", "noball", "bye", "legbye"].includes(pending.kind)} onOpenChange={(o) => !o && setPending(null)}>
        <DialogContent className={dialogClass}>
          <DialogHeader>
            <DialogTitle className="text-2xl">
              {pending?.kind === "wide" ? "Wide: extra runs taken?" : pending?.kind === "noball" ? "No-ball: runs off the bat?" : pending?.kind === "bye" ? "Byes: how many runs?" : "Leg byes: how many runs?"}
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {pending?.kind === "wide" ? `The wide itself already adds ${rules.wide_runs}. Pick 0 if they didn't run.` : pending?.kind === "noball" ? `The no-ball adds ${rules.noball_runs}, and the next ball is a free hit.` : "Byes and leg byes go to extras, not to the batter."}
          </p>
          <div className="grid grid-cols-3 gap-3">
            {(pending?.kind === "noball" ? [0, 1, 2, 3, 4, 6] : pending?.kind === "wide" ? [0, 1, 2, 3, 4] : [1, 2, 3, 4]).map((r) => (
              <button key={r} type="button" disabled={busy} className={cn(pad, "s4-admin-key")}
                onClick={() => {
                  const k = pending!.kind as ExtraType;
                  if (k === "wide") record({ extra_type: "wide", penalty: rules.wide_runs, runs_extra: r });
                  else if (k === "noball") record({ extra_type: "noball", penalty: rules.noball_runs, runs_bat: r });
                  else record({ extra_type: k, runs_extra: r });
                  setPending(null);
                }}>
                {r}
              </button>
            ))}
          </div>
          {pending?.kind === "wide" || pending?.kind === "noball" ? (
            <Button variant="outline" className="h-12 w-full border-s4-ruby text-s4-blush" onClick={() => openWicket(pending.kind as ExtraType)}>Someone was out on this ball</Button>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Wicket */}
      <Dialog open={pending?.kind === "wicket"} onOpenChange={(o) => !o && setPending(null)}>
        <DialogContent className={cn(dialogClass, "max-h-[92dvh] overflow-y-auto")}>
          <DialogHeader><DialogTitle className="text-2xl">{wicket.extra ? `Out on a ${wicket.extra === "wide" ? "wide" : "no-ball"}` : "Wicket"}{cur.freeHitNext ? " (free hit)" : ""}</DialogTitle></DialogHeader>
          <p className="text-base font-semibold">How out?</p>
          <div className="grid grid-cols-2 gap-2">
            {allowedWickets({ extra: wicket.extra, freeHit: cur.freeHitNext, rules }).map((w) => (
              <button key={w} type="button" className={cn(pad, "min-h-14 text-lg", wicket.type === w ? "s4-admin-wicket text-white" : "s4-admin-key")}
                onClick={() => setWicket({ ...wicket, type: w, outId: w === "run_out" ? wicket.outId : crease.striker_id, fielderId: w === "stumped" || w === "caught" || w === "run_out" ? wicket.fielderId : null, sub: w === "caught" && wicket.sub })}>
                {WICKET_LABEL[w]}
              </button>
            ))}
          </div>
          {cur.freeHitNext || wicket.extra === "noball" ? <p className="text-sm text-muted-foreground">Free hit or no-ball: the batter can only be run out.</p> : null}

          {wicket.type === "run_out" ? (
            <>
              <p className="text-base font-semibold">Who is out?</p>
              <div className="grid grid-cols-2 gap-2">
                {[crease.striker_id, crease.non_striker_id].map((id) => (
                  <button key={id} type="button" className={cn(pad, "min-h-14 text-lg", wicket.outId === id ? "s4-admin-wicket text-white" : "s4-admin-key")} onClick={() => setWicket({ ...wicket, outId: id })}>{short(id)}</button>
                ))}
              </div>
              <p className="text-base font-semibold">Runs completed before the run out</p>
              <div className="grid grid-cols-4 gap-2">
                {[0, 1, 2, 3].map((r) => (
                  <button key={r} type="button" className={cn(pad, "min-h-12 text-xl", choiceClass(wicket.runs === r))} onClick={() => setWicket({ ...wicket, runs: r })}>{r}</button>
                ))}
              </div>
            </>
          ) : null}

          {wicket.type && NEEDS_FIELDER.includes(wicket.type) ? (
            <>
              <p className="text-base font-semibold">{wicket.type === "caught" ? "Caught by" : wicket.type === "stumped" ? "Wicketkeeper" : "Run out by (optional)"}</p>
              <div className="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto">
                {playersOf(bowling).map((p) => (
                  <button key={p.id} type="button" className={cn("min-h-12 rounded-xl px-3 text-left text-base", wicket.fielderId === p.id ? "s4-admin-wicket text-white" : "s4-admin-key")}
                    onClick={() => setWicket({ ...wicket, fielderId: p.id, sub: false })}>
                    <OwnerName name={p.full_name} />{p.id === crease.bowler_id ? " (bowler)" : ""}
                  </button>
                ))}
                {wicket.type === "caught" ? (
                  <button type="button" className={cn("min-h-12 rounded-xl px-3 text-left text-base", wicket.sub ? "s4-admin-wicket text-white" : "s4-admin-key")}
                    onClick={() => setWicket({ ...wicket, fielderId: null, sub: true })}>
                    Substitute (not in the 11)
                  </button>
                ) : null}
              </div>
            </>
          ) : null}

          <Button className="h-14 w-full bg-s4-ruby text-lg text-white hover:bg-s4-ruby/90"
            disabled={busy || !wicket.type || !wicket.outId || ((wicket.type === "caught" || wicket.type === "stumped") && !wicket.fielderId && !wicket.sub)}
            onClick={() => {
              const runs = wicket.type === "run_out" ? wicket.runs : 0;
              const extraFields =
                wicket.extra === "wide" ? { extra_type: "wide" as const, penalty: rules.wide_runs, runs_extra: runs }
                : wicket.extra === "noball" ? { extra_type: "noball" as const, penalty: rules.noball_runs, runs_bat: runs }
                : { runs_bat: runs };
              record({ ...extraFields, is_wicket: true, wicket_type: wicket.type, out_player_id: wicket.outId, fielder_id: wicket.fielderId });
              setPending(null);
            }}>
            Save wicket: {short(wicket.outId)} out
          </Button>
          <p className="text-xs text-muted-foreground">Wickets so far: {cur.wickets} of {maxWickets(rules)} (the last batter can't bat alone).</p>
        </DialogContent>
      </Dialog>

      {/* Retire */}
      <Dialog open={pending?.kind === "retire"} onOpenChange={(o) => !o && setPending(null)}>
        <DialogContent className={dialogClass}>
          <DialogHeader><DialogTitle className="text-2xl">Which batter is retiring?</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Not a wicket. If not injured, they can only bat again at the end, after everyone else (D1.9).</p>
          <div className="grid grid-cols-2 gap-3">
            {[crease.striker_id, crease.non_striker_id].map((id) => (
              <button key={id} type="button" disabled={busy} className={cn(pad, "s4-admin-key text-lg")} onClick={() => { record({ extra_type: "retired", out_player_id: id }); setPending(null); }}>{short(id)}</button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {penaltyDialog()}
    </Card>
  );

  function penaltyDialog() {
    if (!match) return null;
    return (
      <Dialog open={pending?.kind === "penalty"} onOpenChange={(o) => !o && setPending(null)}>
        <DialogContent className={dialogClass}>
          <DialogHeader><DialogTitle className="text-2xl">Penalty runs</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">For a slow innings (over 23 minutes, D1.8) or arguing with the umpire (D6.6). Choose the team that gets the runs.</p>
          {[match.team_a_id!, match.team_b_id!].map((id) => (
            <div key={id} className="grid grid-cols-[1fr_auto_auto] items-center gap-2">
              <span className="text-lg font-medium">{teamName(id)}</span>
              <Button className="h-12 px-5 text-lg" disabled={busy} onClick={() => addPenalty(id, 5)}>+5</Button>
              <Button variant="outline" className="h-12 px-4" disabled={busy} onClick={() => addPenalty(id, -5)}>−5</Button>
            </div>
          ))}
        </DialogContent>
      </Dialog>
    );
  }
};
