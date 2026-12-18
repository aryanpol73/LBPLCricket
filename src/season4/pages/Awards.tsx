import { useEffect, useMemo, useState } from "react";
import { Crown, Trophy } from "lucide-react";
import { supabase as db } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { AuroraHeader } from "@/season4/components/s4/AuroraHeader";
import { TeamLogo } from "@/season4/components/s4/TeamLogo";
import { ShareSave } from "@/season4/components/s4/ShareSave";
import { computeAwards, type Award, type MatchFigures } from "@/season4/lib/awards";
import { SEASON } from "@/season4/config/season";
import { useScoreUpdates } from "@/season4/data/useScoreUpdates";

interface Team {
  id: string;
  name: string;
  logo_url: string | null;
}

interface FinalMatch {
  team_a_id: string | null;
  team_b_id: string | null;
  winner_id: string | null;
  status: string | null;
  result_text: string | null;
}

/** Season 4 awards: champion and player awards, worked out from the match figures. */
const Awards = () => {
  const [figures, setFigures] = useState<MatchFigures[]>([]);
  const [people, setPeople] = useState<Map<string, string>>(new Map());
  const [teams, setTeams] = useState<Team[]>([]);
  const [potm, setPotm] = useState<Map<string, number>>(new Map());
  const [final, setFinal] = useState<FinalMatch | null>(null);
  const [loading, setLoading] = useState(true);

  const [reload, setReload] = useState(0);
  // Awards change after every ball: reload when a match changes
  useScoreUpdates(() => setReload((n) => n + 1));

  useEffect(() => {
    const load = async () => {
      const [figRes, peopleRes, teamsRes, matchesRes] = await Promise.all([
        db.from("s4_player_match_stats").select("match_id, person_id, team_id, bat_runs, bat_balls, bat_fours, bat_sixes, is_out, batted, bowl_balls, bowl_runs, bowl_wickets, catches, stumpings, run_outs"),
        db.from("s4_people").select("id, full_name"),
        db.from("s4_teams").select("id, name, logo_url"),
        db.from("s4_matches").select("match_phase, status, winner_id, team_a_id, team_b_id, result_text, player_of_match_id"),
      ]);
      setFigures((figRes.data ?? []) as MatchFigures[]);
      setPeople(new Map((peopleRes.data ?? []).map((p) => [p.id, p.full_name])));
      setTeams(teamsRes.data ?? []);
      const counts = new Map<string, number>();
      for (const m of matchesRes.data ?? []) if (m.player_of_match_id) counts.set(m.player_of_match_id, (counts.get(m.player_of_match_id) ?? 0) + 1);
      setPotm(counts);
      setFinal((matchesRes.data ?? []).find((m) => m.match_phase === "final") ?? null);
      setLoading(false);
    };
    load();
  }, [reload]);

  const awards = useMemo(() => computeAwards(figures, potm), [figures, potm]);
  const team = (id: string | null) => teams.find((t) => t.id === id);
  const name = (id: string) => people.get(id) ?? "Player";

  const champion = final?.status === "completed" && final.winner_id ? team(final.winner_id) : undefined;
  const runnerUp = champion ? team(final!.team_a_id === champion.id ? final!.team_b_id : final!.team_a_id) : undefined;

  const shareText = [
    `🏆 LBPL ${SEASON.label} awards`,
    champion ? `Champions: ${champion.name}` : null,
    ...awards.slice(0, 6).map((a) => `${a.title}: ${name(a.person_id)} (${a.value})`),
  ].filter(Boolean).join("\n");

  return (
    <div className="min-h-screen bg-background">
      <AuroraHeader title="Season awards">
        <p className="text-lg text-white/90">
          {champion ? `LBPL ${SEASON.label} · final` : "These update after every match until the final on 3 January."}
        </p>
      </AuroraHeader>

      <div className="container mx-auto max-w-3xl space-y-4 px-4 pb-28">
        {loading ? (
          <div aria-busy="true" className="space-y-3">
            <Skeleton className="h-40 w-full rounded-2xl" />
            <Skeleton className="h-28 w-full rounded-2xl" />
            <Skeleton className="h-28 w-full rounded-2xl" />
          </div>
        ) : (
          <>
            {/* Champion */}
            <section className="rounded-2xl border border-s4-gold/40 bg-[linear-gradient(110deg,rgba(245,197,66,0.16),rgba(245,197,66,0.04))] p-5 text-center">
              <Trophy className="mx-auto text-s4-gold" size={44} aria-hidden="true" />
              <h2 className="mt-2 text-base font-bold uppercase tracking-wider text-s4-gold">Champions</h2>
              {champion ? (
                <>
                  <div className="mt-3 flex items-center justify-center gap-3">
                    <TeamLogo name={champion.name} src={champion.logo_url} size={56} />
                    <p className="text-3xl font-extrabold text-white">{champion.name}</p>
                  </div>
                  {runnerUp && <p className="mt-2 text-lg text-s4-lilac">Runners-up: {runnerUp.name}</p>}
                  {final?.result_text && <p className="mt-1 text-base text-white/80">{final.result_text}</p>}
                </>
              ) : (
                <p className="mt-2 text-xl font-semibold text-white">Decided in the final on 3 January</p>
              )}
            </section>

            {awards.length === 0 ? (
              <p className="rounded-2xl bg-s4-card p-8 text-center text-lg text-s4-lilac">
                The player awards will appear here after the first match.
              </p>
            ) : (
              <>
                <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {awards.map((a) => (
                    <AwardCard key={a.key} award={a} name={name(a.person_id)} team={team(a.team_id)} />
                  ))}
                </ul>
                <ShareSave
                  text={shareText}
                  card={{
                    kicker: `LBPL ${SEASON.label} awards`,
                    title: champion ? `${champion.name}` : "Season awards",
                    subtitle: champion ? "Champions" : "So far",
                    rows: awards.slice(0, 5).map((a) => ({ label: name(a.person_id), note: a.title, value: a.value })),
                  }}
                />
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};

const AwardCard = ({ award, name, team }: { award: Award; name: string; team?: Team }) => (
  <li className="rounded-2xl border border-white/10 bg-[#131038] p-4">
    <div className="flex items-center gap-2">
      {award.key === "mvp" ? <Crown className="text-s4-gold" size={22} aria-hidden="true" /> : null}
      <h3 className="text-base font-bold text-s4-lilac">{award.title}</h3>
    </div>
    <div className="mt-3 flex items-center gap-3">
      <TeamLogo name={team?.name ?? name} src={team?.logo_url ?? null} size={44} />
      <div className="min-w-0 flex-1">
        <p className="text-xl font-extrabold leading-tight text-white">{name}</p>
        {team && <p className="text-base text-s4-lilac">{team.name}</p>}
      </div>
      <p className="max-w-[40%] shrink-0 text-right font-score text-2xl font-bold leading-tight text-white">{award.value}</p>
    </div>
    {award.detail && <p className="mt-2 text-base text-white/80">{award.detail}</p>}
    <p className="mt-1 text-sm text-muted-foreground">{award.how}</p>
  </li>
);

export default Awards;
