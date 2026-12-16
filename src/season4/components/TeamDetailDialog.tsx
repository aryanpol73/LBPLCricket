import { useEffect, useMemo, useState, type CSSProperties } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/season4/components/ui/tabs";
import { PlayerProfileDialog } from "@/season4/components/PlayerProfileDialog";
import { MatchDetailDialog } from "@/season4/components/MatchDetailDialog";
import { TeamLogo } from "@/season4/components/s4/TeamLogo";
import { auroraSwitchList, auroraSwitchTrigger } from "@/season4/components/s4/AuroraHeader";
import { supabase } from "@/season4/data/client";
import { SEASON } from "@/season4/config/season";
import { getMatchPhase, getMatchStyle, getMatchTime } from "@/season4/lib/matchUtils";
import { cn } from "@/lib/utils";

interface Player {
  id: string;
  name: string;
  role: string;
  age?: number;
  is_key_player: boolean;
}

interface Team {
  id: string;
  name: string;
  logo_url?: string;
  home_city?: string;
  fun_fact?: string;
  players: Player[];
}

interface TeamDetailDialogProps {
  team: Team | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface Match {
  id: string;
  match_no: number | null;
  match_date: string;
  team_a_id: string | null;
  team_b_id: string | null;
  team_a_score: string | null;
  team_b_score: string | null;
  status: string | null;
  winner_id: string | null;
}

interface TeamLite {
  id: string;
  name: string;
  logo_url: string | null;
}

const TZ = "Asia/Kolkata";
const dayKey = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
const dayLabel = (iso: string) => {
  const d = new Date(iso);
  const weekday = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "short" }).format(d);
  const rest = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "numeric", month: "short" }).format(d);
  return `${weekday} ${rest}`;
};

