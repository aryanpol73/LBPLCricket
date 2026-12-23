import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, ChevronRight, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/season4/components/ui/card";
import { Button } from "@/season4/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PlayerAvatar } from "@/season4/components/s4/PlayerAvatar";
import { PROFILE_COLUMNS, PROFILES_KEY, removePhoto, savePhoto, type PersonProfile } from "@/season4/data/profiles";
import { instagramHandle, instagramUrl } from "@/season4/lib/profile";
import { cn } from "@/lib/utils";
import { Field, fieldClass, errorText, dialogClass, panelClass, rowClass, rowStyle, type S4Team } from "./adminUi";
import { OwnerName } from "@/season4/components/s4/OwnerBadge";
import { DrivePhotoImport } from "./DrivePhotoImport";

type Draft = { full_name: string; nickname: string; s3_team_name: string; city: string; instagram: string };
type Membership = { person_id: string; team_id: string };

const NO_TEAM = "none";

/**
 * Player profiles: the details players send in through the form (name, nickname, photo,
 * Season 3 team, city, Instagram). Season 4 team and role stay in the Squads tab.
 */
export const ProfilesAdmin = ({ teams }: { teams: S4Team[] }) => {
  const qc = useQueryClient();
  const [teamFilter, setTeamFilter] = useState("");
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const people = useQuery({
    queryKey: ["s4-admin", "profiles"],
    queryFn: async () => {
      const { data, error } = await supabase.from("s4_people").select(PROFILE_COLUMNS).order("full_name").order("id");
      if (error) throw error;
      return data as PersonProfile[];
    },
  });
  const squads = useQuery({
    queryKey: ["s4-admin", "profile-squads"],
    queryFn: async () => {
      const { data, error } = await supabase.from("s4_squad_members").select("person_id, team_id");
      if (error) throw error;
      return data as Membership[];
    },
  });
  // Season 3 team of players linked to Season 3, offered as the starting answer. Read only.
  const linkedIds = useMemo(() => (people.data ?? []).map((p) => p.s3_player_id).filter((id): id is string => !!id), [people.data]);
  const season3Teams = useQuery({
    queryKey: ["s4-admin", "profile-s3-teams", linkedIds.length],
    enabled: linkedIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.from("players").select("id, teams(name)").in("id", linkedIds);
      if (error) throw error;
      return new Map((data as unknown as { id: string; teams: { name: string } | null }[]).map((p) => [p.id, p.teams?.name ?? ""]));
    },
  });

  const teamName = (id?: string) => teams.find((t) => t.id === id)?.name;
  const teamOf = (personId: string) => squads.data?.find((m) => m.person_id === personId)?.team_id;
  const term = search.trim().toLowerCase();
  const list = (people.data ?? []).filter((p) => {
    const t = teamOf(p.id);
    if (teamFilter === NO_TEAM ? !!t : teamFilter && t !== teamFilter) return false;
    return !term || p.full_name.toLowerCase().includes(term) || (p.nickname ?? "").toLowerCase().includes(term);
  });
  const withPhoto = list.filter((p) => p.photo_url).length;
  const current = people.data?.find((p) => p.id === openId) ?? null;

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["s4-admin", "profiles"] });
    qc.invalidateQueries({ queryKey: ["s4-admin", "people"] });
    qc.invalidateQueries({ queryKey: ["s4-admin", "squads"] });
    qc.invalidateQueries({ queryKey: PROFILES_KEY });
  };

  const open = (p: PersonProfile) => {
    setOpenId(p.id);
    setDraft({
      full_name: p.full_name,
      nickname: p.nickname ?? "",
      s3_team_name: p.s3_team_name ?? (p.s3_player_id ? season3Teams.data?.get(p.s3_player_id) ?? "" : ""),
      city: p.city ?? "",
      instagram: p.instagram_url ?? "",
    });
  };
  const close = () => { setOpenId(null); setDraft(null); };

  const save = useMutation({
    mutationFn: async () => {
      if (!current || !draft) return;
      const fullName = draft.full_name.trim();
      if (!fullName) throw new Error("Enter the player's full name");
      const insta = instagramUrl(draft.instagram);
      if (insta === null) throw new Error("Instagram: enter the username (like @name) or the profile link");
      const blank = (s: string) => s.trim() || null;
      const { error } = await supabase
        .from("s4_people")
        .update({ full_name: fullName, nickname: blank(draft.nickname), s3_team_name: blank(draft.s3_team_name), city: blank(draft.city), instagram_url: insta || null })
        .eq("id", current.id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Profile saved"); close(); refresh(); },
    onError: (e: Error) => toast.error(errorText(e)),
  });

  const upload = useMutation({
    mutationFn: async (file: File) => {
      if (!current) return;
      if (!file.type.startsWith("image/")) throw new Error("Choose a photo file");
      await savePhoto(current.id, file, current.photo_url);
    },
    onSuccess: () => { toast.success("Photo saved"); refresh(); },
    onError: (e: Error) => toast.error(errorText(e)),
  });

  const remove = useMutation({
    mutationFn: async () => { if (current) await removePhoto(current.id, current.photo_url); },
    onSuccess: () => { toast.success("Photo removed"); refresh(); },
    onError: (e: Error) => toast.error(errorText(e)),
  });

  const missingColumns = people.isError && /column|photo_url|nickname/i.test(String((people.error as Error)?.message));

  return (
    <Card className={panelClass}>
      <h2 className="s4-heading text-2xl font-bold">Player profiles</h2>
      <p className="mb-4 mt-1 text-sm text-muted-foreground">Fill in each player's details and photo from the form. New players are added in the Squads tab first.</p>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Team" htmlFor="pr-team">
          <select id="pr-team" className={fieldClass} value={teamFilter} onChange={(e) => setTeamFilter(e.target.value)}>
            <option value="">All players</option>
            {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            <option value={NO_TEAM}>Without a team</option>
          </select>
        </Field>
        <Field label="Find a player" htmlFor="pr-search">
          <input id="pr-search" className={fieldClass} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Type a name" autoComplete="off" />
        </Field>
      </div>

      {people.data && !missingColumns ? (
        <DrivePhotoImport people={people.data} teamLabel={(id) => teamName(teamOf(id)) ?? ""} onSaved={refresh} />
      ) : null}

      {missingColumns ? (
        <p className="mt-4 rounded-lg border border-destructive/50 p-3 text-sm">The profile fields aren't in the database yet. Run the player profiles SQL in Lovable first.</p>
      ) : people.isError ? (
        <p className="mt-4 text-sm text-destructive">Couldn't load the players.</p>
      ) : null}

      {people.data ? (
        <p className="mt-4 text-sm text-muted-foreground">{list.length} {list.length === 1 ? "player" : "players"} · {withPhoto} with a photo</p>
      ) : null}

      <ul className="mt-3 space-y-2">
        {list.map((p, i) => (
          <li key={p.id}>
            <button type="button" onClick={() => open(p)} style={rowStyle(i, list.length)} className={cn(rowClass, "flex min-h-16 w-full items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring")}>
              <PlayerAvatar name={p.full_name} photoUrl={p.photo_url} className="h-12 w-12 bg-s4-ground/60" textClassName="text-base font-bold" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium"><OwnerName name={p.full_name} />{p.nickname ? <span className="text-muted-foreground"> · "{p.nickname}"</span> : null}</span>
                <span className="block truncate text-sm text-s4-lilac">
                  {teamName(teamOf(p.id)) ?? "No team"} · {p.photo_url ? "Photo added" : "No photo yet"}
                </span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      {people.data && list.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No players match.</p> : null}

      <Dialog open={!!current} onOpenChange={(o) => !o && close()}>
        <DialogContent className={cn(dialogClass, "max-h-[90dvh] overflow-y-auto")}>
          <DialogHeader><DialogTitle>{current ? <OwnerName name={current.full_name} /> : null}</DialogTitle></DialogHeader>
          {current && draft ? (
            <div className="space-y-4">
              <div className="flex flex-col items-center gap-3">
                <PlayerAvatar name={current.full_name} photoUrl={current.photo_url} className="h-32 w-32 bg-primary/20 ring-2 ring-secondary/50" textClassName="text-4xl font-bold" />
                <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) upload.mutate(f); }} />
                <div className="flex w-full gap-2">
                  <Button type="button" className="h-12 flex-1" disabled={upload.isPending || remove.isPending} onClick={() => fileInput.current?.click()}>
                    <Camera /> {upload.isPending ? "Uploading…" : current.photo_url ? "Change photo" : "Upload photo"}
                  </Button>
                  {current.photo_url ? (
                    <Button type="button" variant="outline" className="h-12" aria-label="Remove photo" disabled={upload.isPending || remove.isPending}
                      onClick={() => confirm(`Remove ${current.full_name}'s photo?`) && remove.mutate()}>
                      <Trash2 />
                    </Button>
                  ) : null}
                </div>
                <p className="text-center text-sm text-s4-lilac">The photo is cropped to a square around the face area and saved straight away.</p>
              </div>

              <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
                <Field label="Full name" htmlFor="pr-name"><input id="pr-name" className={fieldClass} value={draft.full_name} onChange={(e) => setDraft({ ...draft, full_name: e.target.value })} maxLength={80} /></Field>
                <Field label="Nickname (optional)" htmlFor="pr-nick"><input id="pr-nick" className={fieldClass} value={draft.nickname} onChange={(e) => setDraft({ ...draft, nickname: e.target.value })} maxLength={60} /></Field>
                <Field label="Season 4 team" htmlFor="pr-s4team" hint="Change the team in the Squads tab.">
                  <input id="pr-s4team" className={fieldClass} value={teamName(teamOf(current.id)) ?? "No team yet"} readOnly disabled />
                </Field>
                <Field label="Season 3 team" htmlFor="pr-s3team" hint="Leave empty if they didn't play Season 3.">
                  <input id="pr-s3team" className={fieldClass} value={draft.s3_team_name} onChange={(e) => setDraft({ ...draft, s3_team_name: e.target.value })} maxLength={80} />
                </Field>
                <Field label="Current city" htmlFor="pr-city"><input id="pr-city" className={fieldClass} value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} maxLength={80} /></Field>
                <Field label="Instagram (optional)" htmlFor="pr-insta" hint={instagramHandle(instagramUrl(draft.instagram) || null) ? `Shows as ${instagramHandle(instagramUrl(draft.instagram))}` : "Username like @name, or the profile link."}>
                  <input id="pr-insta" className={fieldClass} value={draft.instagram} onChange={(e) => setDraft({ ...draft, instagram: e.target.value })} autoComplete="off" autoCapitalize="none" maxLength={200} />
                </Field>
                <Button type="submit" className="h-12 w-full" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save details"}</Button>
              </form>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </Card>
  );
};
