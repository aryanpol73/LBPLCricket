import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Search, Users, X } from "lucide-react";
import { supabase } from "@/season4/data/client";
import { usePeopleProfiles } from "@/season4/data/profiles";
import { useScoreUpdates } from "@/season4/data/useScoreUpdates";
import { PlayerProfileDialog } from "@/season4/components/PlayerProfileDialog";
import { PlayerAvatar } from "@/season4/components/s4/PlayerAvatar";
import { OwnerName } from "@/season4/components/s4/OwnerBadge";
import { rowGlow } from "@/season4/lib/statsGlow";
import { directoryColour, filterDirectory, groupByLetter, playerLine, type DirectoryPlayer } from "@/season4/lib/playerDirectory";

type PlayerRecord = DirectoryPlayer & { teams?: { name?: string | null } | null; [key: string]: unknown };
type TeamOption = { id: string; name: string };

/** Every Season 4 player, A to Z, with a search box and a team picker. Tapping a name opens their page. */
const Players = () => {
  const [players, setPlayers] = useState<PlayerRecord[]>([]);
  const [teams, setTeams] = useState<TeamOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [teamId, setTeamId] = useState("all");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [selected, setSelected] = useState<any>(null);
  const profiles = usePeopleProfiles().data;

  const load = async () => {
    const [p, t] = await Promise.all([
      supabase.from("players").select("*, teams(name, logo_url)").order("name", { ascending: true }),
      supabase.from("teams").select("id, name").order("name", { ascending: true }),
    ]);
    const rows = ((p.data ?? []) as unknown as PlayerRecord[]).map((r) => ({ ...r, team_name: r.teams?.name ?? null }));
    setPlayers(rows);
    setTeams((t.data ?? []) as TeamOption[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  // Runs and wickets on each row follow the live score
  useScoreUpdates(() => load());

  // Only offer teams that have players
  const teamOptions = useMemo(() => teams.filter((t) => players.some((p) => p.team_id === t.id)), [teams, players]);
  const shown = useMemo(() => filterDirectory(players, query, teamId), [players, query, teamId]);
  const groups = useMemo(() => groupByLetter(shown), [shown]);
  const teamCount = new Set(players.map((p) => p.team_id).filter(Boolean)).size;

  let index = 0;

  return (
    <div className="min-h-screen s4-page-glow">
      <div className="container mx-auto max-w-3xl px-4 py-6 pb-28 md:py-8">
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-2xl border border-s4-sky/35 bg-s4-royal/15 p-3">
            <Users className="text-s4-sky" size={30} />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white md:text-4xl">Players</h1>
            <p className="text-base text-s4-sky">
              {loading ? "Loading players…" : `${players.length} players${teamCount ? ` · ${teamCount} teams` : ""}`}
            </p>
          </div>
        </div>

        <label className="relative mb-3 block">
          <span className="sr-only">Search by player name</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 text-[#B9B3E6]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by player name"
            className="h-14 w-full rounded-2xl border-[1.5px] border-s4-sky/40 bg-[#16123C] pl-14 pr-14 text-lg text-white placeholder:text-[#B9B3E6] focus:border-s4-sky focus:outline-none focus:ring-2 focus:ring-s4-sky/40 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-white/80 hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </label>

        <label className="relative mb-2 flex h-14 items-center rounded-2xl border border-white/15 bg-[#16123C] px-4 text-lg">
          <span className="mr-3 text-[#B9B3E6]">Team</span>
          <select
            value={teamId}
            onChange={(e) => setTeamId(e.target.value)}
            className="h-full flex-1 appearance-none bg-transparent pr-8 font-semibold text-white focus:outline-none"
          >
            <option value="all" className="bg-[#16123C]">All teams</option>
            {teamOptions.map((t) => (
              <option key={t.id} value={t.id} className="bg-[#16123C]">
                {t.name}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-4 h-5 w-5 text-s4-sky" />
        </label>

        {!loading && shown.length === 0 && (
          <div className="mt-8 rounded-2xl border border-white/10 bg-[#131038] p-6 text-center">
            <p className="text-xl font-semibold text-white">No player found</p>
            <p className="mt-1 text-base text-white/80">
              {players.length === 0 ? "Players appear here once the squads are added." : "Check the spelling, or choose All teams."}
            </p>
          </div>
        )}

        {groups.map((g) => (
          <section key={g.letter} aria-label={`Players starting with ${g.letter}`}>
            <h2 className="mx-1 mb-2 mt-5 text-lg font-extrabold text-s4-sky">{g.letter}</h2>
            <div className="space-y-2.5">
              {g.players.map((p) => {
                const colour = directoryColour(index++);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelected(p)}
                    className="flex min-h-[76px] w-full items-center gap-3.5 rounded-2xl px-3.5 py-3 text-left text-white transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                    style={{ background: rowGlow(colour), border: `1px solid ${colour}55` }}
                  >
                    <PlayerAvatar
                      name={p.name}
                      photoUrl={profiles?.get(p.id)?.photo_url}
                      className="h-12 w-12 border-2 border-white/25 bg-[#0D0B2A]/45"
                      textClassName="text-base font-extrabold text-white"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-lg font-semibold">
                        <OwnerName name={p.name} />
                      </span>
                      <span className="block truncate text-[15px] text-white/90">{playerLine(p)}</span>
                    </span>
                    <ChevronRight className="h-7 w-7 shrink-0 text-white/80" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <PlayerProfileDialog player={selected} open={!!selected} onOpenChange={(open) => !open && setSelected(null)} />
    </div>
  );
};

export default Players;
