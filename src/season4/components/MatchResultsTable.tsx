import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/season4/data/client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/season4/components/ui/badge";
import { Trophy, Star } from "lucide-react";

import { cn } from "@/lib/utils";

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
  phase: string;
};

type Props = {
  limit?: number;
  grouped?: boolean;
  className?: string;
};

const toDisplayPhase = (matchNo: number | null): string => {
  if (!matchNo) return "";
  if (matchNo >= 1 && matchNo <= 18) return "League Phase";
  if (matchNo >= 19 && matchNo <= 30) return "Knockouts";
  if (matchNo >= 31 && matchNo <= 32) return "Semi-Finals";
  if (matchNo === 33) return "Grand Final";
  return "";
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
      .order("match_no", { ascending: true });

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
        phase: toDisplayPhase(matchNo),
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

  const groupedRows = useMemo(() => {
    if (!grouped) return [{ key: "All", title: null as string | null, rows }];

    const order = ["League Phase", "Knockouts", "Semi-Finals", "Grand Final"];
    const buckets = new Map<string, ResultRow[]>();

    for (const r of rows) {
      const k = r.phase || "Other";
      buckets.set(k, [...(buckets.get(k) || []), r]);
    }

    const keys = Array.from(buckets.keys()).sort((a, b) => {
      const ai = order.indexOf(a);
      const bi = order.indexOf(b);
      if (ai === -1 && bi === -1) return a.localeCompare(b);
      if (ai === -1) return 1;
      if (bi === -1) return -1;
      return ai - bi;
    });

    return keys.map((k) => ({ key: k, title: k, rows: buckets.get(k)! }));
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
        <Trophy className="mx-auto mb-3 text-s4-gold" size={40} />
        <p className="text-muted-foreground text-lg">
          Results will be available once matches are completed
        </p>
      </div>
    );
  }

  // Phase navigation config: Season 3 stage colours (league blue, Round 2 purple, semis orange, final gold),
  // the same ones the Matches page and the home Match Timeline use
  const phaseNav = [
    { key: "League Phase", label: "League Phase", color: "bg-[#2a5298] hover:bg-[#2a5298]/90 text-white" },
    { key: "Knockouts", label: "Knockouts", color: "bg-[#7c3aed] hover:bg-[#7c3aed]/90 text-white" },
    { key: "Semi-Finals", label: "Semi-Finals", color: "bg-[#ea580c] hover:bg-[#ea580c]/90 text-white" },
    { key: "Grand Final", label: "Grand Final", color: "bg-[#facc15] hover:bg-[#facc15]/90 text-[#0D0B2A]" },
  ];

  const scrollToPhase = (phaseKey: string) => {
    const element = document.getElementById(`phase-${phaseKey.replace(/\s+/g, "-").toLowerCase()}`);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  // Check which phases have data
  const availablePhases = new Set(groupedRows.map(g => g.key));

  return (
    <div className={cn("space-y-6", className)}>
      {/* Phase Quick Navigation Bar */}
      {grouped && (
        <div className="flex flex-wrap justify-center gap-2 p-4 bg-s4-ground/80 rounded-xl border border-border sticky top-16 z-10 backdrop-blur-md">
          {phaseNav.map((phase) => (
            <button
              key={phase.key}
              onClick={() => scrollToPhase(phase.key)}
              disabled={!availablePhases.has(phase.key)}
              className={cn(
                "px-4 py-2 rounded-lg font-semibold text-sm transition-all duration-200",
                "disabled:opacity-40 disabled:cursor-not-allowed text-white",
                availablePhases.has(phase.key) ? phase.color : "bg-s4-raised text-muted-foreground",
                "shadow-md hover:shadow-lg transform hover:scale-105 active:scale-95"
              )}
            >
              {phase.label}
            </button>
          ))}
        </div>
      )}

      {groupedRows.map((group) => (
        <div 
          key={group.key} 
          id={`phase-${group.key.replace(/\s+/g, "-").toLowerCase()}`}
          className="space-y-3 scroll-mt-32"
        >
          {group.title && (
            <div className="flex items-center gap-2">
              <Trophy className="text-s4-gold" size={18} />
              <h3 className="text-xl font-bold text-white">{group.title}</h3>
            </div>
          )}

          <div className="s4-card rounded-2xl overflow-hidden">
            <Table className="min-w-[980px]">
              <TableHeader className="bg-s4-raised">
                <TableRow className="hover:bg-s4-raised">
                  <TableHead className="text-foreground">Round No.</TableHead>
                  <TableHead className="text-foreground">Match No.</TableHead>
                  <TableHead className="text-foreground">Teams</TableHead>
                  <TableHead className="text-foreground">Score</TableHead>
                  <TableHead className="text-foreground">Winner</TableHead>
                  <TableHead className="text-foreground">Player of the Match</TableHead>
                  <TableHead className="text-foreground">Phase</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {group.rows.map((r) => {
                  // Phase-specific row colors
                  const getRowColorClass = (phase: string) => {
                    switch (phase) {
                      case "Knockouts":
                        return "bg-[#7c3aed]/15 hover:bg-[#7c3aed]/25";
                      case "Semi-Finals":
                        return "bg-[#ea580c]/15 hover:bg-[#ea580c]/25";
                      case "Grand Final":
                        return "bg-[#facc15]/15 hover:bg-[#facc15]/25";
                      default:
                        return "hover:bg-s4-raised/60"; // League Phase
                    }
                  };

                  // Phase-specific badge colors
                  const getPhaseBadgeClass = (phase: string) => {
                    switch (phase) {
                      case "Knockouts":
                        return "bg-s4-violet text-white border-transparent";
                      case "Semi-Finals":
                        return "bg-s4-ruby text-white border-transparent";
                      case "Grand Final":
                        return "bg-gradient-gold text-[#0D0B2A] border-transparent";
                      default:
                        return "bg-s4-royal text-white border-transparent"; // League Phase
                    }
                  };

                  return (
                    <TableRow key={r.id} className={getRowColorClass(r.phase)}>
                      <TableCell className="font-semibold text-foreground">
                        {r.roundNo ?? "-"}
                      </TableCell>
                      <TableCell className="font-semibold text-foreground">
                        {r.matchNo ?? "-"}
                      </TableCell>

                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-semibold text-foreground">{r.teamA}</span>
                          <span className="text-muted-foreground">{r.teamB}</span>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-semibold text-foreground">{r.teamAScore || "-"}</span>
                          <span className="text-muted-foreground">{r.teamBScore || "-"}</span>
                        </div>
                      </TableCell>

                      <TableCell>
                        {r.winner ? (
                          <Badge className="gap-1 border-s4-mint/30 bg-s4-mint/15 text-s4-mint hover:bg-s4-mint/20">
                            <Trophy size={14} />
                            <span>{r.winner}</span>
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>

                      <TableCell>
                        {r.playerOfMatch ? (
                          <Badge variant="outline" className="gap-1">
                            <Star size={14} />
                            <span>{r.playerOfMatch}</span>
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>

                      <TableCell>
                        {r.phase ? (
                          <Badge className={cn("whitespace-nowrap", getPhaseBadgeClass(r.phase))}>{r.phase}</Badge>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      ))}
    </div>
  );
}
