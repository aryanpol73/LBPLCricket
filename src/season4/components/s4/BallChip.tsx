import { cn } from "@/lib/utils";
import type { Chip } from "@/season4/lib/commentary";

const KIND: Record<Chip["kind"], string> = {
  dot: "bg-[#2A2560] border-white/20 text-[#B9B3E6]",
  run: "bg-[#2A2560] border-white/20 text-white",
  four: "bg-[#1F4FD8] border-s4-sky text-white",
  six: "bg-[#B0306A] border-s4-blush text-white",
  wicket: "bg-s4-ruby border-[#FF8AA0] text-white rounded-xl",
  extra: "bg-s4-violet/35 border-[#B07CFF] text-s4-lilac rounded-xl",
};

const SPOKEN: Record<Chip["kind"], string> = { dot: "no run", run: "runs", four: "four", six: "six", wicket: "wicket", extra: "extra" };

/** One ball in an over bar: round for runs, rounded square for wickets and extras (not colour alone). */
export const BallChip = ({ chip, size = "md" }: { chip: Chip; size?: "sm" | "md" }) => (
  <span
    className={cn(
      "inline-flex shrink-0 items-center justify-center rounded-full border-[1.5px] font-extrabold leading-none",
      size === "md" ? "h-10 min-w-10 px-1.5 text-base" : "h-8 min-w-8 px-1 text-[13px]",
      KIND[chip.kind],
    )}
    aria-label={chip.kind === "run" ? `${chip.text} ${chip.text === "1" ? "run" : "runs"}` : `${chip.text === "•" ? "" : chip.text + " "}${SPOKEN[chip.kind]}`.trim()}
  >
    {chip.text}
  </span>
);
