import { PlayerAvatar } from "@/season4/components/s4/PlayerAvatar";
import { usePeopleProfiles } from "@/season4/data/profiles";
import { matchDayLabel, matchStartTime } from "@/season4/lib/matchSchedule";
import { useEffect, useMemo, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ChevronLeft, CircleDot, ExternalLink, Play, Save } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/season4/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/season4/components/ui/button";
import { getMatchPhase } from "@/season4/lib/matchUtils";
import { supabase } from "@/season4/data/client";
import { battedFirst } from "@/season4/lib/matchUtils";
import { toast } from "sonner";
import { TeamLogo } from "@/season4/components/s4/TeamLogo";
import { auroraSwitchList, auroraSwitchTrigger } from "@/season4/components/s4/AuroraHeader";
import { PlayerProfileDialog } from "@/season4/components/PlayerProfileDialog";
import { SEASON, SEASON4_PREVIEW } from "@/season4/config/season";
import { cn } from "@/lib/utils";
import { ScorecardSave } from "@/season4/components/s4/ScorecardSave";
import { scorecardFileName, type ScorecardPicture } from "@/season4/lib/scorecardPicture";
import { OwnerName } from "@/season4/components/s4/OwnerBadge";
import { MatchCommentary } from "@/season4/components/s4/MatchCommentary";
import { extrasByTeam, extrasText } from "@/season4/lib/commentary";
import { useMatchBalls } from "@/season4/data/useMatchBalls";
import { useScoreUpdates } from "@/season4/data/useScoreUpdates";
import { battingTeamFor } from "@/season4/data/liveScoringDb";
import { chaseInfo, chaseRates, chaseSentence } from "@/season4/lib/chase";
import { onlyPlaying } from "@/season4/lib/liveScoring";

interface Player {
  id: string;
  name: string;
  role: string | null;
  team_id: string | null;
}

interface BattingEntry {
  player_name: string;
  player_id?: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strike_rate?: number | null;
  dismissal?: string | null;
  how_out?: string | null;
}

interface BowlingEntry {
  player_name: string;
  player_id?: string;
  overs: string;
  maidens: number;
  runs: number;
  wickets: number;
  economy: number;
}

interface Scorecard {
  match_no: number;
  team_a_name: string;
  team_a_runs: number;
  team_a_wickets: number;
  team_a_overs: string;
  team_a_extras?: string | null;
  team_b_name: string;
  team_b_runs: number;
  team_b_wickets: number;
  team_b_overs: string;
  team_b_extras?: string | null;
  winner_name: string;
  result_text: string;
  toss_text?: string | null;
  team_a_batting: BattingEntry[] | null;
  team_a_bowling: BowlingEntry[] | null;
  team_b_batting: BattingEntry[] | null;
  team_b_bowling: BowlingEntry[] | null;
}

interface MatchDetailDialogProps {
  matchNo: number | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teamA?: string;
  teamB?: string;
}

interface Innings {
  team: string;
  runs: number;
  wickets: number;
  overs: string;
  extras?: string | null;
  batting: BattingEntry[];
  bowling: BowlingEntry[];
}

// CricHeroes embed URL - uses live-matches view as individual match embeds are not supported
const CRICHEROES_LIVE_EMBED = "https://cricheroes.com/tournament-embed/1/1735717/lbpl-season-3/matches/live-matches";
const generateMatchScorecardLink = (cricHeroesMatchId: string) =>
  `https://cricheroes.com/scorecard/${cricHeroesMatchId}/lbpl-season-3`;

/** "Sarvesh Saraf (c & wk)" -> { name: "Sarvesh Saraf", captain: true, keeper: true } */
const parseName = (raw: string) => {
  const roles = (raw.match(/\(([^)]*)\)/)?.[1] ?? "").toLowerCase();
  const name = raw.replace(/\(.*?\)/g, "").replace(/[†*]/g, "").replace(/\s+/g, " ").trim();
  return { name, captain: /\bc\b/.test(roles), keeper: /wk/.test(roles) || raw.includes("†") };
};
const norm = (s: string) => parseName(s).name.toLowerCase();

/**
 * Bowling lists are not stored on the same side in every Season 3 scorecard. The bowlers for
 * an innings are the list that shares no players with the batting side.
 */
const bowlersFor = (batting: BattingEntry[], own: BowlingEntry[], other: BowlingEntry[]) => {
  const bat = new Set(batting.map((x) => norm(x.player_name)));
  const overlap = (list: BowlingEntry[]) => list.filter((x) => bat.has(norm(x.player_name))).length;
  // Season 4 stores each innings' bowlers on the batting side's list; on a tie keep that one
  if (own.length === 0 && other.length > 0 && overlap(other) === 0 && batting.length > 0) return other;
  return overlap(own) <= overlap(other) ? own : other;
};


const youTubeEmbed = (url: string) => {
  const id = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\s]+)/)?.[1];
  return id ? `https://www.youtube.com/embed/${id}` : url;
};

