import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/season4/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/season4/data/client";
import { Navigation } from "@/season4/components/Navigation";
import { getMatchTime, getMatchPhase, getMatchStyle } from "@/season4/lib/matchUtils";
import { MatchDetailDialog } from "@/season4/components/MatchDetailDialog";
import { TeamLogo } from "@/season4/components/s4/TeamLogo";
import { AuroraHeader, auroraSwitchList, auroraSwitchTrigger } from "@/season4/components/s4/AuroraHeader";
import { cn } from "@/lib/utils";

interface Match {
  id: string;
  match_no: number | null;
  match_date: string;
  team_a_id: string;
  team_b_id: string;
  team_a_score: string | null;
  team_b_score: string | null;
  status: string | null;
  winner_id: string | null;
  group_name: string | null;
  round_no: number | null;
}

interface Team {
  id: string;
  name: string;
  short_name: string | null;
  logo_url: string | null;
}

interface MatchDay {
  key: string;
  label: string;
  matches: Match[];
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

/**
 * Splits matches into match days by their date (India time), in match order.
 * A match whose stored date is earlier than the day before it (a data-entry slip)
 * stays with the day it is played in, so it never creates a stray extra tab.
 */
const groupByDay = (matches: Match[]): MatchDay[] => {
  const days: MatchDay[] = [];
  for (const m of matches) {
    const key = dayKey(m.match_date);
    const current = days[days.length - 1];
    if (!current || key > current.key) {
      days.push({ key, label: dayLabel(m.match_date), matches: [m] });
    } else {
      current.matches.push(m);
    }
  }
  return days;
};

/** Start time from the official schedule, else from the stored date. */
const startTime = (m: Match) => {
  const scheduled = m.match_no ? getMatchTime(m.match_no) : "TBD";
  const raw =
    scheduled !== "TBD"
      ? scheduled.split(" - ")[0]
      : new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" }).format(new Date(m.match_date));
  const [time, meridiem = ""] = raw.split(" ");
  return { time, meridiem };
};

type MatchState = "result" | "live" | "upcoming";

const stateOf = (m: Match): MatchState =>
  m.status === "live" ? "live" : m.status === "completed" ? "result" : "upcoming";

const Matches = () => {
  const [matches, setMatches] = useState<Match[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [selected, setSelected] = useState<{ no: number; a: string; b: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeDay, setActiveDay] = useState<string | undefined>(undefined);

  useEffect(() => {
    loadData();
    const channel = supabase
      .channel("matches-page-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "s4_matches" }, () => {
        loadData();
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadData = async () => {
    const [matchesRes, teamsRes] = await Promise.all([
      supabase.from("matches").select("*").order("match_no", { ascending: true }),
      supabase.from("teams").select("*"),
    ]);
    if (matchesRes.data) setMatches(matchesRes.data);
    if (teamsRes.data) setTeams(teamsRes.data);
    setLoading(false);
  };

  const teamById = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const teamName = (id: string) => teamById.get(id)?.name || teamById.get(id)?.short_name || "TBD";
  const days = useMemo(() => groupByDay(matches), [matches]);

  // Open on the day with a live match, else the next day with matches to play, else the first day.
  const defaultDay = useMemo(() => {
    const live = days.find((d) => d.matches.some((m) => stateOf(m) === "live"));
    const upcoming = days.find((d) => d.matches.some((m) => stateOf(m) === "upcoming"));
    return (live || upcoming || days[0])?.key;
  }, [days]);

  const currentDay = activeDay ?? defaultDay;

  const openMatch = (m: Match) => {
    if (!m.match_no) return;
    setSelected({ no: m.match_no, a: teamName(m.team_a_id), b: teamName(m.team_b_id) });
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <AuroraHeader title="Matches" className="pt-16">
        {loading ? (
          // Same height as the switch, so the list below does not jump when data arrives
          <Skeleton className="h-[58px] w-full rounded-2xl" />
        ) : days.length > 1 ? (
          <Tabs value={currentDay} onValueChange={setActiveDay}>
            <TabsList className={auroraSwitchList}>
              {days.map((d, i) => (
                <TabsTrigger key={d.key} value={d.key} className={cn(auroraSwitchTrigger, "text-[15px] md:text-base")}>
                  Day {i + 1} · {d.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        ) : null}
      </AuroraHeader>

      <div className="container mx-auto max-w-3xl px-4 pb-8">
        {loading ? (
          <div aria-busy="true" className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[132px] w-full rounded-2xl" />
            ))}
            <span className="sr-only">Loading matches…</span>
          </div>
        ) : days.length === 0 ? (
          <p className="rounded-2xl bg-s4-card p-8 text-center text-lg text-s4-lilac">
            The match schedule will appear here soon.
          </p>
        ) : (
          <ol className="space-y-3">
            {(days.find((d) => d.key === currentDay) ?? days[0]).matches.map((m) => (
              <MatchRow
                key={m.id}
                match={m}
                teamA={teamById.get(m.team_a_id)}
                teamB={teamById.get(m.team_b_id)}
                onOpen={() => openMatch(m)}
              />
            ))}
          </ol>
        )}
      </div>

      <MatchDetailDialog
        matchNo={selected?.no ?? null}
        open={selected !== null}
        onOpenChange={(open) => !open && setSelected(null)}
        teamA={selected?.a ?? "TBD"}
        teamB={selected?.b ?? "TBD"}
      />
    </div>
  );
};

/** Season 3 stage colours, shared with the home Match Timeline and Results (see matchUtils). */
const stageStyle = (matchNo: number | null): { style: CSSProperties; dark: boolean } => {
  const n = matchNo ?? 0;
  const { border, ...rest } = getMatchStyle(n >= 1 && n <= 33 ? n : 1);
  const borderColor = typeof border === "string" ? border.split(" ").pop() : undefined;
  return { style: { ...rest, borderColor }, dark: n === 33 };
};

interface MatchRowProps {
  match: Match;
  teamA?: Team;
  teamB?: Team;
  onOpen: () => void;
}

const MatchRow = ({ match: m, teamA, teamB, onOpen }: MatchRowProps) => {
  const state = stateOf(m);
  const { time, meridiem } = startTime(m);
  const nameA = teamA?.name || "TBD";
  const nameB = teamB?.name || "TBD";
  const decided = state === "result" && !!m.winner_id;
  const phase = m.match_no ? getMatchPhase(m.match_no) : "";
  const meta = [m.match_no ? `Match ${m.match_no}` : null, phase || null, m.group_name ? `Group ${m.group_name}` : null]
    .filter(Boolean)
    .join(" · ");
  const { style, dark } = stageStyle(m.match_no);

  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        style={style}
        aria-label={`${state === "live" ? "Live" : time + " " + meridiem}: ${nameA} versus ${nameB}. Open scorecard`}
        className={cn(
          "w-full rounded-2xl border-2 px-4 py-3 text-left transition-transform duration-200 motion-safe:active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
          dark ? "text-[#0D0B2A]" : "text-white",
          state === "live" && "ring-2 ring-s4-ruby ring-offset-2 ring-offset-s4-ground shadow-[0_0_28px_-4px_hsl(var(--s4-ruby)/0.8)]",
        )}
      >
        <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
          {state === "live" ? (
            <span className="flex items-center gap-1.5 font-extrabold tracking-wide">
              <span className="h-2.5 w-2.5 rounded-full bg-s4-ruby ring-2 ring-white/70 motion-safe:animate-pulse" />
              LIVE
            </span>
          ) : (
            <span className="font-bold">
              {time} {meridiem}
            </span>
          )}
          <span className={cn("truncate font-medium", dark ? "text-[#0D0B2A]/75" : "text-white/80")}>{meta}</span>
        </div>

        <TeamLine
          team={teamA}
          name={nameA}
          score={state !== "upcoming" ? m.team_a_score : null}
          strong={!decided || m.winner_id === m.team_a_id}
        />
        <TeamLine
          team={teamB}
          name={nameB}
          score={state !== "upcoming" ? m.team_b_score : null}
          strong={!decided || m.winner_id === m.team_b_id}
        />
      </button>
    </li>
  );
};

/** One team line. The winner stays bold and bright; the loser is dimmed. */
const TeamLine = ({ team, name, score, strong }: { team?: Team; name: string; score: string | null; strong: boolean }) => (
  <div className={cn("flex items-center gap-2.5 py-1", !strong && "opacity-70")}>
    <TeamLogo name={name} src={team?.logo_url} size={34} />
    <span className={cn("min-w-0 flex-1 line-clamp-2 text-[17px] leading-tight", strong ? "font-bold" : "font-medium")}>{name}</span>
    <span className={cn("shrink-0 font-score text-lg", strong ? "font-bold" : "font-medium")}>{score ?? "–"}</span>
  </div>
);

export default Matches;
