import { useState, type ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Check } from "lucide-react";
import season4Logo from "@/season4/assets/lbpl-season4-logo.webp";
import season3Logo from "@/assets/lbpl-logo-new.jpg";
import { ACTIVE_YEAR, keepActiveSeason, setSeasonYear, type SeasonYear } from "@/season4/config/season";
import { cn } from "@/lib/utils";

const OPTIONS: { year: SeasonYear; season: string; city: string; logo: string }[] = [
  { year: 2026, season: "Season 3", city: "Pune", logo: season3Logo },
  { year: 2027, season: "Season 4", city: "Malkapur", logo: season4Logo },
];

/**
 * "Choose season" panel: slides up with one large card per season. Picking a season reloads
 * the app in it. Wrap any button with it: <SeasonPicker><button>…</button></SeasonPicker>.
 */
export const SeasonPicker = ({ children }: { children: ReactNode }) => {
  const [open, setOpen] = useState(false);
  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Trigger asChild>{children}</DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[60] bg-[#05040F]/60 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-[60] mx-auto max-w-lg rounded-t-[28px] border-t border-white/20 bg-s4-ground px-4 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-3 text-white data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom-10"
        >
          <div className="mx-auto mb-4 h-1.5 w-11 rounded-full bg-s4-lilac/35" aria-hidden="true" />
          <DialogPrimitive.Title className="font-display text-[22px] font-extrabold">Choose season</DialogPrimitive.Title>
          <p className="mt-0.5 text-[15px] text-s4-lilac">The whole app will switch to the season you pick.</p>
          <div className="mt-3 space-y-3" role="radiogroup" aria-label="Season">
            {OPTIONS.map((o) => {
              const on = o.year === ACTIVE_YEAR;
              return (
                <button
                  key={o.year}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => {
                    if (!on) return setSeasonYear(o.year);
                    keepActiveSeason();
                    setOpen(false);
                  }}
                  className={cn(
                    "flex min-h-[84px] w-full items-center gap-4 rounded-[20px] p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
                    on
                      ? "border-2 border-transparent [background:linear-gradient(#131038,#131038)_padding-box,linear-gradient(110deg,#2D55FF,#8A3FE0,#E0234E)_border-box]"
                      : "border border-white/15 bg-s4-card",
                  )}
                >
                  <img src={o.logo} alt="" width={56} height={56} className="h-14 w-14 rounded-[14px] bg-white object-cover" />
                  <span className="flex-1">
                    <span className="block font-display text-xl font-extrabold">{o.season}</span>
                    <span className="block text-[15px] text-s4-sky">
                      {o.year} · {o.city}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "flex h-7 w-7 items-center justify-center rounded-full",
                      on ? "bg-[linear-gradient(110deg,#2D55FF,#8A3FE0,#E0234E)]" : "border-2 border-s4-lilac/40",
                    )}
                    aria-hidden="true"
                  >
                    {on && <Check size={16} strokeWidth={3} />}
                  </span>
                </button>
              );
            })}
          </div>
          <DialogPrimitive.Close className="mt-4 h-14 w-full rounded-full border border-white/25 text-[17px] font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
            Close
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};
