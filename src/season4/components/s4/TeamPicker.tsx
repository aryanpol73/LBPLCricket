import { useEffect, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Check, X } from "lucide-react";
import { supabase as db } from "@/integrations/supabase/client";
import { TeamLogo } from "@/season4/components/s4/TeamLogo";
import season4Logo from "@/season4/assets/lbpl-season4-logo.webp";
import { cn } from "@/lib/utils";

interface Team {
  id: string;
  name: string;
  logo_url: string | null;
}

interface TeamPickerProps {
  open: boolean;
  /** Current team, shown already chosen. */
  initial?: string | null;
  /** Words on the top-right button: "Skip" for the first question, "Cancel" when changing. */
  closeLabel: string;
  onSave: (teamId: string) => void;
  onClose: () => void;
}

/**
 * Full-screen "Who do you support?": big logo tiles, a labelled close button in the top-right
 * corner and one Save button. Slides up gently; nothing else moves.
 */
export const TeamPicker = ({ open, initial = null, closeLabel, onSave, onClose }: TeamPickerProps) => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [chosen, setChosen] = useState<string | null>(initial);

  useEffect(() => {
    if (open) setChosen(initial);
  }, [open, initial]);

  useEffect(() => {
    if (!open || teams.length) return;
    // Season 4 teams only, in the league's own order
    db.from("s4_teams")
      .select("id, name, logo_url")
      .order("display_order")
      .then(({ data }) => setTeams(data ?? []));
  }, [open, teams.length]);

  const chosenTeam = teams.find((t) => t.id === chosen);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          aria-describedby="team-picker-help"
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="fixed inset-0 z-[80] flex flex-col bg-s4-ground text-white outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-8 data-[state=open]:duration-500"
          style={{
            background: [
              "radial-gradient(ellipse 100% 40% at 0% 0%, rgba(45,85,255,0.55), transparent 70%)",
              "radial-gradient(ellipse 100% 40% at 100% 0%, rgba(224,35,78,0.45), transparent 70%)",
              "#0D0B2A",
            ].join(","),
          }}
        >
          <div className="mx-auto flex w-full max-w-xl flex-1 flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))]">
              <img src={season4Logo} alt="LBPL Season 4" width={56} height={56} className="h-14 w-14 rounded-lg object-contain" />
              <DialogPrimitive.Close
                className="flex min-h-[48px] items-center gap-2 rounded-full border border-white/35 bg-white/10 px-5 text-lg font-bold text-white hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-s4-lilac"
              >
                {closeLabel} <X size={20} aria-hidden="true" />
              </DialogPrimitive.Close>
            </div>

            <div className="flex-1 overflow-y-auto px-4 pb-4">
              <DialogPrimitive.Title className="mt-4 text-3xl font-extrabold tracking-tight">Who do you support?</DialogPrimitive.Title>
              <DialogPrimitive.Description id="team-picker-help" className="mb-4 mt-1 text-lg text-s4-lilac">
                Pick once. Your team and its next matches go at the top of the Teams page.
              </DialogPrimitive.Description>

              <ul className="grid grid-cols-3 gap-2.5" aria-label="Teams">
                {teams.map((t) => {
                  const on = t.id === chosen;
                  return (
                    <li key={t.id}>
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => setChosen(t.id)}
                        className={cn(
                          "flex h-full min-h-[132px] w-full flex-col items-center justify-start gap-2 rounded-2xl px-1.5 py-3 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-s4-lilac",
                          on
                            ? "bg-[radial-gradient(100%_100%_at_50%_30%,rgba(138,63,224,0.6),transparent_75%),#1d1650] shadow-[inset_0_0_0_2px_#8A3FE0]"
                            : "bg-[#16123C] hover:bg-[#1d1850]",
                        )}
                      >
                        <span className={cn("relative rounded-full", on && "shadow-[0_0_0_3px_#0D0B2A,0_0_0_6px_#8A3FE0,0_0_22px_rgba(138,63,224,0.8)]")}>
                          <TeamLogo name={t.name} src={t.logo_url} size={64} />
                          {on && (
                            <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-[linear-gradient(135deg,#2D55FF,#E0234E)]">
                              <Check size={15} strokeWidth={3} aria-hidden="true" />
                            </span>
                          )}
                        </span>
                        <span className="text-[15px] font-semibold leading-tight">{t.name}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="border-t border-white/10 bg-s4-ground/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
              <button
                type="button"
                disabled={!chosen}
                onClick={() => chosen && onSave(chosen)}
                className="flex min-h-[56px] w-full items-center justify-center rounded-2xl bg-[linear-gradient(90deg,#2D55FF,#8A3FE0_60%,#E0234E)] px-5 text-lg font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-s4-lilac disabled:opacity-50"
              >
                {chosenTeam ? `Save: ${chosenTeam.name}` : "Tap a team to choose"}
              </button>
              <p className="mt-2 text-center text-base text-s4-lilac">You can change it any time on the Teams page</p>
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};
