import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/season4/data/client";
import { usePeopleProfiles } from "@/season4/data/profiles";
import { buildCommentary, type Over } from "@/season4/lib/commentary";
import { isSuperOver, type Ball } from "@/season4/lib/liveScoring";
import { BallChip } from "@/season4/components/s4/BallChip";
import { auroraSwitchList, auroraSwitchTrigger } from "@/season4/components/s4/AuroraHeader";
import { Tabs, TabsList, TabsTrigger } from "@/season4/components/ui/tabs";
import { cn } from "@/lib/utils";

/** Person id -> name, from the Season 4 people list. */
export const usePersonName = () => {
  const profiles = usePeopleProfiles().data;
  return useCallback((id: string | null) => (id && profiles?.get(id)?.full_name) || "Player", [profiles]);
};

const useTeamNames = () => {
  const [teams, setTeams] = useState<Map<string, string>>(new Map());
  useEffect(() => {
    supabase
      .from("teams")
      .select("id, name")
      .then(({ data }) => setTeams(new Map(((data ?? []) as { id: string; name: string }[]).map((t) => [t.id, t.name]))));
  }, []);
  return useCallback((id: string | null) => (id && teams.get(id)) || "Team", [teams]);
};

const inningsTitle = (innings: number, team: string) =>
  isSuperOver(innings) ? `Super Over · ${team}` : `${team}${innings === 2 ? " (2nd innings)" : ""}`;

/** The balls of one over in a row, with the over number and its runs. */
const OverBar = ({ over }: { over: Over }) => (
  <div className="flex items-center gap-2.5 rounded-2xl border border-s4-violet/30 bg-[#131038] px-3 py-2.5">
    <span className="w-11 shrink-0 text-sm font-semibold text-[#B9B3E6]">Ov {over.number}</span>
    <span className="flex min-w-0 flex-1 flex-wrap gap-1.5">
      {over.balls.map((b) => (
        <BallChip key={b.key} chip={b.chip} size="sm" />
      ))}
    </span>
    <span className="shrink-0 pl-1 text-right font-score text-lg font-black text-white">{over.runs}</span>
  </div>
);

/** Live tab of the match page: the latest over (all overs on request), then every ball, newest first. Updates live. */
export const MatchCommentary = ({ balls }: { balls: Ball[] }) => {
  const name = usePersonName();
  const teamName = useTeamNames();
  const overs = useMemo(() => buildCommentary(balls, name), [balls, name]);
  const inningsList = useMemo(() => [...new Set(overs.map((o) => o.innings))], [overs]);
  const latest = inningsList[inningsList.length - 1] ?? 1;
  const [picked, setPicked] = useState<number | null>(null);
  const [showAll, setShowAll] = useState(false);
  const innings = picked !== null && inningsList.includes(picked) ? picked : latest;
  const battingTeam = (inn: number) => teamName(balls.find((b) => b.innings === inn)?.batting_team_id ?? null);

  const shown = overs.filter((o) => o.innings === innings).reverse();
  const bars = showAll ? shown : shown.slice(0, 1);

  if (overs.length === 0) {
    return <p className="py-8 text-center text-lg text-white/80">Ball-by-ball commentary starts with the first ball.</p>;
  }

  return (
    <div className="pb-6">
      {inningsList.length > 1 && (
        <Tabs value={String(innings)} onValueChange={(v) => { setPicked(Number(v)); setShowAll(false); }} className="mt-3">
          <TabsList className={auroraSwitchList}>
            {inningsList.map((inn) => (
              <TabsTrigger key={inn} value={String(inn)} className={cn(auroraSwitchTrigger, "min-w-0 px-2 text-[15px] leading-tight")}>
                {isSuperOver(inn) ? `Super Over ${inn - 2}` : battingTeam(inn)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}

      <h3 className="mx-1 mb-2 mt-4 text-[13px] font-extrabold uppercase tracking-[0.08em] text-s4-sky">{showAll ? "All overs" : "Latest over"}</h3>
      <div className="space-y-2">
        {bars.map((o) => (
          <OverBar key={o.key} over={o} />
        ))}
      </div>
      {shown.length > 1 && (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          className="mt-2 h-12 w-full rounded-2xl border border-white/15 text-base font-semibold text-s4-lilac"
        >
          {showAll ? "Show fewer overs" : `Show all ${shown.length} overs`}
        </button>
      )}

      <h3 className="mx-1 mb-1 mt-5 text-[13px] font-extrabold uppercase tracking-[0.08em] text-s4-sky">Ball by ball</h3>
      <p className="mx-1 mb-2 text-sm text-white/70">{inningsTitle(innings, battingTeam(innings))}</p>
      <ol>
        {shown.map((o) => (
          <li key={o.key}>
            {o.complete && (
              <div className="my-2 rounded-2xl border border-white/12 bg-[linear-gradient(90deg,rgba(45,85,255,0.25),rgba(138,63,224,0.25),rgba(224,35,78,0.25))] px-4 py-2.5 text-[15px] text-white">
                <b className="text-base">End of over {o.number} · {o.runs === 1 ? "1 run" : `${o.runs} runs`}{o.wickets ? ` · ${o.wickets} wkt${o.wickets > 1 ? "s" : ""}` : ""}</b>
                <br />
                {battingTeam(o.innings)} {o.totalRuns}/{o.totalWickets} · Bowler {name(o.bowlerId)}
              </div>
            )}
            <ol>
              {[...o.balls].reverse().map((b) => (
                <li key={b.key} className="flex items-start gap-3 border-b border-white/8 px-1 py-3">
                  <span className="w-10 shrink-0 pt-1.5 text-[15px] font-semibold text-[#B9B3E6]">{b.label}</span>
                  <BallChip chip={b.chip} size="sm" />
                  <span className={cn("min-w-0 flex-1 text-base leading-snug text-white", b.chip.kind === "wicket" && "font-semibold")}>{b.text}</span>
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ol>
    </div>
  );
};
