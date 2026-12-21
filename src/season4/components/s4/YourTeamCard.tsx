import { useCallback, useEffect, useState } from "react";
import { Plus, ThumbsUp, X } from "lucide-react";
import { supabase } from "@/season4/data/client";
import { TeamLogo } from "@/season4/components/s4/TeamLogo";
import { TeamPicker } from "@/season4/components/s4/TeamPicker";
import { useScoreUpdates } from "@/season4/data/useScoreUpdates";
import { getMyTeam, nextMatchesFor, clearTeamNotice, onMyTeamChange, peekTeamNotice, setMyTeam, type TeamNotice } from "@/season4/lib/myTeam";
import { alertsFollowTeam } from "@/season4/data/push";
import { matchDayLabel, matchStartTime } from "@/season4/lib/matchSchedule";

interface Team {
  id: string;
  name: string;
  logo_url: string | null;
}

interface Match {
  id: string;
  match_no: number | null;
  match_date: string;
  team_a_id: string | null;
  team_b_id: string | null;
  status: string | null;
}

const auroraEdge =
  "relative overflow-hidden rounded-3xl p-4 sm:p-5 shadow-[inset_0_0_0_1.5px_rgba(138,63,224,0.9)] bg-[radial-gradient(90%_120%_at_0%_50%,rgba(45,85,255,0.45),transparent_60%),radial-gradient(70%_120%_at_100%_0%,rgba(224,35,78,0.35),transparent_60%),#1a1446]";

const bigButton =
  "flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[linear-gradient(90deg,#2D55FF,#8A3FE0_60%,#E0234E)] px-5 text-lg font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-s4-lilac";

/**
 * Top of the Teams page: the fan's team with its next 2 matches (they move on as matches finish),
 * or an "Add your team" button. Also shows, once, the message after the 2-minute question.
 */
export const YourTeamCard = ({ onOpenTeam }: { onOpenTeam?: (teamId: string) => void }) => {
  const [myTeam, setMy] = useState<string | null>(() => getMyTeam());
  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [picking, setPicking] = useState(false);
  // The message shows on this visit only: it is cleared as soon as it is on screen
  const [notice, setNotice] = useState<TeamNotice | null>(() => peekTeamNotice());

  useEffect(() => onMyTeamChange(() => setMy(getMyTeam())), []);
  useEffect(() => {
    if (notice) clearTeamNotice();
  }, [notice]);

  const load = useCallback(async () => {
    const [teamsRes, matchesRes] = await Promise.all([
      supabase.from("teams").select("id, name, logo_url"),
      supabase.from("matches").select("id, match_no, match_date, team_a_id, team_b_id, status").order("match_no", { ascending: true }),
    ]);
    if (teamsRes.data) setTeams(teamsRes.data as Team[]);
    if (matchesRes.data) setMatches(matchesRes.data as Match[]);
  }, []);

  useEffect(() => {
    load();
  }, [load]);
  useScoreUpdates(load);

  const team = teams.find((t) => t.id === myTeam);
  const next = myTeam ? nextMatchesFor(matches, myTeam, 2) : [];
  const teamOf = (id: string | null) => teams.find((t) => t.id === id);

  const save = (id: string) => {
    setMyTeam(id);
    alertsFollowTeam(id);
    setPicking(false);
    setNotice(null);
  };

  return (
    <section aria-label="Your team" className="mx-auto mb-8 max-w-2xl space-y-3">
      {notice && (
        <div role="status" className="flex items-center gap-3 rounded-2xl bg-[#231a63] p-3.5 shadow-[inset_0_0_0_1.5px_#8A3FE0]">
          {notice === "saved" && team ? (
            <TeamLogo name={team.name} src={team.logo_url} size={44} />
          ) : (
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#2f2580]">
              <ThumbsUp size={22} className="text-s4-sky" aria-hidden="true" />
            </span>
          )}
          <p className="min-w-0 flex-1 text-base leading-snug">
            <b className="block text-lg text-white">{notice === "saved" && team ? `${team.name} is your team` : "No problem"}</b>
            <span className="text-s4-sky">{notice === "saved" ? "Their next matches are below" : "You can add your team here any time"}</span>
          </p>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Close message"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-s4-lilac hover:bg-white/10"
          >
            <X size={22} aria-hidden="true" />
          </button>
        </div>
      )}

      <div className={auroraEdge}>
        <div className="flex items-center justify-between">
          <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold tracking-widest text-[#2a1a6a]">YOUR TEAM</span>
          {team && (
            <button type="button" onClick={() => setPicking(true)} className="min-h-[44px] px-2 text-base font-semibold text-s4-lilac underline underline-offset-4">
              Change
            </button>
          )}
        </div>

        {team ? (
          <>
            <button
              type="button"
              onClick={() => onOpenTeam?.(team.id)}
              className="mt-3 flex w-full items-center gap-4 rounded-2xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-s4-lilac"
            >
              <span className="rounded-full shadow-[0_0_0_3px_#1a1446,0_0_0_6px_#8A3FE0,0_0_22px_rgba(138,63,224,0.8)]">
                <TeamLogo name={team.name} src={team.logo_url} size={60} />
              </span>
              <span className="min-w-0">
                <span className="block text-2xl font-extrabold leading-tight text-white">{team.name}</span>
                <span className="block text-base text-s4-sky">Tap to see the squad</span>
              </span>
            </button>

            <p className="mb-2 mt-4 text-sm font-semibold tracking-wider text-s4-sky">NEXT MATCHES</p>
            {next.length === 0 ? (
              <p className="rounded-2xl bg-[#0D0B2A]/60 p-3.5 text-base text-s4-lilac">No matches left to play right now.</p>
            ) : (
              <ul className="space-y-2">
                {next.map((m) => {
                  const other = teamOf(m.team_a_id === team.id ? m.team_b_id : m.team_a_id);
                  return (
                    <li key={m.id} className="flex items-center gap-3 rounded-2xl bg-[#0D0B2A]/60 p-3">
                      <TeamLogo name={other?.name ?? "TBD"} src={other?.logo_url} size={40} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-lg font-bold text-white">vs {other?.name ?? "TBD"}</p>
                        <p className="text-base text-s4-lilac">
                          {m.status === "live" ? (
                            <b className="text-s4-blush">Live now</b>
                          ) : (
                            `${matchDayLabel(m.match_date)} · ${matchStartTime(m.match_date)}`
                          )}
                          {m.match_no ? ` · Match ${m.match_no}` : ""}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        ) : (
          <>
            <h2 className="mt-3 text-2xl font-extrabold text-white">Who do you support?</h2>
            <p className="mb-4 mt-1 text-base text-s4-lilac">Add your team to see their next matches right here.</p>
            <button type="button" onClick={() => setPicking(true)} className={bigButton}>
              <Plus aria-hidden="true" /> Add your team
            </button>
          </>
        )}
      </div>

      <TeamPicker open={picking} initial={myTeam} closeLabel="Cancel" onSave={save} onClose={() => setPicking(false)} />
    </section>
  );
};
