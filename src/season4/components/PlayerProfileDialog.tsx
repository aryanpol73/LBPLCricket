import { useEffect, useMemo, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ChevronLeft } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/season4/components/ui/tabs";
import { auroraSwitchList, auroraSwitchTrigger } from "@/season4/components/s4/AuroraHeader";
import { supabase } from "@/season4/data/client";
import { getMatchPhase } from "@/season4/lib/matchUtils";
import { cn } from "@/lib/utils";

interface PlayerProfile {
  id: string;
  name: string;
  role: string;
  team_id: string;
  age?: number;
  matches_played: number;
  runs_scored: number;
  wickets_taken: number;
  batting_average: number;
  strike_rate: number;
  bowling_average: number;
  economy_rate: number;
  catches: number;
  stumpings: number;
  teams: {
    name: string;
    logo_url: string;
  };
}

interface PlayerProfileDialogProps {
  player: PlayerProfile | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface BattingEntry {
  player_name: string;
  player_id?: string;
  runs: number;
  balls: number;
  dismissal?: string | null;
  how_out?: string | null;
}

interface BowlingEntry {
  player_name: string;
  player_id?: string;
  overs: string;
  runs: number;
  wickets: number;
}

interface Scorecard {
  match_no: number;
  team_a_name: string;
  team_b_name: string;
  team_a_batting: BattingEntry[] | null;
  team_b_batting: BattingEntry[] | null;
  team_a_bowling: BowlingEntry[] | null;
  team_b_bowling: BowlingEntry[] | null;
}

interface BatGame {
  matchNo: number;
  opponent: string;
  runs: number;
  balls: number;
  notOut: boolean;
}

interface BowlGame {
  matchNo: number;
  opponent: string;
  wickets: number;
  runs: number;
  overs: string;
}

/** "Sarvesh Saraf (c & wk)" / "†Sarvesh  Saraf" -> "sarvesh saraf" */
const normalise = (name: string) =>
  name
    .replace(/\(.*?\)/g, "")
    .replace(/[†*]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

const fmt = (v: number | null | undefined, digits = 2) =>
  v === null || v === undefined || Number.isNaN(Number(v)) ? "–" : Number(v).toFixed(digits);

/**
 * Player page: opens full screen with a big Back button and an aurora header. One strip shows
 * Matches, Runs and Wickets; then a Batting / Bowling switch, each with its season figures and
 * the player's match-by-match performances, read from the match scorecards.
 */
export const PlayerProfileDialog = ({ player, open, onOpenChange }: PlayerProfileDialogProps) => {
  const [scorecards, setScorecards] = useState<Scorecard[] | null>(null);
  const [tab, setTab] = useState("batting");
  const playerId = player?.id;

  useEffect(() => {
    if (!open || !playerId) return;
    setTab("batting");
    setScorecards(null);
    let cancelled = false;
    supabase
      .from("match_scorecards")
      .select("match_no, team_a_name, team_b_name, team_a_batting, team_b_batting, team_a_bowling, team_b_bowling")
      .order("match_no", { ascending: true })
      .then(({ data }) => {
        if (!cancelled) setScorecards((data ?? []) as unknown as Scorecard[]);
      });
    return () => {
      cancelled = true;
    };
  }, [open, playerId]);

  const { batting, bowling } = useMemo(() => {
    const bat: BatGame[] = [];
    const bowl: BowlGame[] = [];
    if (!player || !scorecards) return { batting: bat, bowling: bowl };
    const me = normalise(player.name);
    const meWords = me.split(" ");
    // Scorecards often drop the middle name ("Madhur Saoji" for "Madhur Rajendra Saoji"),
    // so first + last name also counts, but only in matches the player's own team played.
    const isMe = (e: { player_id?: string; player_name: string }, ownMatch: boolean) => {
      if (e.player_id) return e.player_id === player.id;
      const n = normalise(e.player_name ?? "");
      if (n === me) return true;
      if (!ownMatch || meWords.length < 2) return false;
      const w = n.split(" ");
      return w.length >= 2 && w[0] === meWords[0] && w[w.length - 1] === meWords[meWords.length - 1];
    };

    const myTeam = normalise(player.teams?.name ?? "");
    for (const sc of scorecards) {
      // Bowling lists are not always stored on the same side in every scorecard, so the
      // opponent is whichever team is not the player's own; the side is only a fallback.
      const other = (fallback: string) =>
        myTeam && normalise(sc.team_a_name) === myTeam
          ? sc.team_b_name
          : myTeam && normalise(sc.team_b_name) === myTeam
            ? sc.team_a_name
            : fallback;
      const ownMatch = !myTeam || normalise(sc.team_a_name) === myTeam || normalise(sc.team_b_name) === myTeam;
      const sides = [
        { bat: sc.team_a_batting, bowl: sc.team_a_bowling, opp: sc.team_b_name },
        { bat: sc.team_b_batting, bowl: sc.team_b_bowling, opp: sc.team_a_name },
      ];
      for (const s of sides) {
        const b = (s.bat ?? []).find((e) => isMe(e, ownMatch));
        if (b) {
          const how = (b.how_out ?? b.dismissal ?? "").toLowerCase();
          bat.push({ matchNo: sc.match_no, opponent: other(s.opp), runs: Number(b.runs) || 0, balls: Number(b.balls) || 0, notOut: how.includes("not out") });
        }
        const w = (s.bowl ?? []).find((e) => isMe(e, ownMatch));
        if (w) {
          bowl.push({ matchNo: sc.match_no, opponent: other(s.opp), wickets: Number(w.wickets) || 0, runs: Number(w.runs) || 0, overs: String(w.overs ?? "") });
        }
      }
    }
    return { batting: bat, bowling: bowl };
  }, [player, scorecards]);

  if (!player) return null;

  const bestBat = batting.reduce<BatGame | null>((best, g) => (!best || g.runs > best.runs ? g : best), null);
  const bestBowl = bowling.reduce<BowlGame | null>(
    (best, g) => (!best || g.wickets > best.wickets || (g.wickets === best.wickets && g.runs < best.runs) ? g : best),
    null,
  );
  const tag = player.role === "Captain" || player.role === "Vice-Captain" ? player.role : null;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-s4-ground text-white s4-page-glow data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:slide-in-from-bottom-8 data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 duration-300"
        >
          <div className="mx-auto max-w-3xl pb-[calc(env(safe-area-inset-bottom)+32px)]">
            <div className="sticky top-0 z-10 s4-aurora-bar px-4 pb-2 pt-[calc(env(safe-area-inset-top)+14px)]">
              <DialogPrimitive.Close className="inline-flex h-12 items-center gap-1 rounded-full border border-white/25 bg-[#0D0B2A]/60 pl-3 pr-5 text-base font-bold backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                <ChevronLeft size={22} aria-hidden="true" />
                Back
              </DialogPrimitive.Close>
            </div>

            {/* Photo circle, name, team, role */}
            <header className="px-4 pb-5 text-center">
              <span className="inline-block rounded-full bg-[linear-gradient(135deg,#2D55FF,#8A3FE0,#E0234E)] p-[3px] shadow-[0_0_30px_-6px_rgba(138,63,224,0.8)]">
                <span className="flex h-[104px] w-[104px] items-center justify-center rounded-full bg-[#17143D] font-display text-[36px] font-extrabold text-s4-lilac" aria-hidden="true">
                  {initials(player.name)}
                </span>
              </span>
              <DialogPrimitive.Title className="mt-3 font-display text-[30px] font-extrabold leading-tight">{player.name}</DialogPrimitive.Title>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                {player.teams?.logo_url && (
                  <img src={player.teams.logo_url} alt="" width={26} height={26} className="h-[26px] w-[26px] rounded-full object-cover" />
                )}
                {player.teams?.name && <span className="text-base text-s4-lilac">{player.teams.name}</span>}
                {tag && (
                  <span className={cn("rounded-lg px-2 py-0.5 text-[13px] font-extrabold", tag === "Captain" ? "bg-s4-gold/20 text-s4-gold" : "bg-s4-violet/25 text-s4-lilac")}>
                    {tag}
                  </span>
                )}
              </div>
            </header>

            {/* Matches / Runs / Wickets */}
            <div className="mx-4 flex overflow-hidden rounded-[18px] border border-transparent [background:linear-gradient(#131038,#131038)_padding-box,linear-gradient(120deg,rgba(45,85,255,0.7),rgba(138,63,224,0.5),rgba(224,35,78,0.7))_border-box]">
              <StripItem value={player.matches_played ?? 0} label="Matches" />
              <StripItem value={player.runs_scored ?? 0} label="Runs" className="text-s4-sky" />
              <StripItem value={player.wickets_taken ?? 0} label="Wickets" className="text-[#FF9AAE]" />
            </div>

            <Tabs value={tab} onValueChange={setTab} className="mt-4 px-4">
              <TabsList className={auroraSwitchList}>
                <TabsTrigger value="batting" className={auroraSwitchTrigger}>
                  🏏 Batting
                </TabsTrigger>
                <TabsTrigger value="bowling" className={auroraSwitchTrigger}>
                  🎯 Bowling
                </TabsTrigger>
              </TabsList>

              <TabsContent value="batting" className="mt-2">
                <StatRow label="Average" value={fmt(player.batting_average)} />
                <StatRow label="Strike rate" value={fmt(player.strike_rate)} />
                <SectionLabel>Match by match</SectionLabel>
                {scorecards === null ? (
                  <RowsSkeleton />
                ) : batting.length === 0 ? (
                  <EmptyNote>Innings will show here after this player bats in a match.</EmptyNote>
                ) : (
                  <ul>
                    {batting.map((g) => (
                      <GameRow
                        key={`bat-${g.matchNo}`}
                        game={g}
                        value={`${g.runs}${g.notOut ? "*" : ""}`}
                        sub={`(${g.balls})`}
                        best={g === bestBat && g.runs > 0}
                        bestClass="text-s4-sky"
                      />
                    ))}
                  </ul>
                )}
              </TabsContent>

              <TabsContent value="bowling" className="mt-2">
                <StatRow label="Average" value={fmt(player.bowling_average)} />
                <StatRow label="Economy" value={fmt(player.economy_rate)} />
                <SectionLabel>Match by match</SectionLabel>
                {scorecards === null ? (
                  <RowsSkeleton />
                ) : bowling.length === 0 ? (
                  <EmptyNote>Bowling figures will show here after this player bowls in a match.</EmptyNote>
                ) : (
                  <ul>
                    {bowling.map((g) => (
                      <GameRow
                        key={`bowl-${g.matchNo}`}
                        game={g}
                        value={`${g.wickets}/${g.runs}`}
                        sub={g.overs ? `(${g.overs} ov)` : ""}
                        best={g === bestBowl && g.wickets > 0}
                        bestClass="text-[#FF9AAE]"
                      />
                    ))}
                  </ul>
                )}
              </TabsContent>
            </Tabs>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};

const StripItem = ({ value, label, className }: { value: number | string; label: string; className?: string }) => (
  <div className="flex-1 border-white/10 px-1 py-3.5 text-center [&+&]:border-l">
    <div className={cn("font-score text-[28px] font-bold leading-tight", className)}>{value}</div>
    <div className="mt-0.5 text-[13px] text-s4-lilac">{label}</div>
  </div>
);

const StatRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-center justify-between border-b border-white/10 px-1 py-3.5 text-base">
    <span>{label}</span>
    <span className="font-score text-lg font-bold">{value}</span>
  </div>
);

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <h3 className="px-1 pb-1 pt-6 font-display text-[13px] font-bold uppercase tracking-[0.12em] text-s4-sky">{children}</h3>
);