/**
 * Match page: opens full screen with a big Back button. The aurora header shows both crests,
 * scores and the result. Tabs: Summary (top performers, live link, highlights), Scorecard (one
 * innings at a time, slim batting and bowling tables) and Squads. Every player name opens the
 * full-screen player page.
 */
export const MatchDetailDialog = ({ matchNo, open, onOpenChange, teamA = "TBD", teamB = "TBD" }: MatchDetailDialogProps) => {
  const [tab, setTab] = useState("summary");
  const [innings, setInnings] = useState("0");
  const [teamASquad, setTeamASquad] = useState<Player[]>([]);
  const [teamBSquad, setTeamBSquad] = useState<Player[]>([]);
  const [logos, setLogos] = useState<Record<string, string | null>>({});
  const [teamIds, setTeamIds] = useState<Record<string, string>>({});
  const [scorerLink, setScorerLink] = useState("");
  const [savedScorerLink, setSavedScorerLink] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [matchDate, setMatchDate] = useState<string | null>(null);
  const [matchStatus, setMatchStatus] = useState<string | null>(null);
  const [matchId, setMatchId] = useState<string | null>(null);
  // Balls from live scoring: the Commentary tab shows only when the match was scored ball by ball
  const { balls, scoring } = useMatchBalls(matchId, open);
  // A live match opens on the Live tab (once per opening; the viewer can still switch tabs)
  const [autoLiveFor, setAutoLiveFor] = useState<string | null>(null);
  useEffect(() => {
    if (!open) {
      setAutoLiveFor(null);
      return;
    }
    if (matchId && matchStatus === "live" && balls.length > 0 && autoLiveFor !== matchId) {
      setAutoLiveFor(matchId);
      setTab("live");
    }
  }, [open, matchId, matchStatus, balls.length, autoLiveFor]);
  // Extras split (wd, nb, b, lb) of each batting team, counted like the scorer's screen
  const extrasSplit = useMemo(() => extrasByTeam(balls), [balls]);
  const extrasLine = (inn: Innings) => {
    const id = Object.entries(teamIds).find(([n]) => norm(n) === norm(inn.team))?.[1];
    const split = id ? extrasSplit.get(id) : undefined;
    if (!split) return undefined;
    // Anything above the balls' extras is 5-run penalties (they count as extras on the scorecard)
    const penalty = Math.max(0, (Number(inn.extras) || 0) - split.total);
    return extrasText(split, penalty) || undefined;
  };
  const [scorecard, setScorecard] = useState<Scorecard | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [videoHighlightUrl, setVideoHighlightUrl] = useState<string | null>(null);
  const [cricHeroesMatchId, setCricHeroesMatchId] = useState<string | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [selectedPlayer, setSelectedPlayer] = useState<any | null>(null);
  const [playerOpen, setPlayerOpen] = useState(false);

  useEffect(() => {
    if (!open || !matchNo) return;
    setTab("summary");
    setInnings("0");
    setLoaded(false);
    setMatchDate(null);
    setTeamASquad([]);
    setTeamBSquad([]);
    let cancelled = false;

    (async () => {
      const [{ data: sc }, { data: m }, { data: teams }] = await Promise.all([
        supabase.from("match_scorecards").select("*").eq("match_no", matchNo).maybeSingle(),
        supabase.from("matches").select("id, match_date, status, scorer_link, cricheroes_match_id, video_highlight_url").eq("match_no", matchNo).maybeSingle(),
        supabase.from("teams").select("id, name, logo_url").in("name", [teamA, teamB]),
      ]);
      if (cancelled) return;
      setScorecard((sc as unknown as Scorecard) ?? null);
      setMatchId(m?.id ?? null);
      setMatchDate(m?.match_date ?? null);
      setMatchStatus((m as { status?: string } | null)?.status ?? null);
      setCricHeroesMatchId(m?.cricheroes_match_id ?? null);
      setVideoHighlightUrl(m?.video_highlight_url ?? null);
      setScorerLink(m?.scorer_link ?? "");
      // Season 4 preview: no fallback to the Season 3 CricHeroes page
      setSavedScorerLink(m?.scorer_link || (SEASON4_PREVIEW ? "" : m ? CRICHEROES_LIVE_EMBED : ""));
      const map: Record<string, string | null> = {};
      for (const t of teams ?? []) map[t.name] = t.logo_url;
      setLogos(map);
      setLoaded(true);

      const ids = Object.fromEntries((teams ?? []).map((t) => [t.name, t.id]));
      setTeamIds(ids);
      const squad = async (id?: string) =>
        id ? ((await supabase.from("players").select("id, name, role, team_id").eq("team_id", id).order("role")).data ?? []) : [];
      const [sa, sb] = await Promise.all([squad(ids[teamA]), squad(ids[teamB])]);
      if (!cancelled) {
        setTeamASquad(sa as Player[]);
        setTeamBSquad(sb as Player[]);
      }
    })();

    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || cancelled) return;
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").maybeSingle();
      if (!cancelled) setIsAdmin(!!data);
    })();

    return () => {
      cancelled = true;
    };
  }, [open, matchNo, teamA, teamB]);

  // Live scoring: while the page is open, reload the scorecard whenever this match's score changes
  useScoreUpdates(
    async () => {
      const { data: sc } = await supabase.from("match_scorecards").select("*").eq("match_no", matchNo).maybeSingle();
      setScorecard((sc as unknown as Scorecard) ?? null);
    },
    { matchId, enabled: open && !!matchId },
  );

  const inningsList = useMemo<Innings[]>(() => {
    if (!scorecard) return [];
    const aBowl = scorecard.team_a_bowling ?? [];
    const bBowl = scorecard.team_b_bowling ?? [];
    const aBat = scorecard.team_a_batting ?? [];
    const bBat = scorecard.team_b_batting ?? [];
    const list: Innings[] = [
      { team: scorecard.team_a_name, runs: scorecard.team_a_runs, wickets: scorecard.team_a_wickets, overs: scorecard.team_a_overs, extras: scorecard.team_a_extras, batting: aBat, bowling: bowlersFor(aBat, aBowl, bBowl) },
      { team: scorecard.team_b_name, runs: scorecard.team_b_runs, wickets: scorecard.team_b_wickets, overs: scorecard.team_b_overs, extras: scorecard.team_b_extras, batting: bBat, bowling: bowlersFor(bBat, bBowl, aBowl) },
    ];
    // The team that batted first comes first
    return battedFirst(scorecard.toss_text, scorecard.team_a_name, scorecard.team_b_name) === "b" ? [list[1], list[0]] : list;
  }, [scorecard]);

  const performers = useMemo(() => {
    const bats = inningsList.flatMap((i) => i.batting.map((b) => ({ ...b, team: i.team })));
    const bowls = inningsList.flatMap((i) =>
      i.bowling.map((b) => ({ ...b, team: inningsList.find((x) => x.team !== i.team)?.team ?? "" })),
    );
    return {
      bat: [...bats].sort((x, y) => y.runs - x.runs || x.balls - y.balls).slice(0, 2),
      bowl: [...bowls].filter((b) => b.wickets > 0).sort((x, y) => y.wickets - x.wickets || x.runs - y.runs).slice(0, 2),
    };
  }, [inningsList]);

  if (!matchNo) return null;

  /** Scorecard names are often shorter than squad names ("Madhur Saoji" vs "Madhur Vinod Saoji"). */
  const findInSquads = (rawName: string) => {
    const want = parseName(rawName).name.toLowerCase().split(" ");
    const all = [...teamASquad, ...teamBSquad];
    const exact = all.find((p) => p.name.toLowerCase().replace(/\s+/g, " ").trim() === want.join(" "));
    if (exact) return exact;
    const hits = all.filter((p) => {
      const have = p.name.toLowerCase().split(/\s+/).filter(Boolean);
      return have[0] === want[0] && have[have.length - 1] === want[want.length - 1];
    });
    return hits.length === 1 ? hits[0] : undefined;
  };

  const openPlayer = async (rawName: string, playerId?: string) => {
    let data = null;
    if (!playerId) playerId = findInSquads(rawName)?.id;
    if (playerId) {
      data = (await supabase.from("players").select("*, teams(name, logo_url)").eq("id", playerId).maybeSingle()).data;
    }
    if (!data) {
      const name = parseName(rawName).name;
      data = (await supabase.from("players").select("*, teams(name, logo_url)").ilike("name", name).limit(1).maybeSingle()).data;
      if (!data) {
        data = (await supabase.from("players").select("*, teams(name, logo_url)").ilike("name", `%${name}%`).limit(1).maybeSingle()).data;
      }
    }
    if (data) {
      setSelectedPlayer(data);
      setPlayerOpen(true);
    } else {
      toast("No profile for this player yet");
    }
  };

  const saveScorerLink = async () => {
    if (!matchId) return;
    setIsSaving(true);
    const { error } = await supabase.from("matches").update({ scorer_link: scorerLink }).eq("id", matchId);
    setIsSaving(false);
    if (error) toast.error("Failed to save match link");
    else {
      setSavedScorerLink(scorerLink);
      toast.success("Match link saved successfully");
    }
  };

  // While chasing: "Risers need 34 runs from 20 balls" and the run rates, under the two scores
  const chase = matchStatus === "completed" ? null : chaseInfo(balls, scoring);
  const chaseTeam = (() => {
    if (!chase || !scoring?.batting_first_team_id) return null;
    const ids = Object.values(teamIds);
    const other = ids.find((id) => id !== scoring.batting_first_team_id);
    if (!other) return null;
    const id = battingTeamFor(chase.innings, scoring.batting_first_team_id, other);
    return Object.entries(teamIds).find(([, v]) => v === id)?.[0] ?? null;
  })();

  const time = matchStartTime(matchDate);
  const day = matchDayLabel(matchDate);
  const phase = getMatchPhase(matchNo);
  const nameA = scorecard?.team_a_name ?? teamA;
  const nameB = scorecard?.team_b_name ?? teamB;
  const winner = scorecard?.winner_name;
  // Batting-first team on the left (and first in the scorecard)
  const bFirst = battedFirst(scorecard?.toss_text, nameA, nameB) === "b";

  /** Players of a team in this match: the Playing 11 when the scorer ticked one, else the whole squad. */
  const squadFor = (team: string) => {
    const side = norm(team) === norm(teamA) ? { name: teamA, squad: teamASquad } : norm(team) === norm(teamB) ? { name: teamB, squad: teamBSquad } : null;
    return side ? onlyPlaying(side.squad, scoring?.rules, teamIds[side.name]) : [];
  };

  // Save full scorecard: WhatsApp text (when a phone can't share pictures) and the full scorecard picture
  const share = (() => {
    if (!scorecard || matchNo == null || !inningsList.some((i) => i.batting.length > 0)) return null;
    const sides = [
      { name: nameA, runs: scorecard.team_a_runs, wkts: scorecard.team_a_wickets, overs: scorecard.team_a_overs },
      { name: nameB, runs: scorecard.team_b_runs, wkts: scorecard.team_b_wickets, overs: scorecard.team_b_overs },
    ];
    if (bFirst) sides.reverse();
    const batted = (x: (typeof sides)[number]) => x.runs != null && (Number(x.runs) > 0 || (x.overs && x.overs !== "0" && x.overs !== "0.0"));
    const line = (x: (typeof sides)[number]) => (batted(x) ? `${x.name} ${x.runs}/${x.wkts} (${x.overs} ov)` : `${x.name}: yet to bat`);
    const result = scorecard.result_text || null;
    const kicker = `LBPL ${SEASON.label} · Match ${matchNo}${phase ? ` · ${phase}` : ""}`;
    const text = [`🏏 ${kicker}${result ? "" : " · LIVE"}`, ...sides.map(line), result ? `🏆 ${result}` : null].filter(Boolean).join("\n");
    const finished = matchStatus === "completed";
    const picture = (): ScorecardPicture => ({
      kicker,
      teams: sides.map((x) => ({
        name: x.name,
        logo: logos[x.name],
        score: batted(x) ? `${x.runs}/${x.wkts}` : null,
        overs: x.overs,
        dim: !!winner && winner !== x.name,
      })) as ScorecardPicture["teams"],
      result,
      sub: [day, SEASON.city].filter(Boolean).join(" · "),
      innings: inningsList
        .filter((inn) => inn.batting.length > 0)
        .map((inn, i) => {
          const detail = extrasLine(inn);
          const hasExtras = inn.extras !== null && inn.extras !== undefined && String(inn.extras) !== "";
          return {
            team: inn.team,
            logo: logos[inn.team],
            label: i === 0 ? "1st innings" : i === 1 ? "2nd innings" : `Super Over ${i - 1}`,
            score: `${inn.runs}/${inn.wickets}`,
            overs: inn.overs,
            batting: inn.batting.map((b) => {
              const how = (b.how_out ?? b.dismissal ?? "").trim();
              return { name: parseName(b.player_name).name, how, runs: b.runs, balls: b.balls, fours: b.fours, sixes: b.sixes, notOut: how.toLowerCase().includes("not out") };
            }),
            extras: hasExtras ? `${inn.extras}${detail ? ` (${detail})` : ""}` : undefined,
            notBatted: notBattedFor(inn, squadFor(inn.team)).map((p) => p.name),
            notBattedLabel: finished ? "Did not bat" : "Yet to bat",
            bowling: inn.bowling.map((w) => ({ name: parseName(w.player_name).name, overs: String(w.overs), runs: w.runs, wickets: w.wickets, economy: Number(w.economy ?? 0) })),
          };
        }),
    });
    return { text, picture, fileName: scorecardFileName(sides[0].name, sides[1].name) };
  })();

  return (
    <>
      <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Content
            aria-describedby={undefined}
            onOpenAutoFocus={(e) => e.preventDefault()}
            className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-s4-ground text-white s4-page-glow data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:slide-in-from-bottom-8 data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 duration-300"
          >
            <div className="mx-auto max-w-3xl pb-[calc(env(safe-area-inset-bottom)+32px)]">
              <div className="sticky top-0 z-10 s4-aurora-bar flex items-center justify-between gap-3 px-4 pb-2 pt-[calc(env(safe-area-inset-top)+14px)]">
                <DialogPrimitive.Close className="inline-flex h-12 shrink-0 items-center gap-1 rounded-full border border-white/25 bg-[#0D0B2A]/60 pl-3 pr-5 text-base font-bold backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                  <ChevronLeft size={22} aria-hidden="true" />
                  Back
                </DialogPrimitive.Close>
                <span className="truncate rounded-full bg-[#0D0B2A]/50 px-3 py-1 text-sm font-semibold text-s4-sky backdrop-blur-md">
                  {day} · {time.split(" - ")[0]}
                </span>
              </div>

              {/* Crests and scores */}
              <header className="px-3 pb-4">
                <DialogPrimitive.Title className="text-center text-sm font-semibold text-s4-lilac">
                  Match {matchNo}
                  {phase ? ` · ${phase}` : ""} · {SEASON.city}
                </DialogPrimitive.Title>
                <div className={cn("mt-3 flex items-start justify-between gap-1 text-center", bFirst && "flex-row-reverse")}>
                  <TeamSide name={nameA} logo={logos[nameA]} score={scorecard ? `${scorecard.team_a_runs}/${scorecard.team_a_wickets}` : null} overs={scorecard?.team_a_overs} dim={!!winner && winner !== nameA} />
                  <span className="mt-7 font-display text-lg font-extrabold text-s4-lilac/60">VS</span>
                  <TeamSide name={nameB} logo={logos[nameB]} score={scorecard ? `${scorecard.team_b_runs}/${scorecard.team_b_wickets}` : null} overs={scorecard?.team_b_overs} dim={!!winner && winner !== nameB} />
                </div>
                {chase && (
                  <div className="mx-1 mt-4 rounded-[18px] border border-white/20 bg-[linear-gradient(110deg,rgba(45,85,255,0.35),rgba(138,63,224,0.35)_55%,rgba(224,35,78,0.45))] px-4 py-3 text-center" role="status">
                    <p className="text-lg font-extrabold leading-snug [text-wrap:balance]">{chaseSentence(chaseTeam ?? "They", chase)}</p>
                    <p className="mt-0.5 text-sm font-semibold text-s4-lilac">{chaseRates(chase)}</p>
                  </div>
                )}
                {scorecard?.result_text && (
                  <div className="mx-1 mt-4 rounded-[18px] border border-s4-gold/40 bg-[linear-gradient(110deg,rgba(245,197,66,0.18),rgba(245,197,66,0.06))] px-4 py-3 text-center">
                    <p className="text-lg font-extrabold leading-snug text-s4-gold">🏆 {scorecard.result_text}</p>
                    {scorecard.toss_text && <p className="mt-1 text-[13px] text-s4-lilac">{scorecard.toss_text}</p>}
                  </div>
                )}
              </header>

              <Tabs value={tab} onValueChange={setTab} className="px-4">
                <TabsList className={auroraSwitchList}>
                  <TabsTrigger value="summary" className={auroraSwitchTrigger}>
                    Summary
                  </TabsTrigger>
                  {balls.length > 0 && (
                    <TabsTrigger value="live" className={auroraSwitchTrigger}>
                      Live
                    </TabsTrigger>
                  )}
                  <TabsTrigger value="scorecard" className={auroraSwitchTrigger}>
                    Scorecard
                  </TabsTrigger>
                  <TabsTrigger value="squads" className={auroraSwitchTrigger}>
                    Squads
                  </TabsTrigger>
                </TabsList>

                {/* Live: latest over and ball-by-ball commentary (Season 4 live scoring) */}
                {balls.length > 0 && (
                  <TabsContent value="live" className="mt-0">
                    <MatchCommentary balls={balls} />
                  </TabsContent>
                )}

                {/* Summary */}
                <TabsContent value="summary" className="mt-2">
                  {!loaded ? (
                    <Skeleton />
                  ) : scorecard ? (
                    <>
                      <SectionLabel>Top performers</SectionLabel>
                      <ul>
                        {performers.bat.map((b, i) => (
                          <PerfRow key={`b${i}`} icon="🏏" name={parseName(b.player_name).name} team={b.team} value={`${b.runs}`} sub={`(${b.balls})`} highlight={i === 0} onOpen={() => openPlayer(b.player_name, b.player_id)} />
                        ))}
                        {performers.bowl.map((b, i) => (
                          <PerfRow key={`w${i}`} icon="🎯" name={parseName(b.player_name).name} team={b.team} value={`${b.wickets}/${b.runs}`} sub={`(${b.overs} ov)`} onOpen={() => openPlayer(b.player_name, b.player_id)} />
                        ))}
                      </ul>
                      <button
                        type="button"
                        onClick={() => setTab("scorecard")}
                        className="mt-5 flex h-14 w-full items-center justify-center rounded-full bg-[linear-gradient(110deg,#2D55FF,#8A3FE0_55%,#E0234E)] text-[17px] font-extrabold shadow-[0_10px_30px_-12px_rgba(224,35,78,0.8)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      >
                        See full scorecard
                      </button>
                    </>
                  ) : (
                    <>
                      {isAdmin && (
                        <div className="mt-4 flex gap-2">
                          <Input placeholder="Paste CricHeroes match URL here..." value={scorerLink} onChange={(e) => setScorerLink(e.target.value)} className="h-12 flex-1 bg-s4-raised" />
                          <Button onClick={saveScorerLink} disabled={isSaving || scorerLink === savedScorerLink} className="h-12">
                            <Save className="mr-2 h-4 w-4" />
                            {isSaving ? "Saving..." : "Save"}
                          </Button>
                        </div>
                      )}
                      {savedScorerLink ? (
                        <div className="mt-4 space-y-3">
                          <div className="h-[60vh] w-full overflow-hidden rounded-2xl border border-white/15">
                            <iframe src={savedScorerLink} className="h-full w-full border-0" title={`Match ${matchNo} live score`} allow="fullscreen" />
                          </div>
                          {cricHeroesMatchId && (
                            <a href={generateMatchScorecardLink(cricHeroesMatchId)} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center justify-center gap-2 text-base font-semibold text-s4-sky underline">
                              <ExternalLink className="h-4 w-4" aria-hidden="true" />
                              Open Match {matchNo} on CricHeroes
                            </a>
                          )}
                        </div>
                      ) : (
                        <EmptyCard icon="🏏" title="Scores coming soon" text="The score will show here once this match starts." />
                      )}
                    </>
                  )}

                  {loaded && videoHighlightUrl && (
                    <>
                      <SectionLabel>Highlights</SectionLabel>
                      <div className="aspect-video w-full overflow-hidden rounded-2xl border border-white/15">
                        <iframe
                          src={youTubeEmbed(videoHighlightUrl)}
                          className="h-full w-full border-0"
                          title={`Match ${matchNo} highlights`}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      </div>
                    </>
                  )}
                  {loaded && scorecard && !videoHighlightUrl && (
                    <p className="mt-5 flex items-center justify-center gap-2 text-[15px] text-s4-lilac/70">
                      <Play className="h-4 w-4" aria-hidden="true" /> Video highlights will be added after the match
                    </p>
                  )}
                </TabsContent>

                {/* Scorecard */}
                <TabsContent value="scorecard" className="mt-3">
                  {!loaded ? (
                    <Skeleton />
                  ) : !scorecard ? (
                    <EmptyCard icon="📋" title="Scorecard coming soon" text="The full scorecard will show here after the match." />
                  ) : (
                    <Tabs value={innings} onValueChange={setInnings}>
                      <TabsList className={cn(auroraSwitchList, "bg-transparent")}>
                        {inningsList.map((inn, i) => (
                          <TabsTrigger key={inn.team} value={String(i)} title={inn.team} className={cn(auroraSwitchTrigger, "min-w-0 px-2 text-[15px] leading-tight sm:text-base")}>
                            <span className="line-clamp-2 break-words">{inn.team}</span>
                          </TabsTrigger>
                        ))}
                      </TabsList>
                      {inningsList.map((inn, i) => (
                        <TabsContent key={inn.team} value={String(i)} className="mt-2">
                          <InningsView
                            innings={inn}
                            onPlayer={openPlayer}
                            squad={squadFor(inn.team)}
                            finished={matchStatus === "completed"}
                            extrasDetail={extrasLine(inn)}
                          />
                        </TabsContent>
                      ))}
                    </Tabs>
                  )}
                </TabsContent>

                {/* Squads */}
                <TabsContent value="squads" className="mt-2">
                  {teamA === "TBD" || teamB === "TBD" ? (
                    <EmptyCard icon="👥" title="Squads coming soon" text="Squads will show here once both teams for this match are known." />
                  ) : (
                    <>
                      <SquadList title={teamA} squad={teamASquad} onPlayer={(p) => openPlayer(p.name, p.id)} />
                      <SquadList title={teamB} squad={teamBSquad} onPlayer={(p) => openPlayer(p.name, p.id)} />
                    </>
                  )}
                </TabsContent>
              </Tabs>

              {/* Sharing comes last (the scores come first), and only under Summary */}
              {share && tab === "summary" && (
                <section className="mx-4 mt-8 border-t border-white/10 pt-5" aria-label="Save full scorecard">
                  <p className="mb-3 text-base font-semibold text-s4-lilac">Save full scorecard</p>
                  <ScorecardSave picture={share.picture} fileName={share.fileName} text={share.text} />
                </section>
              )}
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      <PlayerProfileDialog player={selectedPlayer} open={playerOpen} onOpenChange={setPlayerOpen} />
    </>
  );
};