/** Season 3 stage colours (league blue, Round 2 purple, semis orange, final gold), as on the Matches page. */
const stageStyle = (matchNo: number | null): { style: CSSProperties; dark: boolean } => {
  const n = matchNo ?? 0;
  const { border, ...rest } = getMatchStyle(n >= 1 && n <= 33 ? n : 1);
  const borderColor = typeof border === "string" ? border.split(" ").pop() : undefined;
  return { style: { ...rest, borderColor }, dark: n === 33 };
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

/**
 * Team page: opens full screen over the app with a big Back button, an aurora header with the
 * team crest, and two tabs. Squad lists the captain and vice-captain first, then the players.
 * Matches lists this team's games by day once the fixtures are entered; until then it says so.
 */
export const TeamDetailDialog = ({ team, open, onOpenChange }: TeamDetailDialogProps) => {
  const [selectedPlayer, setSelectedPlayer] = useState<unknown | null>(null);
  const [playerDialogOpen, setPlayerDialogOpen] = useState(false);
  const [matches, setMatches] = useState<Match[]>([]);
  const [teams, setTeams] = useState<TeamLite[]>([]);
  const [matchesLoaded, setMatchesLoaded] = useState(false);
  const [openMatch, setOpenMatch] = useState<{ no: number; a: string; b: string } | null>(null);
  const [tab, setTab] = useState("squad");

  const teamId = team?.id;

  useEffect(() => {
    if (!open || !teamId) return;
    setTab("squad");
    let cancelled = false;
    setMatchesLoaded(false);
    Promise.all([
      supabase.from("matches").select("*").order("match_no", { ascending: true }),
      supabase.from("teams").select("id, name, logo_url"),
    ]).then(([m, t]) => {
      if (cancelled) return;
      const all = (m.data ?? []) as Match[];
      setMatches(all.filter((x) => x.team_a_id === teamId || x.team_b_id === teamId));
      setTeams((t.data ?? []) as TeamLite[]);
      setMatchesLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [open, teamId]);

  const days = useMemo(() => {
    const out: { key: string; label: string; items: Match[] }[] = [];
    for (const m of matches) {
      const key = dayKey(m.match_date);
      const last = out[out.length - 1];
      if (!last || key > last.key) out.push({ key, label: dayLabel(m.match_date), items: [m] });
      else last.items.push(m);
    }
    return out;
  }, [matches]);

  if (!team) return null;

  const handlePlayerClick = async (playerId: string) => {
    const { data } = await supabase.from("players").select(`*, teams(name, logo_url)`).eq("id", playerId).maybeSingle();
    if (data) {
      setSelectedPlayer(data);
      setPlayerDialogOpen(true);
    }
  };

  const players = team.players ?? [];
  const captains = players.filter((p) => p.role === "Captain");
  const viceCaptains = players.filter((p) => p.role === "Vice-Captain");
  const others = players.filter((p) => p.role !== "Captain" && p.role !== "Vice-Captain");
  const teamById = (id: string | null) => teams.find((t) => t.id === id);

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
              {/* Back */}
              <div className="sticky top-0 z-10 s4-aurora-bar px-4 pb-2 pt-[calc(env(safe-area-inset-top)+14px)]">
                <DialogPrimitive.Close
                  className="inline-flex h-12 items-center gap-1 rounded-full border border-white/25 bg-[#0D0B2A]/60 pl-3 pr-5 text-base font-bold backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <ChevronLeft size={22} aria-hidden="true" />
                  Back
                </DialogPrimitive.Close>
              </div>

              {/* Crest, name, city */}
              <header className="px-4 pb-5 text-center">
                <span className="inline-block rounded-full bg-[linear-gradient(135deg,#2D55FF,#8A3FE0,#E0234E)] p-[3px] shadow-[0_0_30px_-6px_rgba(138,63,224,0.8)]">
                  <TeamLogo name={team.name} src={team.logo_url} size={104} className="ring-0" />
                </span>
                <DialogPrimitive.Title className="mt-3 font-display text-[30px] font-extrabold leading-tight">
                  {team.name}
                </DialogPrimitive.Title>
                {team.home_city && <p className="mt-1 text-base text-s4-sky">📍 {team.home_city}</p>}
              </header>

              <Tabs value={tab} onValueChange={setTab} className="px-4">
                <TabsList className={auroraSwitchList}>
                  <TabsTrigger value="squad" className={auroraSwitchTrigger}>
                    Squad
                  </TabsTrigger>
                  <TabsTrigger value="matches" className={auroraSwitchTrigger}>
                    Matches
                  </TabsTrigger>
                </TabsList>

                {/* Squad */}
                <TabsContent value="squad" className="mt-2">
                  {players.length === 0 ? (
                    <EmptyCard icon="👥" title="Squad coming soon" text={`${team.name}'s players will show here once the squad is announced.`} />
                  ) : (
                    <>
                      {(captains.length > 0 || viceCaptains.length > 0) && (
                        <>
                          <SectionLabel>Leaders</SectionLabel>
                          <ul>
                            {captains.map((p) => (
                              <PlayerRow key={p.id} player={p} sub="Captain" tag="C" onOpen={() => handlePlayerClick(p.id)} />
                            ))}
                            {viceCaptains.map((p) => (
                              <PlayerRow key={p.id} player={p} sub="Vice-Captain" tag="VC" onOpen={() => handlePlayerClick(p.id)} />
                            ))}
                          </ul>
                        </>
                      )}
                      {others.length > 0 && (
                        <>
                          <SectionLabel>Players · {others.length}</SectionLabel>
                          <ul>
                            {others.map((p) => (
                              <PlayerRow key={p.id} player={p} onOpen={() => handlePlayerClick(p.id)} />
                            ))}
                          </ul>
                        </>
                      )}
                    </>
                  )}
                </TabsContent>

                {/* Matches */}
                <TabsContent value="matches" className="mt-2">
                  {!matchesLoaded ? (
                    <div className="mt-4 space-y-3" aria-hidden="true">
                      <div className="h-[84px] animate-pulse rounded-2xl bg-s4-card" />
                      <div className="h-[84px] animate-pulse rounded-2xl bg-s4-card" />
                    </div>
                  ) : days.length === 0 ? (
                    <EmptyCard
                      icon="🏏"
                      title="Fixtures coming soon"
                      text={`${team.name}'s matches will show here once the ${SEASON.label} fixtures are announced.`}
                      foot={`${SEASON.label} · ${SEASON.datesLabel} · ${SEASON.city}`}
                    />
                  ) : (
                    days.map((d, i) => (
                      <section key={d.key}>
                        <SectionLabel>
                          Day {i + 1} · {d.label}
                        </SectionLabel>
                        <ul className="space-y-3">
                          {d.items.map((m) => {
                            const oppId = m.team_a_id === team.id ? m.team_b_id : m.team_a_id;
                            const opp = teamById(oppId)?.name ?? "TBD";
                            const a = teamById(m.team_a_id)?.name ?? "TBD";
                            const b = teamById(m.team_b_id)?.name ?? "TBD";
                            return (
                              <TeamMatchCard
                                key={m.id}
                                match={m}
                                teamId={team.id}
                                opponent={opp}
                                onOpen={() => m.match_no && setOpenMatch({ no: m.match_no, a, b })}
                              />
                            );
                          })}
                        </ul>
                      </section>
                    ))
                  )}
                </TabsContent>
              </Tabs>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      <PlayerProfileDialog
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        player={selectedPlayer as any}
        open={playerDialogOpen}
        onOpenChange={setPlayerDialogOpen}
      />
      <MatchDetailDialog
        matchNo={openMatch?.no ?? null}
        open={openMatch !== null}
        onOpenChange={(o) => !o && setOpenMatch(null)}
        teamA={openMatch?.a ?? "TBD"}
        teamB={openMatch?.b ?? "TBD"}
      />
    </>
  );
};

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <h3 className="px-1 pb-2 pt-5 font-display text-[13px] font-bold uppercase tracking-[0.12em] text-s4-sky">{children}</h3>
);

const PlayerRow = ({ player, sub, tag, onOpen }: { player: Player; sub?: string; tag?: "C" | "VC"; onOpen: () => void }) => (
  <li>
    <button
      type="button"
      onClick={onOpen}
      className="flex min-h-[68px] w-full items-center gap-3 border-b border-white/10 px-1 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
    >
      <span
        className={cn(
          "flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[15px] font-extrabold",
          tag === "C" ? "bg-s4-gold/20 text-s4-gold" : "bg-[linear-gradient(135deg,rgba(45,85,255,0.35),rgba(138,63,224,0.35))] text-s4-lilac",
        )}
        aria-hidden="true"
      >
        {initials(player.name)}
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("block text-[17px] leading-snug", sub ? "font-bold" : "font-semibold")}>{player.name}</span>
        {sub && <span className="block text-[13px] text-s4-lilac/70">{sub}</span>}
      </span>
      {tag ? (
        <span
          className={cn(
            "rounded-lg px-2 py-0.5 text-xs font-extrabold",
            tag === "C" ? "bg-s4-gold/20 text-s4-gold" : "bg-s4-violet/25 text-s4-lilac",
          )}
        >
          {tag}
        </span>
      ) : (
        <ChevronRight size={18} className="text-s4-lilac/50" aria-hidden="true" />
      )}
    </button>
  </li>
);

const EmptyCard = ({ icon, title, text, foot }: { icon: string; title: string; text: string; foot?: string }) => (
  <div className="mt-5 rounded-[22px] border border-transparent px-6 py-8 text-center [background:linear-gradient(#131038,#131038)_padding-box,linear-gradient(120deg,rgba(45,85,255,0.7),rgba(138,63,224,0.5),rgba(224,35,78,0.7))_border-box]">
    <div className="text-[44px]" aria-hidden="true">
      {icon}
    </div>
    <p className="mt-2 font-display text-[22px] font-extrabold">{title}</p>
    <p className="mt-2 text-base leading-relaxed text-s4-lilac">{text}</p>
    {foot && <p className="mt-3 text-[15px] text-s4-sky">{foot}</p>}
  </div>
);

const TeamMatchCard = ({ match: m, teamId, opponent, onOpen }: { match: Match; teamId: string; opponent: string; onOpen: () => void }) => {
  const { style, dark } = stageStyle(m.match_no);
  const live = m.status === "live";
  const done = m.status === "completed" && !!m.winner_id;
  const won = done && m.winner_id === teamId;
  const time = m.match_no ? getMatchTime(m.match_no).split(" - ")[0] : "";
  const phase = m.match_no ? getMatchPhase(m.match_no) : "";
  const meta = [m.match_no ? `Match ${m.match_no}` : null, phase || null].filter(Boolean).join(" · ");

  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        style={style}
        className={cn(
          "w-full rounded-2xl border-2 px-4 py-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white motion-safe:active:scale-[0.99]",
          dark ? "text-[#0D0B2A]" : "text-white",
          live && "ring-2 ring-s4-ruby ring-offset-2 ring-offset-s4-ground shadow-[0_0_28px_-4px_hsl(var(--s4-ruby)/0.8)]",
        )}
      >
        <div className={cn("flex items-center justify-between gap-3 text-sm font-semibold", dark ? "text-[#0D0B2A]/80" : "text-white/85")}>
          <span>{time && time !== "TBD" ? time : ""}</span>
          <span className="truncate">{meta}</span>
        </div>
        <div className="mt-2 flex items-center justify-between gap-3">
          <span className="min-w-0 text-lg font-extrabold leading-tight">vs {opponent}</span>
          {live ? (
            <span className="flex shrink-0 items-center gap-1.5 rounded-lg bg-s4-ruby px-2 py-0.5 text-xs font-extrabold text-white">
              <span className="h-2 w-2 rounded-full bg-white motion-safe:animate-pulse" />
              LIVE
            </span>
          ) : done ? (
            <span
              className={cn(
                "shrink-0 rounded-lg px-2.5 py-0.5 text-sm font-extrabold",
                won ? "bg-[#3DDC97] text-[#0D0B2A]" : "bg-[#FF6B6B] text-[#0D0B2A]",
              )}
            >
              {won ? "Won" : "Lost"}
            </span>
          ) : null}
        </div>
      </button>
    </li>
  );
};
