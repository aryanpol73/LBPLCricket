import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/season4/components/ui/card";
import { Button } from "@/season4/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Field, fieldClass, errorText, wholeNumber, dialogClass, panelClass, rowButtonClass, rowClass, rowStyle, type S4Team } from "./adminUi";

type Form = { id?: string; team_id: string; round: string; group_name: string; matches_played: string; wins: string; losses: string; ties: string; net_run_rate: string; points: string };
const blank: Form = { team_id: "", round: "1", group_name: "", matches_played: "0", wins: "0", losses: "0", ties: "0", net_run_rate: "0", points: "0" };

export const PointsAdmin = ({ teams }: { teams: S4Team[] }) => {
  const qc = useQueryClient();
  const [form, setForm] = useState<Form | null>(null);

  const rows = useQuery({
    queryKey: ["s4-admin", "points"],
    queryFn: async () => {
      const { data, error } = await supabase.from("s4_points_table").select("*").order("round").order("group_name").order("points", { ascending: false }).order("id");
      if (error) throw error;
      return data;
    },
  });
  const teamName = (id: string) => teams.find((t) => t.id === id)?.name ?? "Team";

  const save = useMutation({
    mutationFn: async (f: Form) => {
      const nums = { round: wholeNumber(f.round), matches_played: wholeNumber(f.matches_played), wins: wholeNumber(f.wins), losses: wholeNumber(f.losses), ties: wholeNumber(f.ties), points: wholeNumber(f.points) };
      const nrr = Number(f.net_run_rate.trim() === "" ? "0" : f.net_run_rate);
      if (!f.team_id) throw new Error("Choose a team");
      if (Object.values(nums).some((n) => n === null) || !nums.round) throw new Error("Round, played, won, lost, tied and points must be whole numbers");
      if (!Number.isFinite(nrr)) throw new Error("Net run rate must be a number, e.g. 1.25 or -0.4");
      if (nums.wins! + nums.losses! + nums.ties! > nums.matches_played!) throw new Error("Won + lost + tied can't be more than played");
      const row = { team_id: f.team_id, group_name: f.group_name.trim() || null, net_run_rate: nrr, round: nums.round!, matches_played: nums.matches_played!, wins: nums.wins!, losses: nums.losses!, ties: nums.ties!, points: nums.points! };
      // one row per team per round: saving again replaces that row
      const { error } = await supabase.from("s4_points_table").upsert(row, { onConflict: "team_id,round" });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Points saved");
      setForm(null);
      qc.invalidateQueries({ queryKey: ["s4-admin", "points"] });
    },
    onError: (e: any) => toast.error(errorText(e)),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("s4_points_table").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Row deleted");
      qc.invalidateQueries({ queryKey: ["s4-admin", "points"] });
    },
    onError: (e: any) => toast.error(errorText(e)),
  });

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm((f) => (f ? { ...f, [k]: e.target.value } : f));

  return (
    <Card className={panelClass}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="s4-heading text-2xl font-bold">Points table corrections</h2>
        <Button onClick={() => setForm({ ...blank })} className="h-11">
          <Plus /> Add correction
        </Button>
      </div>
      <p className="mb-4 rounded-lg border border-s4-mint/40 bg-s4-mint/10 p-3 text-base">
        The points table now fills in by itself from finished matches: points, won, lost and net run rate.
        Groups come from the fixtures. You don't need to type anything here. Add a correction only to change a
        team's numbers (for example a points penalty). A correction replaces that team's numbers for that round,
        so delete it to go back to the automatic numbers.
      </p>

      {rows.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : null}
      {rows.isError ? <p className="text-sm text-destructive">Couldn't load the points table.</p> : null}
      {rows.data?.length === 0 ? <p className="text-sm text-muted-foreground">No corrections. The table is fully automatic.</p> : null}

      <ul className="space-y-2">
        {rows.data?.map((r, i, all) => (
          <li key={r.id} style={rowStyle(i, all.length)} className={cn(rowClass, "flex items-center gap-3")}>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{teamName(r.team_id)}</p>
              <p className="text-sm text-s4-lilac">
                Round {r.round}{r.group_name ? ` · Group ${r.group_name}` : ""} · P {r.matches_played} · W {r.wins} · L {r.losses} · T {r.ties} · NRR {Number(r.net_run_rate).toFixed(2)}
              </p>
            </div>
            <span className="font-score text-lg text-white">{r.points}</span>
            <Button size="icon" variant="outline" className={rowButtonClass} aria-label={`Edit ${teamName(r.team_id)} round ${r.round}`}
              onClick={() => setForm({ id: r.id, team_id: r.team_id, round: String(r.round), group_name: r.group_name ?? "", matches_played: String(r.matches_played), wins: String(r.wins), losses: String(r.losses), ties: String(r.ties), net_run_rate: String(r.net_run_rate), points: String(r.points) })}>
              <Edit />
            </Button>
            <Button size="icon" variant="destructive" className="h-11 w-11" aria-label={`Delete ${teamName(r.team_id)} round ${r.round}`}
              onClick={() => confirm(`Delete the round ${r.round} row for ${teamName(r.team_id)}?`) && remove.mutate(r.id)}>
              <Trash2 />
            </Button>
          </li>
        ))}
      </ul>

      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className={cn(dialogClass, "max-h-[90dvh] overflow-y-auto")}>
          <DialogHeader>
            <DialogTitle>{form?.id ? "Edit correction" : "Add correction"}</DialogTitle>
          </DialogHeader>
          {form ? (
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate(form); }}>
              <Field label="Team" htmlFor="pt-team">
                <select id="pt-team" className={fieldClass} value={form.team_id} onChange={set("team_id")} disabled={!!form.id}>
                  <option value="">Choose a team</option>
                  {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Round" htmlFor="pt-round"><input id="pt-round" inputMode="numeric" className={fieldClass} value={form.round} onChange={set("round")} disabled={!!form.id} /></Field>
                <Field label="Group" htmlFor="pt-group"><input id="pt-group" className={fieldClass} value={form.group_name} onChange={set("group_name")} placeholder="e.g. A" /></Field>
                <Field label="Played" htmlFor="pt-played"><input id="pt-played" inputMode="numeric" className={fieldClass} value={form.matches_played} onChange={set("matches_played")} /></Field>
                <Field label="Won" htmlFor="pt-won"><input id="pt-won" inputMode="numeric" className={fieldClass} value={form.wins} onChange={set("wins")} /></Field>
                <Field label="Lost" htmlFor="pt-lost"><input id="pt-lost" inputMode="numeric" className={fieldClass} value={form.losses} onChange={set("losses")} /></Field>
                <Field label="Tied" htmlFor="pt-tied"><input id="pt-tied" inputMode="numeric" className={fieldClass} value={form.ties} onChange={set("ties")} /></Field>
                <Field label="Net run rate" htmlFor="pt-nrr"><input id="pt-nrr" inputMode="text" className={fieldClass} value={form.net_run_rate} onChange={set("net_run_rate")} /></Field>
                <Field label="Points" htmlFor="pt-points"><input id="pt-points" inputMode="numeric" className={fieldClass} value={form.points} onChange={set("points")} /></Field>
              </div>
              <Button type="submit" className="h-11 w-full" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save"}</Button>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </Card>
  );
};
