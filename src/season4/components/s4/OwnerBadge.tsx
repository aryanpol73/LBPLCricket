import { Crown } from "lucide-react";
import { cn } from "@/lib/utils";
import { isOwner } from "@/season4/lib/owner";

/** Small "Owner" pill in the Season 4 aurora colours. */
export const OwnerBadge = ({ className, size = "sm" }: { className?: string; size?: "sm" | "md" }) => (
  <span
    className={cn(
      "inline-flex shrink-0 items-center gap-1 rounded-full bg-[linear-gradient(120deg,#2D55FF,#8A3FE0,#E0234E)] align-middle font-extrabold uppercase leading-none tracking-wider text-white shadow-[0_0_12px_-3px_rgba(138,63,224,0.9)]",
      size === "md" ? "px-2.5 py-1 text-[11px]" : "px-1.5 py-[3px] text-[9px]",
      className,
    )}
  >
    <Crown size={size === "md" ? 12 : 10} aria-hidden="true" />
    Owner
  </span>
);

/** A name, followed by the Owner badge when it is the owner's name. */
export const OwnerName = ({ name, size, badgeClassName }: { name: string; size?: "sm" | "md"; badgeClassName?: string }) => (
  <>
    {name}
    {isOwner(name) && <OwnerBadge size={size} className={cn("ml-1.5", badgeClassName)} />}
  </>
);
