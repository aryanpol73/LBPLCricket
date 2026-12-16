import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Aurora Mix page header: blue glow top-left, ruby top-right and violet in the middle,
 * fading into the page ground. Holds the page title and the page's main switch.
 */
export const AuroraHeader = ({ title, children, className }: { title: string; children?: ReactNode; className?: string }) => (
  <header className={cn("relative isolate overflow-hidden", className)}>
    <div
      aria-hidden="true"
      className="absolute inset-0 -z-10"
      style={{
        background: [
          "radial-gradient(ellipse 80% 100% at 0% 0%, rgba(45,85,255,0.95), transparent 72%)",
          "radial-gradient(ellipse 80% 100% at 100% 0%, rgba(224,35,78,0.9), transparent 72%)",
          "radial-gradient(ellipse 70% 80% at 50% 45%, rgba(138,63,224,0.65), transparent 78%)",
          "linear-gradient(180deg, transparent 60%, #0D0B2A 100%)",
        ].join(","),
      }}
    />
    <div className="container mx-auto max-w-3xl px-4 pb-4 pt-6">
      <h1 className="mb-4 text-3xl font-extrabold tracking-tight text-white drop-shadow-[0_2px_12px_rgba(13,11,42,0.6)] md:text-4xl">
        {title}
      </h1>
      {children}
    </div>
  </header>
);

/** Class names for a segmented switch whose selected option is filled with the aurora gradient. */
export const auroraSwitchList =
  "flex h-auto w-full rounded-2xl border border-white/10 bg-[#0D0B2A]/70 p-1 backdrop-blur-sm";
export const auroraSwitchTrigger =
  "min-h-[48px] flex-1 rounded-xl px-2 text-base font-bold text-s4-lilac data-[state=active]:bg-[linear-gradient(110deg,#2D55FF,#8A3FE0,#E0234E)] data-[state=active]:text-white data-[state=active]:shadow-[0_6px_20px_-8px_rgba(224,35,78,0.7)]";
