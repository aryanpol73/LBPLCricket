import { Fragment, useEffect, useMemo, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/season4/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronDown, ExternalLink } from "lucide-react";
import { supabase } from "@/season4/data/client";
import { TeamLogo } from "@/season4/components/s4/TeamLogo";
import { AuroraHeader, auroraSwitchList, auroraSwitchTrigger } from "@/season4/components/s4/AuroraHeader";
import { cn } from "@/lib/utils";

interface PointsEntry {
  id: string;
  team_id: string;
  team_name: string | null;
  group_name: string | null;
  round: number | null;
  matches_played: number | null;
  wins: number | null;
  losses: number | null;
  ties: number | null;
  points: number | null;
  net_run_rate: number | null;
}

interface Team {
  id: string;
  name: string;
  logo_url: string | null;
}

interface MatchRow {
  match_no: number | null;
  team_a_id: string;
  team_b_id: string;
  status: string | null;
  winner_id: string | null;
  round_no: number | null;
}

/**
 * How many teams from each group go through, per round.
 * Season 3: top 2 per group after Round 1, the group winner after Round 2.
 * Change these for Season 4 if the format changes.
 */
const QUALIFY_PER_GROUP: Record<number, number> = { 1: 2, 2: 1 };
const DEFAULT_QUALIFY = 2;

type Result = "W" | "L" | "T";

interface Row {
  teamId: string;
  name: string;
  logo: string | null;
  p: number;
  w: number;
  l: number;
  t: number;
  pts: number;
  nrr: number;
  results: { result: Result; opponent: string; matchNo: number | null }[];
}

const formatNrr = (n: number) => `${n > 0 ? "+" : ""}${n.toFixed(2)}`;

