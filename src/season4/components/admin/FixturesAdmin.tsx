import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/season4/components/ui/card";
import { Button } from "@/season4/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Field, fieldClass, errorText, dialogClass, panelClass, rowButtonClass, rowClass, rowStyle, type S4Team } from "./adminUi";

/** ISO timestamp -> "2027-01-02T07:00" in India time, for a datetime-local box. */
export const toIstInput = (iso: string) => new Date(new Date(iso).getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 16);
/** "2027-01-02T07:00" typed in India time -> ISO timestamp. */
export const fromIstInput = (local: string) => new Date(`${local}:00+05:30`).toISOString();

const istLabel = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).format(new Date(iso));

type Form = { id: string; match_no: number; team_a_id: string; team_b_id: string; when: string; group_name: string; status: string; venue: string; youtube_stream_url: string; video_highlight_url: string; hasStats: boolean };

export const FixturesAdmin = ({ teams }: { teams: S4Team[] }) => {
  const qc = useQueryClient();
  const [form, setForm] = useState<Form | null>(null);

  const matches = useQuery({
    queryKey: ["s4-admin", "matches"],
    queryFn: async () => {
      const { data, error } = await supabase.from("s4_matches").select("*").order("match_no");
      if (error) throw error;
      return data;
    },
  });
  const teamName = (id: string | null) => (id ? teams.find((t) => t.id === id)?.name ?? "Team" : "TBD");

  const open = async (m: NonNullable<typeof matches.data>[number]) => {
    const { count } = await supabase.from("s4_player_match_stats").select("id", { count: "exact", head: true }).eq("match_id", m.id);
    setForm({ id: m.id, match_no: m.match_no, team_a_id: m.team_a_id ?? "", team_b_id: m.team_b_id ?? "", when: toIstInput(m.match_date), group_name: m.group_name ?? "", status: m.status, venue: m.venue ?? "", youtube_stream_url: m.youtube_stream_url ?? "", video_highlight_url: m.video_highlight_url ?? "", hasStats: (count ?? 0) > 0 || !!m.winner_id || !!m.player_of_match_id });
  };

  const save = useMutation({
    mutationFn: async (f: Form) => {
      if (f.team_a_id && f.team_a_id === f.team_b_id) throw new Error("Choose two different teams");
      if (!f.when) throw new Error("Choose the match time");
      const { error } = await supabase
        .from("s4_matches")
        .update({ team_a_id: f.team_a_id || null, team_b_id: f.team_b_id || null, match_date: fromIstInput(f.when), group_name: f.group_name.trim() || null, status: f.status, venue: f.venue.trim() || null, youtube_stream_url: f.youtube_stream_url.trim() || null, video_highlight_url: f.video_highlight_url.trim() || null })
        .eq("id", f.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Fixture saved");
      setForm(null);
      qc.invalidateQueries({ queryKey: ["s4-admin", "matches"] });
    },
    onError: (e: any) => toast.error(errorText(e)),
  });

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm((f) => (f ? { ...f, [k]: e.target.value } : f));

  return (
    <Card className={panelClass}>
      <h2 className="s4-heading mb-4 text-2xl font-bold">Fixtures</h2>
      {matches.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : null}
      {matches.isError ? <p className="text-sm text-destructive">Couldn't load the fixtures.</p> : null}
      <ul className="space-y-2">
        {matches.data?.map((m, i, all) => (
          <li key={m.id} style={rowStyle(i, all.length)} className={cn(rowClass, "flex items-center gap-3")}>
            <span className="font-score w-8 shrink-0 text-center text-lg text-white">{m.match_no}</span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-snug">{teamName(m.team_a_id)} vs {teamName(m.team_b_id)}</p>
              <p className="text-sm text-s4-lilac">{istLabel(m.match_date)} · {m.status}{m.group_name ? ` · Group ${m.group_name}` : ""}</p>
            </div>
            <Button size="icon" variant="outline" className={rowButtonClass} aria-label={`Edit match ${m.match_no}`} onClick={() => open(m)}>
              <Edit />
            </Button>
          </li>
        ))}
      </ul>

      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className={cn(dialogClass, "max-h-[90dvh] overflow-y-auto")}>
          <DialogHeader>
            <DialogTitle>Match {form?.match_no}</DialogTitle>
          </DialogHeader>
          {form ? (
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save.mutate(form); }}>
              {form.hasStats ? <p className="text-sm text-s4-lilac">This match has a scorecard, winner or player of the match, so its teams can't be changed. Clear those in Scorecards first.</p> : null}
              <Field label="Team A" htmlFor="fx-a">
                <select id="fx-a" className={fieldClass} value={form.team_a_id} onChange={set("team_a_id")} disabled={form.hasStats}>
                  <option value="">TBD</option>
                  {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </Field>
              <Field label="Team B" htmlFor="fx-b">
                <select id="fx-b" className={fieldClass} value={form.team_b_id} onChange={set("team_b_id")} disabled={form.hasStats}>
                  <option value="">TBD</option>
                  {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </Field>
              <Field label="Start time (India time)" htmlFor="fx-when"><input id="fx-when" type="datetime-local" className={fieldClass} value={form.when} onChange={set("when")} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Group" htmlFor="fx-group"><input id="fx-group" className={fieldClass} value={form.group_name} onChange={set("group_name")} placeholder="A–F, or 1–4" /></Field>
                <Field label="Status" htmlFor="fx-status">
                  <select id="fx-status" className={fieldClass} value={form.status} onChange={set("status")}>
                    <option value="upcoming">Upcoming</option>
                    <option value="live">Live</option>
                    <option value="completed">Completed</option>
                  </select>
                </Field>
              </div>
              <Field label="Venue" htmlFor="fx-venue"><input id="fx-venue" className={fieldClass} value={form.venue} onChange={set("venue")} /></Field>
              <Field label="Live stream link" htmlFor="fx-yt"><input id="fx-yt" type="url" inputMode="url" className={fieldClass} value={form.youtube_stream_url} onChange={set("youtube_stream_url")} /></Field>
              <Field label="Highlights link" htmlFor="fx-hl"><input id="fx-hl" type="url" inputMode="url" className={fieldClass} value={form.video_highlight_url} onChange={set("video_highlight_url")} /></Field>
              <Button type="submit" className="h-11 w-full" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save"}</Button>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </Card>
  );
};
