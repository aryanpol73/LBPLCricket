import { useState, type ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Check } from "lucide-react";
import season3Logo from "@/assets/lbpl-logo-new.jpg";
import season4Logo from "@/season4/assets/lbpl-season4-logo.webp";
import { ACTIVE_YEAR, keepActiveSeason, setSeasonYear, type SeasonYear } from "@/season4/config/season";
import { cn } from "@/lib/utils";

const OPTIONS: { year: SeasonYear; season: string; city: string; logo: string }[] = [
  { year: 2026, season: "Season 3", city: "Pune", logo: season3Logo },
  { year: 2027, season: "Season 4", city: "Malkapur", logo: season4Logo },
];

/**
 * "Choose season" panel in the Season 3 design. Works like Season 4's SeasonPicker:
 * wrap any button with it, and picking the other season reloads the app in that season.
 */
export const SeasonChooser = ({ children }: { children: ReactNode }) => {
  const [open, setOpen] = useState(false);
  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Trigger asChild>{children}</DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[70] bg-black/70 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-[70] mx-auto max-w-lg rounded-t-2xl border-t-2 border-secondary bg-card px-4 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-3 text-card-foreground shadow-2xl data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom-10 md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:rounded-2xl md:border-2 md:pb-6"
        >
          <div className="mx-auto mb-4 h-1.5 w-11 rounded-full bg-muted-foreground/40 md:hidden" aria-hidden="true" />
          <DialogPrimitive.Title className="text-2xl font-bold text-primary">Choose season</DialogPrimitive.Title>
          <p className="mt-1 text-base text-muted-foreground">The whole app will switch to the season you pick.</p>
          <div className="mt-4 space-y-3" role="radiogroup" aria-label="Season">
            {OPTIONS.map((o) => {
              const on = o.year === ACTIVE_YEAR;
              return (
                <button
                  key={o.year}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => {
                    if (!on) return setSeasonYear(o.year, "/");
                    keepActiveSeason();
                    setOpen(false);
                  }}
                  className={cn(
                    "flex min-h-[88px] w-full items-center gap-4 rounded-xl border-2 p-4 text-left transition-colors active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card",
                    on ? "border-secondary bg-primary/10 shadow-gold" : "border-border bg-background hover:border-primary",
                  )}
                >
                  <img src={o.logo} alt="" width={56} height={56} className="h-14 w-14 rounded-full border-2 border-secondary/60 bg-white object-cover" />
                  <span className="flex-1">
                    <span className="block text-xl font-bold text-foreground">{o.season}</span>
                    <span className="block text-base text-muted-foreground">
                      {o.year} · {o.city}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                      on ? "bg-secondary text-secondary-foreground" : "border-2 border-muted-foreground/50",
                    )}
                    aria-hidden="true"
                  >
                    {on && <Check size={18} strokeWidth={3} />}
                  </span>
                </button>
              );
            })}
          </div>
          <DialogPrimitive.Close className="mt-4 h-14 w-full rounded-xl bg-primary text-lg font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card">
            Close
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};