const PointsTable = () => {
  const [entries, setEntries] = useState<PointsEntry[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<MatchRow[]>([]);
  const [cricheroesUrl, setCricheroesUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [round, setRound] = useState<string | undefined>(undefined);

  useEffect(() => {
    const load = async () => {
      const [pointsRes, teamsRes, matchesRes, settingRes] = await Promise.all([
        supabase.from("points_table").select("*"),
        supabase.from("teams").select("id, name, logo_url"),
        supabase
          .from("matches")
          .select("match_no, team_a_id, team_b_id, status, winner_id, round_no")
          .order("match_no", { ascending: true }),
        supabase
          .from("tournament_settings")
          .select("setting_value")
          .eq("setting_key", "cricheroes_points_table_url")
          .maybeSingle(),
      ]);
      if (pointsRes.data) setEntries(pointsRes.data);
      if (teamsRes.data) setTeams(teamsRes.data);
      if (matchesRes.data) setMatches(matchesRes.data);
      if (settingRes.data?.setting_value) setCricheroesUrl(settingRes.data.setting_value);
      setLoading(false);
    };
    load();
  }, []);

  // round -> group -> sorted rows
  const rounds = useMemo(() => {
    const teamById = new Map(teams.map((t) => [t.id, t]));
    const byRound = new Map<number, Map<string, Row[]>>();

    for (const e of entries) {
      const r = e.round ?? 1;
      const g = e.group_name || "A";
      const results = matches
        .filter(
          (m) =>
            m.status === "completed" &&
            (m.round_no ?? 1) === r &&
            (m.team_a_id === e.team_id || m.team_b_id === e.team_id),
        )
        .map((m) => {
          const opponentId = m.team_a_id === e.team_id ? m.team_b_id : m.team_a_id;
          const result: Result = !m.winner_id ? "T" : m.winner_id === e.team_id ? "W" : "L";
          return { result, opponent: teamById.get(opponentId)?.name || "TBD", matchNo: m.match_no };
        });

      const row: Row = {
        teamId: e.team_id,
        name: e.team_name || teamById.get(e.team_id)?.name || "TBD",
        logo: teamById.get(e.team_id)?.logo_url ?? null,
        p: e.matches_played ?? 0,
        w: e.wins ?? 0,
        l: e.losses ?? 0,
        t: e.ties ?? 0,
        pts: e.points ?? 0,
        nrr: e.net_run_rate ?? 0,
        results,
      };
      if (!byRound.has(r)) byRound.set(r, new Map());
      const groups = byRound.get(r)!;
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g)!.push(row);
    }

    return [...byRound.entries()]
      .sort(([a], [b]) => a - b)
      .map(([r, groups]) => ({
        round: r,
        groups: [...groups.entries()]
          .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
          .map(([name, rows]) => ({
            name,
            rows: rows.sort((a, b) => b.pts - a.pts || b.w - a.w || b.nrr - a.nrr),
          })),
      }));
  }, [entries, teams, matches]);

  const latestRound = rounds[rounds.length - 1]?.round;

  return (
    <div className="min-h-screen bg-background">
      <AuroraHeader title="Points Table">
        {loading ? (
          // Same height as the switch, so the list below does not jump when data arrives
          <Skeleton className="h-[58px] w-full rounded-2xl" />
        ) : rounds.length > 1 ? (
          <Tabs value={round ?? String(latestRound)} onValueChange={setRound}>
            <TabsList className={auroraSwitchList}>
              {rounds.map((r) => (
                <TabsTrigger key={r.round} value={String(r.round)} className={auroraSwitchTrigger}>
                  Round {r.round}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        ) : null}
      </AuroraHeader>

      <div className="container mx-auto max-w-3xl px-4 pb-8">
        {loading ? (
          <div aria-busy="true">
            <Skeleton className="mb-3 h-11 w-2/3 rounded-full" />
            <Skeleton className="h-72 w-full rounded-2xl" />
            <span className="sr-only">Loading points table…</span>
          </div>
        ) : rounds.length === 0 ? (
          <p className="rounded-2xl bg-s4-card p-8 text-center text-lg text-s4-lilac">
            The points table will appear here once the first match is played.
          </p>
        ) : (
          (() => {
            const current = rounds.find((r) => String(r.round) === (round ?? String(latestRound))) ?? rounds[0];
            return <RoundGroups key={current.round} round={current.round} groups={current.groups} />;
          })()
        )}

        {!loading && rounds.length > 0 && (
          <div className="mt-4 space-y-3">
            <p className="text-base text-s4-lilac">Tap a team for NRR and results</p>
            <p className="text-sm text-muted-foreground">Win 2 points · Tie 1 · Loss 0 · Net run rate breaks ties</p>
            {cricheroesUrl && (
              <a
                href={cricheroesUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-s4-lilac/40 px-5 text-base font-semibold text-white hover:bg-s4-raised"
              >
                <ExternalLink size={18} aria-hidden="true" />
                Full table on CricHeroes
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const RoundGroups = ({ round, groups }: { round: number; groups: { name: string; rows: Row[] }[] }) => {
  const qualify = QUALIFY_PER_GROUP[round] ?? DEFAULT_QUALIFY;

  return (
    <Tabs defaultValue={groups[0]?.name}>
      {groups.length > 1 && (
        // One row of chips; scrolls sideways when there are many groups
        <TabsList className="-mx-4 mb-3 flex h-auto w-[calc(100%+2rem)] justify-start gap-2 overflow-x-auto rounded-none border-0 bg-transparent px-4 py-1 [scrollbar-width:none] md:mx-0 md:w-full md:px-0">
          {groups.map((g) => (
            <TabsTrigger
              key={g.name}
              value={g.name}
              className="min-h-[44px] shrink-0 rounded-full border border-s4-violet/35 bg-s4-violet/15 px-5 text-base font-bold text-s4-lilac data-[state=active]:border-white data-[state=active]:bg-white data-[state=active]:text-[#0D0B2A] data-[state=active]:shadow-none"
            >
              Group {g.name}
            </TabsTrigger>
          ))}
        </TabsList>
      )}

      {groups.map((g) => (
        <TabsContent key={g.name} value={g.name} className="mt-0">
          <GroupTable rows={g.rows} qualify={qualify} />
        </TabsContent>
      ))}
    </Tabs>
  );
};

const COLS =
  "grid grid-cols-[1.25rem_2rem_minmax(0,1fr)_1.25rem_1.25rem_1.75rem_auto] md:grid-cols-[2rem_2.5rem_minmax(0,1fr)_2.5rem_2.5rem_2.5rem_2.5rem_4rem_3rem_auto] items-center gap-x-1.5 md:gap-x-2";

const GroupTable = ({ rows, qualify }: { rows: Row[]; qualify: number }) => {
  const [open, setOpen] = useState<string | null>(null);

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#131038]">
      {/* Gradient heading row */}
      <div
        className={cn(COLS, "px-3 py-2.5 text-sm font-bold text-white md:px-4")}
        style={{ background: "linear-gradient(110deg, rgba(45,85,255,0.45), rgba(138,63,224,0.45), rgba(224,35,78,0.45))" }}
        aria-hidden="true"
      >
        <span className="text-center">#</span>
        <span className="col-span-2">Team</span>
        <span className="text-center">P</span>
        <span className="text-center">W</span>
        <span className="hidden text-center md:block">L</span>
        <span className="hidden text-center md:block">T</span>
        <span className="hidden text-center md:block">NRR</span>
        <span className="text-center">Pts</span>
        <span className="text-right md:pr-7">Form</span>
      </div>

      <ol>
        {rows.map((row, i) => {
          const rank = i + 1;
          const expanded = open === row.teamId;
          const showLine = rank === qualify && rows.length > qualify;
          return (
            <Fragment key={row.teamId}>
              <li className="border-t border-white/10 first:border-t-0">
                <button
                  type="button"
                  onClick={() => setOpen(expanded ? null : row.teamId)}
                  aria-expanded={expanded}
                  aria-label={`${rank}. ${row.name}: played ${row.p}, won ${row.w}, ${row.pts} points. ${expanded ? "Hide" : "Show"} details`}
                  className={cn(
                    "w-full px-3 py-3 text-left transition-colors hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-s4-lilac md:px-4",
                    rank === 1 && "bg-s4-gold/[0.07] shadow-[inset_4px_0_0_hsl(var(--s4-gold))]",
                  )}
                >
                  <div className={COLS}>
                    <span className={cn("text-center font-score text-lg font-bold", rank === 1 ? "text-s4-gold" : "text-white")}>
                      {rank}
                    </span>
                    <TeamLogo name={row.name} src={row.logo} size={32} />
                    <span className="line-clamp-2 text-[15px] font-bold leading-tight tracking-tight text-white md:text-lg md:tracking-normal">
                      {row.name}
                    </span>
                    <span className="text-center font-score text-lg text-white/85">{row.p}</span>
                    <span className="text-center font-score text-lg font-semibold text-s4-mint">{row.w}</span>
                    <span className="hidden text-center font-score text-lg font-semibold text-s4-coral md:block">{row.l}</span>
                    <span className="hidden text-center font-score text-lg text-white/85 md:block">{row.t}</span>
                    <span className="hidden text-center font-score text-base text-white/85 md:block">{formatNrr(row.nrr)}</span>
                    <span className="text-center font-score text-2xl font-bold text-white">{row.pts}</span>
                    <span className="flex items-center justify-end gap-1">
                      {row.results.slice(-3).map((r, k, arr) => (
                        // Phones show the last 2 results; wider screens the last 3
                        <FormPill key={k} result={r.result} className={k < arr.length - 2 ? "hidden md:inline-flex" : undefined} />
                      ))}
                      <ChevronDown
                        size={18}
                        aria-hidden="true"
                        className={cn("ml-1 hidden text-s4-lilac transition-transform md:block", expanded && "rotate-180")}
                      />
                    </span>
                  </div>

                  {expanded && (
                    <div className="mt-3 rounded-xl bg-white/[0.04] p-3">
                      <dl className="mb-3 grid grid-cols-3 gap-2 text-center md:hidden">
                        <Stat label="Lost" value={row.l} />
                        <Stat label="Tied" value={row.t} />
                        <Stat label="Net run rate" value={formatNrr(row.nrr)} />
                      </dl>
                      {row.results.length > 0 ? (
                        <ul className="space-y-1.5">
                          {row.results.map((r, k) => (
                            <li key={k} className="flex items-center gap-2 text-base text-white/90">
                              <FormPill result={r.result} />
                              <span className="truncate">
                                {r.result === "W" ? "Beat" : r.result === "L" ? "Lost to" : "Tied with"} {r.opponent}
                              </span>
                              {r.matchNo && <span className="ml-auto shrink-0 text-sm text-s4-lilac">Match {r.matchNo}</span>}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-base text-s4-lilac">No results yet</p>
                      )}
                    </div>
                  )}
                </button>
              </li>

              {showLine && (
                <li className="border-t border-white/10 bg-s4-mint/10 px-4 py-1.5 text-sm font-bold text-s4-mint">
                  ↑ {qualify === 1 ? "Top team qualifies" : `Top ${qualify} qualify`}
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>
    </div>
  );
};

const FormPill = ({ result, className }: { result: Result; className?: string }) => (
  <span
    className={cn(
      "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-extrabold",
      result === "W" && "bg-s4-mint/20 text-s4-mint",
      result === "L" && "bg-s4-coral/20 text-s4-coral",
      result === "T" && "bg-s4-violet/25 text-s4-lilac",
      className,
    )}
    aria-label={result === "W" ? "Won" : result === "L" ? "Lost" : "Tied"}
  >
    {result}
  </span>
);

const Stat = ({ label, value }: { label: string; value: string | number }) => (
  <div className="rounded-lg bg-white/[0.05] py-2">
    <dt className="text-xs text-s4-lilac">{label}</dt>
    <dd className="font-score text-lg font-bold text-white">{value}</dd>
  </div>
);

export default PointsTable;
