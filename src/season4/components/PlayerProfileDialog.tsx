import { useEffect, useMemo, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, History, Instagram, MapPin } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/season4/components/ui/tabs";
import { auroraSwitchList, auroraSwitchTrigger } from "@/season4/components/s4/AuroraHeader";
import { supabase } from "@/season4/data/client";
import { supabase as database } from "@/integrations/supabase/client";
import { getMatchPhase } from "@/season4/lib/matchUtils";
import { cn } from "@/lib/utils";
import { ShareSave } from "@/season4/components/s4/ShareSave";
import { PlayerAvatar } from "@/season4/components/s4/PlayerAvatar";
import { usePeopleProfiles } from "@/season4/data/profiles";
import { instagramHandle } from "@/season4/lib/profile";
import { OwnerBadge } from "@/season4/components/s4/OwnerBadge";
import { isOwner } from "@/season4/lib/owner";
import { useScoreUpdates } from "@/season4/data/useScoreUpdates";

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
  /** Season 4 players who also played Season 3 */
  s3_player_id?: string | null;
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
  season: 3 | 4;
  matchNo: number;
  opponent: string;
  runs: number;
  balls: number;
  notOut: boolean;
}

interface BowlGame {
  season: 3 | 4;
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

const fmt = (v: number | null | undefined, digits = 2) =>
  v === null || v === undefined || Number.isNaN(Number(v)) ? "–" : Number(v).toFixed(digits);

/** One player's innings and bowling spells, read from a season's match scorecards. */
const gamesFrom = (scorecards: Scorecard[], who: { id: string; name: string; team: string }, season: 3 | 4) => {
  const bat: BatGame[] = [];
  const bowl: BowlGame[] = [];
  const me = normalise(who.name);
  const meWords = me.split(" ");
  // Scorecards often drop the middle name ("Madhur Saoji" for "Madhur Rajendra Saoji"),
  // so first + last name also counts, but only in matches the player's own team played.
  const isMe = (e: { player_id?: string; player_name: string }, ownMatch: boolean) => {
    if (e.player_id) return e.player_id === who.id;
    const n = normalise(e.player_name ?? "");
    if (n === me) return true;
    if (!ownMatch || meWords.length < 2) return false;
    const w = n.split(" ");
    return w.length >= 2 && w[0] === meWords[0] && w[w.length - 1] === meWords[meWords.length - 1];
  };

  const myTeam = normalise(who.team);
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
        bat.push({ season, matchNo: sc.match_no, opponent: other(s.opp), runs: Number(b.runs) || 0, balls: Number(b.balls) || 0, notOut: how.includes("not out") });
      }
      const w = (s.bowl ?? []).find((e) => isMe(e, ownMatch));
      if (w) {
        bowl.push({ season, matchNo: sc.match_no, opponent: other(s.opp), wickets: Number(w.wickets) || 0, runs: Number(w.runs) || 0, overs: String(w.overs ?? "") });
      }
    }
  }
  return { batting: bat, bowling: bowl };
};

/**
 * Player page: opens full screen with a big Back button and an aurora header. One strip shows
 * Matches, Runs and Wickets; then a Batting / Bowling switch, each with its season figures and
 * the player's match-by-match performances, read from the match scorecards.
 */
