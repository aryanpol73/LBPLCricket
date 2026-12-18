import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/season4/data/client";
import { Check, Star, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import { OwnerName } from "@/season4/components/s4/OwnerBadge";
import { STAGES, stageOf, stageRowBackground, type Stage } from "@/season4/lib/resultStages";

type ResultRow = {
  id: string;
  roundNo: number | null;
  matchNo: number | null;
  teamA: string;
  teamB: string;
  teamAScore: string | null;
  teamBScore: string | null;
  winner: string | null;
  playerOfMatch: string | null;
};

type Props = {
  limit?: number;
  grouped?: boolean;
  className?: string;
};

export function MatchResultsTable({ limit, grouped = false, className }: Props) {
  const [rows, setRows] = useState<ResultRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const query = supabase
      .from("matches")
      .select(
        `
        id,
        round_no,
        match_no,
        team_a_score,
        team_b_score,
        status,
        team_a:teams!matches_team_a_id_fkey(name),
        team_b:teams!matches_team_b_id_fkey(name),
        winner:teams!matches_winner_id_fkey(name),
        player:players!matches_player_of_match_id_fkey(name)
      `
      )
      .eq("status", "completed")
      // The home section shows the latest results first; the full page reads in match order
      .order("match_no", { ascending: !limit });

    const { data, error } = limit ? await query.limit(limit) : await query;

    if (error) {
      console.error("Failed to load match results:", error);
      setRows([]);
      setLoading(false);
      return;
    }

    const mapped: ResultRow[] = (data || []).map((m: any) => {
      const matchNo = (m.match_no ?? null) as number | null;
      return {
        id: m.id,
        roundNo: (m.round_no ?? null) as number | null,
        matchNo,
        teamA: m.team_a?.name || "TBD",
        teamB: m.team_b?.name || "TBD",
        teamAScore: (m.team_a_score ?? null) as string | null,
        teamBScore: (m.team_b_score ?? null) as string | null,
        winner: m.winner?.name || null,
        playerOfMatch: m.player?.name || null,
      };
    });

    setRows(mapped);
    setLoading(false);
  };

  useEffect(() => {
    load();
    const channel = supabase
      .channel(`match-results:${limit ?? "all"}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "s4_matches" },
        () => load()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [limit]);

  const groups = useMemo(() => {
    if (!grouped) return [{ stage: null as Stage | null, rows }];
    return STAGES.map((stage) => ({ stage: stage as Stage | null, rows: rows.filter((r) => stageOf(r.matchNo).key === stage.key) })).filter(
      (g) => g.rows.length > 0,
    );
  }, [grouped, rows]);

  if (loading) {
    return (
      <div className={cn("text-center py-8", className)}>
        <p className="text-muted-foreground text-lg">Loading results…</p>
      </div>
    );
  }

  if (!rows.length) {
    return (
      <div className={cn("text-center py-8", className)}>
        <Trophy className="mx-auto mb-3 text-s4-sky" size={40} />
        <p className="text-muted-foreground text-lg">Results will be available once matches are completed</p>
      </div>
    );
  }

  const available = new Set(groups.map((g) => g.stage?.key));
  const scrollToStage = (key: string) =>
    document.getElementById(`stage-${key}`)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className={cn("space-y-6", className)}>
      {grouped && (
        <div className="sticky top-16 z-10 -mx-1 grid grid-cols-4 gap-1.5 rounded-2xl bg-s4-ground/85 p-1.5 backdrop-blur-md sm:gap-2">
          {STAGES.map((stage) => {
            const on = available.has(stage.key);
            return (
              <button
                key={stage.key}
                type="button"
                onClick={() => scrollToStage(stage.key)}
                disabled={!on}
                className="rounded-xl border px-1 py-2.5 text-[13px] font-bold transition-opacity disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
                style={
                  on
                    ? { background: stage.gradient, color: stage.onGradient, borderColor: "transparent" }
                    : { borderColor: `${stage.colour}66`, color: stage.text }
                }
              >
                {stage.short}
              </button>
            );
          })}
        </div>
      )}

      {groups.map((group) => {
        const head = group.stage ?? STAGES[0];
        return (
          <section key={head.key} id={group.stage ? `stage-${head.key}` : undefined} className="scroll-mt-36">
            {group.stage && (
              <h3 className="mb-2 px-1 text-sm font-extrabold uppercase tracking-[0.06em]" style={{ color: head.text }}>
                {head.title}
              </h3>
            )}
            <div className="overflow-hidden rounded-2xl border" style={{ borderColor: `${head.colour}66` }}>
              <div
                className="grid grid-cols-[3rem_1fr_auto] gap-2 px-3 py-2.5 text-[11px] font-extrabold uppercase tracking-[0.08em] sm:px-4"
                style={{ background: head.gradient, color: head.onGradient }}
              >
                <span className="text-center">Match</span>
                <span>Teams</span>
                <span className="text-right">Score</span>
              </div>
              {group.rows.map((r) => (
                <ResultLine key={r.id} row={r} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

const ResultLine = ({ row }: { row: ResultRow }) => {
  const stage = stageOf(row.matchNo);
  const aWon = row.winner != null && row.winner === row.teamA;
  const bWon = row.winner != null && row.winner === row.teamB;
  const team = (won: boolean, other: boolean) => (won || !other ? "font-semibold text-white" : "text-white/65");
  return (
    <div
      className="grid grid-cols-[3rem_1fr_auto] gap-x-2 gap-y-2 border-t border-white/[0.07] px-3 py-3 sm:px-4"
      style={{ background: stageRowBackground(stage) }}
    >
      <div className="text-center">
        <div className="font-score text-xl font-black leading-none text-white">{row.matchNo ?? "-"}</div>
        <div className="mt-1 text-[10px] font-semibold uppercase text-white/70">
          {stage.key === "league" && row.roundNo ? `R${row.roundNo}` : stage.tag}
        </div>
      </div>
      <div className="min-w-0 text-[15px] leading-snug">
        <div className={cn("truncate", team(aWon, bWon))}>{row.teamA}</div>
        <div className={cn("truncate", team(bWon, aWon))}>{row.teamB}</div>
      </div>
      <div className="text-right text-[15px] leading-snug">
        <div className={team(aWon, bWon)}>{row.teamAScore || "-"}</div>
        <div className={team(bWon, aWon)}>{row.teamBScore || "-"}</div>
      </div>
      {(row.winner || row.playerOfMatch) && (
        <div className="col-start-2 col-end-4 flex flex-wrap gap-1.5">
          {row.winner && (
            <span className="inline-flex items-center gap-1 rounded-full bg-s4-mint/15 px-2.5 py-1 text-xs font-bold text-s4-mint">
              <Check size={13} aria-hidden="true" />
              Won: {row.winner}
            </span>
          )}
          {row.playerOfMatch && (
            <span className="inline-flex items-center gap-1 rounded-full bg-s4-violet/25 px-2.5 py-1 text-xs font-bold text-s4-lilac">
              <Star size={12} aria-hidden="true" className="fill-current" />
              <span className="sr-only">Player of the Match: </span>
              <OwnerName name={row.playerOfMatch} />
            </span>
          )}
        </div>
      )}
    </div>
  );
};
