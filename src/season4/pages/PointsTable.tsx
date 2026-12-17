import { Fragment, useEffect, useMemo, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/season4/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronDown, ExternalLink } from "lucide-react";
import { supabase } from "@/season4/data/client";
import { TeamLogo } from "@/season4/components/s4/TeamLogo";
import { AuroraHeader, auroraSwitchList, auroraSwitchTrigger } from "@/season4/components/s4/AuroraHeader";
import { cn } from "@/lib/utils";
import { useStandings } from "@/season4/data/useStandings";
import type { Result } from "@/season4/lib/standings";

/**
 * How many teams from each group go through, per round.
 * Season 4 (same as Season 3): top 2 per group after Round 1, the group winner after Round 2.
 */
const QUALIFY_PER_GROUP: Record<number, number> = { 1: 2, 2: 1 };
const DEFAULT_QUALIFY = 2;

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
  const { rounds: standings, teams, loading } = useStandings();
  const [cricheroesUrl, setCricheroesUrl] = useState("");
  const [round, setRound] = useState<string | undefined>(undefined);

  useEffect(() => {
    supabase
      .from("tournament_settings")
      .select("setting_value")
      .eq("setting_key", "cricheroes_points_table_url")
      .maybeSingle()
      .then(({ data }) => data?.setting_value && setCricheroesUrl(data.setting_value));
  }, []);

  // Worked out from the finished matches (lib/standings.ts), with names and logos added
  const rounds = useMemo(() => {
    const teamById = new Map(teams.map((t) => [t.id, t]));
    const name = (id: string) => teamById.get(id)?.name || "TBD";
    return standings.map((r) => ({
      round: r.round,
      groups: r.groups.map((g) => ({
        name: g.name,
        rows: g.rows.map(
          (s): Row => ({
            teamId: s.teamId,
            name: name(s.teamId),
            logo: teamById.get(s.teamId)?.logo_url ?? null,
            p: s.p,
            w: s.w,
            l: s.l,
            t: s.t,
            pts: s.pts,
            nrr: s.nrr,
            results: s.results.map((x) => ({ result: x.result, opponent: name(x.opponentId), matchNo: x.matchNo })),
          }),
        ),
      })),
    }));
  }, [standings, teams]);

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
            The points table will appear here once the teams are in the fixtures.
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
            <p className="text-sm text-muted-foreground">Win 2 points · Loss 0 · A tie is settled by a Super Over · Net run rate decides level points</p>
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