const GameRow = ({
  game,
  value,
  sub,
  best,
  bestClass,
}: {
  game: { matchNo: number; opponent: string };
  value: string;
  sub: string;
  best: boolean;
  bestClass: string;
}) => {
  const phase = getMatchPhase(game.matchNo);
  return (
    <li className="flex items-center justify-between gap-3 border-b border-white/10 px-1 py-3">
      <div className="min-w-0">
        <div className="text-base font-bold leading-snug">vs {game.opponent}</div>
        <div className="text-[13px] text-s4-lilac/60">
          Match {game.matchNo}
          {phase ? ` · ${phase}` : ""}
        </div>
      </div>
      <div className="shrink-0 text-right">
        <span className={cn("font-score text-lg font-bold", best && bestClass)}>{value}</span>{" "}
        <span className="text-[15px] text-s4-lilac/60">{sub}</span>
      </div>
    </li>
  );
};

const RowsSkeleton = () => (
  <div className="mt-2 space-y-2" aria-hidden="true">
    <div className="h-12 animate-pulse rounded-xl bg-s4-card" />
    <div className="h-12 animate-pulse rounded-xl bg-s4-card" />
  </div>
);

const EmptyNote = ({ children }: { children: React.ReactNode }) => (
  <p className="px-1 py-4 text-base leading-relaxed text-s4-lilac/80">{children}</p>
);
