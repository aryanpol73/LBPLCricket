import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/season4/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { OwnerName } from "@/season4/components/s4/OwnerBadge";
import { LBPL_RULES } from "@/season4/lib/liveScoring";
import { cn } from "@/lib/utils";
import { dialogClass } from "./adminUi";

export const FULL_SIDE = LBPL_RULES.players_per_side;

export type SquadPlayer = { id: string; full_name: string; role: string | null };

interface Props {
  teams: { id: string; name: string }[];
  squadOf: (teamId: string) => SquadPlayer[];
  /** Who is ticked now, team id → person ids */
  ticked: Record<string, string[]>;
  /** Already batted, bowled or fielded in this match: can't be unticked */
  locked?: Set<string>;
  /** The Playing 11 this team used in its latest other match */
  lastUsed?: (teamId: string) => string[] | undefined;
  disabled?: boolean;
  onSave: (teamId: string, ids: string[]) => void;
}

/** One big button per team that opens its squad as a tick list. */
export const PlayingElevenPicker = ({ teams, squadOf, ticked, locked, lastUsed, disabled, onSave }: Props) => {
  const [teamId, setTeamId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Set<string>>(new Set());

  const open = (id: string) => {
    const squad = squadOf(id).map((p) => p.id);
    // Nothing ticked yet: a squad of 11 or fewer starts fully ticked, a bigger one starts empty
    const now = ticked[id]?.length ? ticked[id] : squad.length <= FULL_SIDE ? squad : [];
    setDraft(new Set(squad.filter((p) => now.includes(p) || locked?.has(p))));
    setTeamId(id);
  };

  const team = teams.find((t) => t.id === teamId);
  const squad = teamId ? squadOf(teamId) : [];
  const n = draft.size;
  const fill = (ids: string[]) => setDraft(new Set(squad.map((p) => p.id).filter((id) => ids.includes(id) || locked?.has(id))));
  const toggle = (id: string) =>
    setDraft((d) => {
      const next = new Set(d);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const last = teamId ? lastUsed?.(teamId) : undefined;

  return (
    <div>
      <p className="mb-2 text-base font-semibold">Playing 11</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {teams.map((t) => {
          const count = ticked[t.id]?.length ?? 0;
          return (
            <button key={t.id} type="button" disabled={disabled} onClick={() => open(t.id)}
              className="s4-admin-key flex min-h-16 items-center gap-3 rounded-xl px-4 py-2 text-left text-white active:scale-[0.98] disabled:opacity-40">
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-bold leading-tight">{t.name}</span>
                <span className={cn("block text-base", count === FULL_SIDE ? "text-s4-lilac" : "font-semibold text-s4-blush")}>
                  {count === 0 ? "Not chosen yet" : `${count} of ${FULL_SIDE} ticked`}
                </span>
              </span>
              <span className="shrink-0 text-base font-semibold underline underline-offset-4">{count === 0 ? "Choose" : "Change"}</span>
            </button>
          );
        })}
      </div>

      <Dialog open={!!team} onOpenChange={(o) => !o && setTeamId(null)}>
        <DialogContent className={cn(dialogClass, "flex max-h-[94dvh] flex-col gap-3 p-4 sm:p-6")}>
          <DialogHeader className="pr-8 text-left">
            <DialogTitle className="text-2xl leading-tight">{team?.name}</DialogTitle>
            <DialogDescription className="text-base text-s4-lilac">Tick the {FULL_SIDE} who are playing this match.</DialogDescription>
          </DialogHeader>

          {squad.length === 0 ? (
            <p className="text-base">No players in this team's squad. Add them in Squads first.</p>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" className="h-11 flex-1 text-base" onClick={() => fill(squad.map((p) => p.id))}>Tick all</Button>
                <Button type="button" variant="outline" className="h-11 flex-1 text-base" onClick={() => fill([])}>Untick all</Button>
                {last?.length ? <Button type="button" variant="outline" className="h-11 w-full text-base" onClick={() => fill(last)}>Same as their last match</Button> : null}
              </div>
              <ul className="-mx-1 min-h-0 flex-1 space-y-2 overflow-y-auto px-1 py-1">
                {squad.map((p) => {
                  const on = draft.has(p.id);
                  const fixed = !!locked?.has(p.id);
                  return (
                    <li key={p.id}>
                      <button type="button" role="checkbox" aria-checked={on} disabled={fixed} onClick={() => toggle(p.id)}
                        className={cn("flex min-h-14 w-full items-center gap-3 rounded-xl px-3 text-left text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white", on ? "s4-admin-strike" : "s4-admin-key")}>
                        <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg border-2 transition-none", on ? "border-white bg-white text-s4-ground" : "border-s4-lilac/70")} aria-hidden>
                          {on ? <Check className="size-6 transition-none" strokeWidth={3.5} /> : null}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-lg font-semibold leading-tight"><OwnerName name={p.full_name} /></span>
                          {fixed ? <span className="block text-sm text-s4-lilac">Already played in this match</span> : p.role ? <span className="block text-sm text-s4-lilac">{p.role}</span> : null}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="space-y-2">
                <p className="text-center text-lg font-bold" aria-live="polite">
                  {n > FULL_SIDE ? <span className="text-s4-blush">{n} ticked. Untick {n - FULL_SIDE}.</span> : `${n} of ${FULL_SIDE} ticked`}
                </p>
                {n > 1 && n < FULL_SIDE ? <p className="text-center text-sm text-s4-lilac">With {n} players, they are all out at {n - 1} wickets.</p> : null}
                <Button type="button" className="h-14 w-full text-lg" disabled={disabled || n < 2 || n > FULL_SIDE}
                  onClick={() => { onSave(teamId!, squad.map((p) => p.id).filter((id) => draft.has(id))); setTeamId(null); }}>
                  {n >= 2 && n < FULL_SIDE ? `Save with ${n} players` : "Save Playing 11"}
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