const TeamSide = ({ name, logo, score, overs, dim }: { name: string; logo?: string | null; score: string | null; overs?: string; dim: boolean }) => (
  <div className={cn("flex w-[44%] flex-col items-center", dim && "opacity-70")}>
    <span className="rounded-full bg-[linear-gradient(135deg,#2D55FF,#8A3FE0,#E0234E)] p-[3px]">
      <TeamLogo name={name} src={logo} size={68} className="ring-0" />
    </span>
    <span className="mt-2 text-[15px] font-extrabold leading-tight">{name}</span>
    {score && <span className="mt-1 font-score text-[30px] font-bold leading-none">{score}</span>}
    {score && overs && <span className="mt-1 text-[13px] text-s4-lilac">{overs} overs</span>}
  </div>
);

/** Players of this team who haven't batted yet (Cricbuzz-style "Yet to bat") */
const notBattedFor = (inn: Innings, squad: Player[]) => {
  const batted = new Set(inn.batting.map((b) => b.player_id).filter(Boolean));
  const battedNames = new Set(inn.batting.map((b) => norm(b.player_name)));
  return squad.filter((p) => !batted.has(p.id) && !battedNames.has(norm(p.name)));
};

const InningsView = ({
  innings: inn,
  onPlayer,
  squad,
  finished,
  extrasDetail,
}: {
  innings: Innings;
  onPlayer: (name: string, id?: string) => void;
  squad: Player[];
  finished: boolean;
  /** "wd 5, nb 2, b 1, lb 1" when the match was scored ball by ball */
  extrasDetail?: string;
}) => {
  const yetToBat = notBattedFor(inn, squad);
  return (
  <div>
    <div className="flex items-baseline justify-between px-1 pb-1 pt-3">
      <span className="text-base font-bold">{inn.team}</span>
      <span className="font-score text-xl font-bold">
        {inn.runs}/{inn.wickets} <span className="text-sm font-medium text-s4-lilac/70">({inn.overs} ov)</span>
      </span>
    </div>

    <table className="w-full">
      <thead>
        <tr className="text-xs font-bold text-s4-sky">
          <th className="py-2 pl-1 text-left">Batter</th>
          <th className="w-10 py-2 text-right">R</th>
          <th className="w-9 py-2 text-right">B</th>
          <th className="w-8 py-2 text-right">4s</th>
          <th className="w-8 py-2 pr-1 text-right">6s</th>
        </tr>
      </thead>
      <tbody>
        {inn.batting.map((b, i) => {
          const p = parseName(b.player_name);
          const how = (b.how_out ?? b.dismissal ?? "").trim();
          const notOut = how.toLowerCase().includes("not out");
          return (
            <tr key={i} className="border-t border-white/10 align-top">
              <td className="py-2.5 pl-1">
                <button type="button" onClick={() => onPlayer(b.player_name, b.player_id)} className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                  <span className="text-[15px] font-bold underline-offset-4 hover:underline"><OwnerName name={p.name} /></span>
                  {p.captain && <Tag className="bg-s4-gold/20 text-s4-gold">C</Tag>}
                  {p.keeper && <Tag className="bg-s4-sky/20 text-s4-sky">WK</Tag>}
                  <span className={cn("mt-0.5 block text-xs leading-snug", notOut ? "text-[#3DDC97]" : "text-s4-lilac/55")}>{how || "—"}</span>
                </button>
              </td>
              <td className="py-2.5 text-right font-score text-lg font-bold">
                {b.runs}
                {notOut ? "*" : ""}
              </td>
              <td className="py-2.5 text-right text-[15px] text-s4-lilac/80">{b.balls}</td>
              <td className="py-2.5 text-right text-[15px] text-s4-lilac/80">{b.fours}</td>
              <td className="py-2.5 pr-1 text-right text-[15px] text-s4-lilac/80">{b.sixes}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
    {inn.extras !== null && inn.extras !== undefined && String(inn.extras) !== "" && (
      <div className="flex items-baseline justify-between gap-3 border-t border-white/10 px-1 py-3 text-[15px]">
        <span className="text-s4-lilac/70">Extras</span>
        <span className="text-right">
          <span className="font-semibold">{inn.extras}</span>
          {extrasDetail && <span className="ml-1.5 text-s4-lilac/80">({extrasDetail})</span>}
        </span>
      </div>
    )}
    <div className="flex justify-between border-t border-white/10 px-1 py-3">
      <span className="font-extrabold">Total</span>
      <span className="font-score text-lg font-bold">
        {inn.runs}/{inn.wickets} <span className="text-sm font-medium text-s4-lilac/70">({inn.overs} ov)</span>
      </span>
    </div>

    {yetToBat.length > 0 && (
      <div className="border-t border-white/10 px-1 py-3">
        <p className="text-xs font-bold uppercase tracking-wide text-s4-sky">{finished ? "Did not bat" : "Yet to bat"}</p>
        <p className="mt-1.5 text-[15px] leading-relaxed">
          {yetToBat.map((p, i) => (
            <span key={p.id}>
              <button type="button" onClick={() => onPlayer(p.name, p.id)} className="font-semibold underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                <OwnerName name={p.name} />
              </button>
              {i < yetToBat.length - 1 ? <span className="text-s4-lilac/50">, </span> : null}
            </span>
          ))}
        </p>
      </div>
    )}

    {inn.bowling.length > 0 && (
      <table className="mt-4 w-full">
        <thead>
          <tr className="text-xs font-bold text-s4-sky">
            <th className="py-2 pl-1 text-left">Bowler</th>
            <th className="w-9 py-2 text-right">O</th>
            <th className="w-9 py-2 text-right">R</th>
            <th className="w-9 py-2 text-right">W</th>
            <th className="w-12 py-2 pr-1 text-right">Econ</th>
          </tr>
        </thead>
        <tbody>
          {inn.bowling.map((w, i) => (
            <tr key={i} className="border-t border-white/10">
              <td className="py-3 pl-1">
                <button type="button" onClick={() => onPlayer(w.player_name, w.player_id)} className="text-left text-[15px] font-bold underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                  <OwnerName name={parseName(w.player_name).name} />
                </button>
              </td>
              <td className="py-3 text-right text-[15px] text-s4-lilac/80">{w.overs}</td>
              <td className="py-3 text-right text-[15px] text-s4-lilac/80">{w.runs}</td>
              <td className="py-3 text-right font-score text-lg font-bold">
                {w.wickets > 0 ? (
                  <span className="inline-flex items-center gap-1 text-s4-wicket" aria-label={`${w.wickets} wickets`}>
                    <CircleDot className="h-3 w-3" aria-hidden="true" />
                    {w.wickets}
                  </span>
                ) : (
                  0
                )}
              </td>
              <td className="py-3 pr-1 text-right text-[15px] text-s4-lilac/80">{Number(w.economy ?? 0).toFixed(1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    )}
    <p className="px-1 pt-4 text-center text-[13px] text-s4-lilac/60">Tap a name to see that player's stats</p>
  </div>
  );
};

const Tag = ({ children, className }: { children: React.ReactNode; className: string }) => (
  <span className={cn("ml-1.5 inline-block rounded-md px-1.5 py-px align-middle text-[11px] font-extrabold", className)}>{children}</span>
);

const PerfRow = ({ icon, name, team, value, sub, highlight, onOpen }: { icon: string; name: string; team: string; value: string; sub: string; highlight?: boolean; onOpen: () => void }) => (
  <li>
    <button type="button" onClick={onOpen} className="flex min-h-[64px] w-full items-center gap-3 border-b border-white/10 px-1 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
      <span className="text-xl" aria-hidden="true">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] font-bold leading-snug">{name}</span>
        <span className="block text-[13px] text-s4-lilac/65">{team}</span>
      </span>
      <span className="shrink-0 text-right">
        <span className={cn("font-score text-xl font-bold", highlight && "text-s4-sky")}>{value}</span>{" "}
        <span className="text-[14px] text-s4-lilac/60">{sub}</span>
      </span>
    </button>
  </li>
);

const SquadList = ({ title, squad, onPlayer }: { title: string; squad: Player[]; onPlayer: (p: Player) => void }) => {
  const order = (p: Player) => (p.role === "Captain" ? 0 : p.role === "Vice-Captain" ? 1 : 2);
  const sorted = [...squad].sort((a, b) => order(a) - order(b));
  const profiles = usePeopleProfiles();
  return (
    <section>
      <SectionLabel>{title}</SectionLabel>
      {sorted.length === 0 ? (
        <p className="px-1 py-2 text-base text-s4-lilac/70">Squad to be announced</p>
      ) : (
        <ul>
          {sorted.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => onPlayer(p)} className="flex min-h-[56px] w-full items-center gap-3 border-b border-white/10 px-1 py-2.5 text-left text-[17px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                <PlayerAvatar
                  name={p.name}
                  photoUrl={profiles.data?.get(p.id)?.photo_url}
                  className="h-10 w-10 bg-[linear-gradient(135deg,rgba(45,85,255,0.35),rgba(138,63,224,0.35))]"
                  textClassName="text-sm font-extrabold text-s4-lilac"
                />
                <span className="min-w-0 flex-1"><OwnerName name={p.name} /></span>
                {p.role === "Captain" && <Tag className="bg-s4-gold/20 text-s4-gold">C</Tag>}
                {p.role === "Vice-Captain" && <Tag className="bg-s4-violet/25 text-s4-lilac">VC</Tag>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <h3 className="px-1 pb-1 pt-5 font-display text-[13px] font-bold uppercase tracking-[0.12em] text-s4-sky">{children}</h3>
);

const EmptyCard = ({ icon, title, text }: { icon: string; title: string; text: string }) => (
  <div className="mt-5 rounded-[22px] border border-transparent px-6 py-8 text-center [background:linear-gradient(#131038,#131038)_padding-box,linear-gradient(120deg,rgba(45,85,255,0.7),rgba(138,63,224,0.5),rgba(224,35,78,0.7))_border-box]">
    <div className="text-[44px]" aria-hidden="true">
      {icon}
    </div>
    <p className="mt-2 font-display text-[22px] font-extrabold">{title}</p>
    <p className="mt-2 text-base leading-relaxed text-s4-lilac">{text}</p>
  </div>
);

const Skeleton = () => (
  <div className="mt-4 space-y-3" aria-hidden="true">
    <div className="h-16 animate-pulse rounded-2xl bg-s4-card" />
    <div className="h-16 animate-pulse rounded-2xl bg-s4-card" />
  </div>
);