export const PlayerProfileDialog = ({ player: openedPlayer, open, onOpenChange }: PlayerProfileDialogProps) => {
  // While the page is open, the player's totals and match-by-match figures follow the live score
  const [fresh, setFresh] = useState<PlayerProfile | null>(null);
  const player = fresh && fresh.id === openedPlayer?.id ? fresh : openedPlayer;
  useEffect(() => setFresh(null), [openedPlayer]);
  const [scorecards, setScorecards] = useState<Scorecard[] | null>(null);
  const [tab, setTab] = useState("batting");
  const [season, setSeason] = useState<"all" | "4" | "3">("all");
  const [s3, setS3] = useState<{ player: PlayerProfile; scorecards: Scorecard[] } | null>(null);
  const profiles = usePeopleProfiles();
  const s3Id = player?.s3_player_id ?? null;

  // Returning players: their Season 3 record carries on into Season 4 (read only)
  useEffect(() => {
    setS3(null);
    setSeason("all");
    if (!open || !s3Id) return;
    let cancelled = false;
    Promise.all([
      database.from("players").select("*, teams(name, logo_url)").eq("id", s3Id).maybeSingle(),
      database.from("match_scorecards").select("match_no, team_a_name, team_b_name, team_a_batting, team_b_batting, team_a_bowling, team_b_bowling").order("match_no", { ascending: true }),
    ]).then(([p, sc]) => {
      if (!cancelled && p.data) setS3({ player: p.data as unknown as PlayerProfile, scorecards: (sc.data ?? []) as unknown as Scorecard[] });
    });
    return () => {
      cancelled = true;
    };
  }, [open, s3Id]);
  const playerId = player?.id;

  useScoreUpdates(() => {
    if (!open || !playerId) return;
    Promise.all([
      supabase.from("players").select("*, teams(name, logo_url)").eq("id", playerId).maybeSingle(),
      supabase
        .from("match_scorecards")
        .select("match_no, team_a_name, team_b_name, team_a_batting, team_b_batting, team_a_bowling, team_b_bowling")
        .order("match_no", { ascending: true }),
    ]).then(([p, sc]) => {
      if (p.data) setFresh({ ...(openedPlayer ?? {}), ...(p.data as unknown as PlayerProfile) });
      if (sc.data) setScorecards(sc.data as unknown as Scorecard[]);
    });
  });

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
    if (!player || !scorecards) return { batting: [] as BatGame[], bowling: [] as BowlGame[] };
    const s4 = gamesFrom(scorecards, { id: player.id, name: player.name, team: player.teams?.name ?? "" }, 4);
    if (!s3) return s4;
    const old = gamesFrom(s3.scorecards, { id: s3.player.id, name: s3.player.name, team: s3.player.teams?.name ?? "" }, 3);
    return { batting: [...s4.batting, ...old.batting], bowling: [...s4.bowling, ...old.bowling] };
  }, [player, scorecards, s3]);

  if (!player) return null;

  const fig = figuresFor(season, player, s3?.player ?? null);
  const shownBat = batting.filter((g) => season === "all" || String(g.season) === season);
  const shownBowl = bowling.filter((g) => season === "all" || String(g.season) === season);
  // Overs and runs given, added up from the match-by-match bowling ("1.3" overs = 9 balls)
  const ballsOf = (o: string) => {
    const [ov, b] = String(o || "0").split(".");
    return (Number(ov) || 0) * 6 + (Number(b) || 0);
  };
  const totalBalls = shownBowl.reduce((n, g) => n + ballsOf(g.overs), 0);
  const bowlOvers = `${Math.floor(totalBalls / 6)}${totalBalls % 6 ? `.${totalBalls % 6}` : ""}`;
  const bowlRunsGiven = shownBowl.reduce((n, g) => n + g.runs, 0);

  const bestBat = shownBat.reduce<BatGame | null>((best, g) => (!best || g.runs > best.runs ? g : best), null);
  const bestBowl = shownBowl.reduce<BowlGame | null>(
    (best, g) => (!best || g.wickets > best.wickets || (g.wickets === best.wickets && g.runs < best.runs) ? g : best),
    null,
  );
  const profile = profiles.data?.get(player.id);
  const insta = instagramHandle(profile?.instagram_url);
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
                <PlayerAvatar
                  name={player.name}
                  photoUrl={profile?.photo_url}
                  className="h-[104px] w-[104px] bg-[#17143D]"
                  textClassName="font-display text-[36px] font-extrabold text-s4-lilac"
                />
              </span>
              <DialogPrimitive.Title className="mt-3 font-display text-[30px] font-extrabold leading-tight">{player.name}</DialogPrimitive.Title>
              {isOwner(player.name) && <OwnerBadge size="md" className="mt-2" />}
              {profile?.nickname && <p className="mt-0.5 text-base font-medium italic text-s4-sky">"{profile.nickname}"</p>}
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

            {/* Details from the players' form; each row only when it was filled in */}
            {(profile?.city || profile?.s3_team_name || insta) && (
              <div className="mx-auto mb-4 w-[calc(100%-2rem)] max-w-md divide-y divide-white/[0.07] overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
                {profile?.city && <DetailRow icon={<MapPin size={16} />} label="City" value={profile.city} />}
                {profile?.s3_team_name && <DetailRow icon={<History size={16} />} label="Season 3 team" value={profile.s3_team_name} />}
                {insta && profile?.instagram_url && (
                  <a
                    href={profile.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
                  >
                    <DetailRow icon={<Instagram size={16} />} label="Instagram" value={insta} link />
                  </a>
                )}
              </div>
            )}

            {/* Season 3 + Season 4 for returning players */}
            {s3 && (
              <div className="mx-4 mb-3">
                <p className="mb-1.5 text-center text-sm text-s4-lilac">Played in Season 3 and Season 4</p>
                <Tabs value={season} onValueChange={(v) => setSeason(v as typeof season)}>
                  <TabsList className={auroraSwitchList}>
                    <TabsTrigger value="all" className={auroraSwitchTrigger}>Both seasons</TabsTrigger>
                    <TabsTrigger value="4" className={auroraSwitchTrigger}>Season 4</TabsTrigger>
                    <TabsTrigger value="3" className={auroraSwitchTrigger}>Season 3</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
            )}

            {/* Matches / Runs / Wickets */}
            <div className="mx-4 flex overflow-hidden rounded-[18px] border border-transparent [background:linear-gradient(#131038,#131038)_padding-box,linear-gradient(120deg,rgba(45,85,255,0.7),rgba(138,63,224,0.5),rgba(224,35,78,0.7))_border-box]">
              {tab === "bowling" ? (
                <>
                  {/* Bowling: what they bowled, not their batting runs */}
                  <StripItem value={bowlOvers} label="Overs" />
                  <StripItem value={bowlRunsGiven} label="Runs given" className="text-s4-sky" />
                  <StripItem value={fig.wickets} label="Wickets" className="text-[#FF9AAE]" />
                </>
              ) : (
                <>
                  <StripItem value={fig.matches} label="Matches" />
                  <StripItem value={fig.runs} label="Runs" className="text-s4-sky" />
                  <StripItem value={fig.wickets} label="Wickets" className="text-[#FF9AAE]" />
                </>
              )}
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
                <StatRow label="Average" value={fmt(fig.batAvg)} />
                <StatRow label="Strike rate" value={fmt(fig.sr)} />
                <SectionLabel>Match by match</SectionLabel>
                {scorecards === null ? (
                  <RowsSkeleton />
                ) : shownBat.length === 0 ? (
                  <EmptyNote>Innings will show here after this player bats in a match.</EmptyNote>
                ) : (
                  <ul>
                    {shownBat.map((g) => (
                      <GameRow
                        key={`bat-${g.season}-${g.matchNo}`}
                        game={g}
                        showSeason={!!s3}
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
                <StatRow label="Average" value={fmt(fig.bowlAvg)} />
                <StatRow label="Economy" value={fmt(fig.econ)} />
                <SectionLabel>Match by match</SectionLabel>
                {scorecards === null ? (
                  <RowsSkeleton />
                ) : shownBowl.length === 0 ? (
                  <EmptyNote>Bowling figures will show here after this player bowls in a match.</EmptyNote>
                ) : (
                  <ul>
                    {shownBowl.map((g) => (
                      <GameRow
                        key={`bowl-${g.season}-${g.matchNo}`}
                        game={g}
                        showSeason={!!s3}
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

            {/* Sharing comes last: the figures come first */}
            <section className="mt-8 border-t border-white/10 pt-5" aria-label="Share this player">
              <p className="mx-4 mb-3 text-base font-semibold text-s4-lilac">Share these figures</p>
              {(() => {
                const seasonLabel = !s3 || season === "4" ? "Season 4" : season === "3" ? "Season 3" : "Seasons 3 + 4";
                const best = bestBat && bestBat.runs > 0 ? `${bestBat.runs}${bestBat.notOut ? "*" : ""}` : null;
                const lines = [
                  `🏏 ${player.name}${player.teams?.name ? ` (${player.teams.name})` : ""} · LBPL ${seasonLabel}`,
                  `Matches ${fig.matches} · Runs ${fig.runs} · Wickets ${fig.wickets}`,
                  best ? `Best score ${best}` : null,
                ].filter(Boolean);
                return (
                  <ShareSave
                    className="mx-4"
                    text={lines.join("\n")}
                    card={{
                      kicker: `LBPL ${seasonLabel}`,
                      title: player.name,
                      subtitle: [player.teams?.name, tag].filter(Boolean).join(" · ") || undefined,
                      rows: [
                        { label: "Matches", value: String(fig.matches) },
                        { label: "Runs", value: String(fig.runs), note: fig.sr ? `Strike rate ${fig.sr.toFixed(1)}` : undefined },
                        { label: "Wickets", value: String(fig.wickets), note: fig.econ ? `Economy ${fig.econ.toFixed(2)}` : undefined },
                        ...(best ? [{ label: "Best score", value: best }] : []),
                      ],
                    }}
                  />
                );
              })()}
            </section>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};

/**
 * Season figures. "Both seasons" adds the two seasons together; averages and rates are
 * worked back to runs, outs, balls and overs first so they combine correctly.
 */
const figuresFor = (season: "all" | "4" | "3", s4: PlayerProfile, s3: PlayerProfile | null) => {
  const one = (p: PlayerProfile) => ({
    matches: p.matches_played ?? 0, runs: p.runs_scored ?? 0, wickets: p.wickets_taken ?? 0,
    batAvg: p.batting_average ?? null, sr: p.strike_rate ?? null, bowlAvg: p.bowling_average ?? null, econ: p.economy_rate ?? null,
  });
  if (!s3 || season === "4") return one(s4);
  if (season === "3") return one(s3);
  const a = one(s4), b = one(s3);
  const outs = (x: typeof a) => (x.batAvg ? x.runs / x.batAvg : 0);
  const balls = (x: typeof a) => (x.sr ? (x.runs / x.sr) * 100 : 0);
  const conceded = (x: typeof a) => (x.bowlAvg && x.wickets ? x.bowlAvg * x.wickets : 0);
  const overs = (x: typeof a) => (x.econ && conceded(x) ? conceded(x) / x.econ : 0);
  const runs = a.runs + b.runs, wickets = a.wickets + b.wickets;
  const o = outs(a) + outs(b), bl = balls(a) + balls(b), c = conceded(a) + conceded(b), ov = overs(a) + overs(b);
  return {
    matches: a.matches + b.matches, runs, wickets,
    batAvg: o > 0 ? runs / o : null,
    sr: bl > 0 ? (runs / bl) * 100 : null,
    bowlAvg: wickets > 0 && c > 0 ? c / wickets : null,
    econ: ov > 0 ? c / ov : null,
  };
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
  showSeason,
  value,
  sub,
  best,
  bestClass,
}: {
  game: { season: 3 | 4; matchNo: number; opponent: string };
  showSeason?: boolean;
  value: string;
  sub: string;
  best: boolean;
  bestClass: string;
}) => {
  // Match stages are numbered the same way in both seasons
  const phase = getMatchPhase(game.matchNo);
  return (
    <li className="flex items-center justify-between gap-3 border-b border-white/10 px-1 py-3">
      <div className="min-w-0">
        <div className="text-base font-bold leading-snug">vs {game.opponent}</div>
        <div className="text-[13px] text-s4-lilac/60">
          {showSeason ? `Season ${game.season} · ` : ""}Match {game.matchNo}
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

const DetailRow = ({ icon, label, value, link }: { icon: React.ReactNode; label: string; value: string; link?: boolean }) => (
  <div className="flex min-h-12 items-center gap-2.5 px-4 py-2">
    <span className="shrink-0 text-s4-sky" aria-hidden="true">
      {icon}
    </span>
    <span className="flex-1 text-[15px] text-s4-lilac/80">{label}</span>
    <span className={cn("min-w-0 truncate text-right text-base font-semibold", link ? "text-s4-sky" : "text-white")}>{value}</span>
    {link && <ChevronRight size={16} className="-mr-1 shrink-0 text-s4-lilac/50" aria-hidden="true" />}
  </div>
);
