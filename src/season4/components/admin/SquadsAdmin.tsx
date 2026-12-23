import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit, Plus, Star, UserMinus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/season4/components/ui/card";
import { Button } from "@/season4/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Field, fieldClass, errorText, dialogClass, groupClass, panelClass, rowButtonClass, rowClass, rowStyle, type S4Team } from "./adminUi";
import { OwnerName } from "@/season4/components/s4/OwnerBadge";

const ROLES = ["Batsman", "Bowler", "All-Rounder", "Wicket Keeper", "Captain", "Vice-Captain"];

type Member = { id: string; team_id: string; role: string | null; is_key_player: boolean; person: { id: string; full_name: string; s3_player_id: string | null } };
type AddMode = "choose" | "season3" | "new" | "unassigned";
type Season3Player = { id: string; name: string; role: string | null; teams: { name: string } | null };

export const SquadsAdmin = ({ teams }: { teams: S4Team[] }) => {
  const qc = useQueryClient();
  const [teamId, setTeamId] = useState("");
  const [adding, setAdding] = useState<AddMode | null>(null);
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<Season3Player | null>(null);
  const [pickedPersonId, setPickedPersonId] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [keyPlayer, setKeyPlayer] = useState(false);
  const [editing, setEditing] = useState<(Member & { name: string; newTeamId: string }) | null>(null);

  const squads = useQuery({
    queryKey: ["s4-admin", "squads"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("s4_squad_members")
        .select("id, team_id, role, is_key_player, person:s4_people!inner(id, full_name, s3_player_id)")
        .order("created_at")
        .order("id");
      if (error) throw error;
      return data as unknown as Member[];
    },
  });
  const people = useQuery({
    queryKey: ["s4-admin", "people"],
    queryFn: async () => {
      const { data, error } = await supabase.from("s4_people").select("id, full_name, s3_player_id").order("full_name").order("id");
      if (error) throw error;
      return data;
    },
  });
  // Season 3 players are only read here, so an admin can pick the returning person themselves.
  const term = search.trim();
  const season3 = useQuery({
    queryKey: ["s4-admin", "season3-players", term],
    enabled: adding === "season3" && term.length >= 2,
    queryFn: async () => {
      const { data, error } = await supabase.from("players").select("id, name, role, teams(name)").ilike("name", `%${term.replace(/[%_]/g, "")}%`).order("name").order("id").limit(25);
      if (error) throw error;
      return data as unknown as Season3Player[];
    },
  });

  const members = (squads.data ?? []).filter((m) => m.team_id === teamId).sort((a, b) => a.person.full_name.localeCompare(b.person.full_name));
  const teamName = (id: string) => teams.find((t) => t.id === id)?.name ?? "Team";
  const squadOf = (personId: string) => squads.data?.find((m) => m.person.id === personId);
  const personForSeason3 = (s3Id: string) => people.data?.find((p) => p.s3_player_id === s3Id);
  const unassigned = (people.data ?? []).filter((p) => !squadOf(p.id));

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["s4-admin", "squads"] });
    qc.invalidateQueries({ queryKey: ["s4-admin", "people"] });
  };
  const closeAdd = () => {
    setAdding(null); setSearch(""); setPicked(null); setPickedPersonId(""); setName(""); setRole(""); setKeyPlayer(false);
  };

  const add = useMutation({
    mutationFn: async () => {
      if (!teamId) throw new Error("Choose a team first");
      let personId = "";
      if (adding === "unassigned") {
        if (!pickedPersonId) throw new Error("Choose a person");
        personId = pickedPersonId;
      } else {
        const fullName = name.trim();
        if (!fullName) throw new Error("Enter the player's name");
        if (adding === "season3") {
          if (!picked) throw new Error("Pick the Season 3 player first");
          const existing = personForSeason3(picked.id);
          if (existing) {
            const sq = squadOf(existing.id);
            if (sq) throw new Error(`${existing.full_name} is already in the ${teamName(sq.team_id)} squad. Move them from that squad instead.`);
            personId = existing.id;
          }
        }
        if (!personId) {
          const { data, error } = await supabase.from("s4_people").insert({ full_name: fullName, s3_player_id: adding === "season3" ? picked!.id : null }).select("id").single();
          if (error) throw error;
          personId = data.id;
        }
      }
      const { error } = await supabase.from("s4_squad_members").insert({ person_id: personId, team_id: teamId, role: role.trim() || null, is_key_player: keyPlayer });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Player added to the squad"); closeAdd(); refresh(); },
    onError: (e: any) => { toast.error(errorText(e)); refresh(); },
  });

  const saveEdit = useMutation({
    mutationFn: async (m: NonNullable<typeof editing>) => {
      const fullName = m.name.trim();
      if (!fullName) throw new Error("Enter the player's name");
      if (fullName !== m.person.full_name) {
        const { error } = await supabase.from("s4_people").update({ full_name: fullName }).eq("id", m.person.id);
        if (error) throw error;
      }
      const { error } = await supabase.from("s4_squad_members").update({ team_id: m.newTeamId, role: m.role?.trim() || null, is_key_player: m.is_key_player }).eq("id", m.id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Player saved"); setEditing(null); refresh(); },
    onError: (e: any) => toast.error(errorText(e)),
  });

  const removeFromSquad = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("s4_squad_members").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Removed from the squad"); setEditing(null); refresh(); },
    onError: (e: any) => toast.error(errorText(e)),
  });

  const roleList = (
    <datalist id="s4-roles">{ROLES.map((r) => <option key={r} value={r} />)}</datalist>
  );

  return (
    <Card className={panelClass}>
      <h2 className="s4-heading mb-4 text-2xl font-bold">Squads</h2>
      <Field label="Team" htmlFor="sq-team">
        <select id="sq-team" className={fieldClass} value={teamId} onChange={(e) => setTeamId(e.target.value)}>
          <option value="">Choose a team</option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>{t.name} ({(squads.data ?? []).filter((m) => m.team_id === t.id).length})</option>
          ))}
        </select>
      </Field>

      {squads.isError ? <p className="mt-3 text-sm text-destructive">Couldn't load the squads.</p> : null}

      {teamId ? (
        <>
          <div className="mt-4 flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">{members.length} {members.length === 1 ? "player" : "players"}</p>
            <Button className="h-11" onClick={() => setAdding("choose")}><Plus /> Add player</Button>
          </div>
          {members.length === 0 && !squads.isLoading ? <p className="mt-3 text-sm text-muted-foreground">No players in this squad yet.</p> : null}
          <ul className="mt-3 space-y-2">
            {members.map((m, i) => (
              <li key={m.id} style={rowStyle(i, members.length)} className={cn(rowClass, "flex items-center gap-3")}>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 truncate font-medium">
                    {m.is_key_player ? <Star className="size-4 shrink-0 fill-s4-sky text-s4-sky" aria-label="Key player" /> : null}
                    <span className="truncate"><OwnerName name={m.person.full_name} /></span>
                  </p>
                  <p className="text-sm text-s4-lilac">{m.role || "No role set"} · {m.person.s3_player_id ? "Returning from Season\u00a03" : "New in Season\u00a04"}</p>
                </div>
                <Button size="icon" variant="outline" className={rowButtonClass} aria-label={`Edit ${m.person.full_name}`} onClick={() => setEditing({ ...m, name: m.person.full_name, newTeamId: m.team_id })}>
                  <Edit />
                </Button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">Choose a team to see and edit its Season 4 squad.</p>
      )}

      {/* Add player */}
      <Dialog open={!!adding} onOpenChange={(o) => !o && closeAdd()}>
        <DialogContent className={cn(dialogClass, "max-h-[90dvh] overflow-y-auto")}>
          <DialogHeader><DialogTitle>Add to {teamName(teamId)}</DialogTitle></DialogHeader>
          {roleList}
          {adding === "choose" ? (
            <div className="space-y-2">
              <Button className="h-12 w-full" onClick={() => setAdding("season3")}>Returning from Season 3</Button>
              <Button className="h-12 w-full" variant="outline" onClick={() => setAdding("new")}>New player</Button>
              {unassigned.length > 0 ? <Button className="h-12 w-full" variant="outline" onClick={() => setAdding("unassigned")}>Already added, without a team ({unassigned.length})</Button> : null}
              <p className="text-sm text-s4-lilac">Players are never matched by name automatically. For a returning player, you pick the Season 3 person yourself.</p>
            </div>
          ) : null}

          {adding === "season3" && !picked ? (
            <div className="space-y-3">
              <Field label="Search Season 3 players" htmlFor="sq-search" hint="Type at least 2 letters, then tap the right person.">
                <input id="sq-search" className={fieldClass} value={search} onChange={(e) => setSearch(e.target.value)} autoComplete="off" />
              </Field>
              {season3.isFetching ? <p className="text-sm text-muted-foreground">Searching…</p> : null}
              {season3.data?.length === 0 ? <p className="text-sm text-muted-foreground">No Season 3 player found with that name.</p> : null}
              <ul className="space-y-2">
                {season3.data?.map((p) => {
                  const linked = personForSeason3(p.id);
                  const sq = linked ? squadOf(linked.id) : undefined;
                  return (
                    <li key={p.id}>
                      <button type="button" disabled={!!sq} className="s4-admin-key min-h-11 w-full rounded-xl p-3 text-left disabled:opacity-50"
                        onClick={() => { setPicked(p); setName(linked?.full_name ?? p.name); setRole(p.role ?? ""); }}>
                        <span className="block font-medium">{p.name}</span>
                        <span className="block text-sm text-s4-lilac">Season 3: {p.teams?.name ?? "no team"}{p.role ? ` · ${p.role}` : ""}{sq ? ` · already in ${teamName(sq.team_id)}` : ""}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}

          {adding === "unassigned" ? (
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
              <Field label="Person" htmlFor="sq-person">
                <select id="sq-person" className={fieldClass} value={pickedPersonId} onChange={(e) => setPickedPersonId(e.target.value)}>
                  <option value="">Choose a person</option>
                  {unassigned.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}
                </select>
              </Field>
              <Field label="Role" htmlFor="sq-role-u"><input id="sq-role-u" list="s4-roles" className={fieldClass} value={role} onChange={(e) => setRole(e.target.value)} /></Field>
              <Button type="submit" className="h-11 w-full" disabled={add.isPending}>{add.isPending ? "Saving…" : "Add to squad"}</Button>
            </form>
          ) : null}

          {adding === "new" || (adding === "season3" && picked) ? (
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
              {picked ? (
                <p className={cn(groupClass, "text-sm")}>
                  Returning player: <span className="font-medium">{picked.name}</span> (Season 3: {picked.teams?.name ?? "no team"}).{" "}
                  <button type="button" className="underline" onClick={() => setPicked(null)}>Pick someone else</button>
                </p>
              ) : null}
              <Field label="Player name" htmlFor="sq-name"><input id="sq-name" className={fieldClass} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" /></Field>
              <Field label="Role" htmlFor="sq-role"><input id="sq-role" list="s4-roles" className={fieldClass} value={role} onChange={(e) => setRole(e.target.value)} /></Field>
              <label className="flex min-h-11 items-center gap-3 text-sm">
                <input type="checkbox" className="size-5" checked={keyPlayer} onChange={(e) => setKeyPlayer(e.target.checked)} /> Key player
              </label>
              <Button type="submit" className="h-11 w-full" disabled={add.isPending}>{add.isPending ? "Saving…" : "Add to squad"}</Button>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Edit / move / remove */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className={cn(dialogClass, "max-h-[90dvh] overflow-y-auto")}>
          <DialogHeader><DialogTitle>Edit player</DialogTitle></DialogHeader>
          {roleList}
          {editing ? (
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); saveEdit.mutate(editing); }}>
              <Field label="Player name" htmlFor="sq-ename"><input id="sq-ename" className={fieldClass} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></Field>
              <Field label="Role" htmlFor="sq-erole"><input id="sq-erole" list="s4-roles" className={fieldClass} value={editing.role ?? ""} onChange={(e) => setEditing({ ...editing, role: e.target.value })} /></Field>
              <Field label="Season 4 team" htmlFor="sq-eteam" hint="Change this to move the player to another team.">
                <select id="sq-eteam" className={fieldClass} value={editing.newTeamId} onChange={(e) => setEditing({ ...editing, newTeamId: e.target.value })}>
                  {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </Field>
              <label className="flex min-h-11 items-center gap-3 text-sm">
                <input type="checkbox" className="size-5" checked={editing.is_key_player} onChange={(e) => setEditing({ ...editing, is_key_player: e.target.checked })} /> Key player
              </label>
              <Button type="submit" className="h-11 w-full" disabled={saveEdit.isPending}>{saveEdit.isPending ? "Saving…" : "Save"}</Button>
              <Button type="button" variant="destructive" className="h-11 w-full" disabled={removeFromSquad.isPending}
                onClick={() => confirm(`Remove ${editing.person.full_name} from the ${teamName(editing.team_id)} squad? Their record and any match stats are kept.`) && removeFromSquad.mutate(editing.id)}>
                <UserMinus /> Remove from squad
              </Button>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </Card>
  );
};
