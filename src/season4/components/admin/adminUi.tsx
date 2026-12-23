import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { rowColour } from "@/season4/lib/statsGlow";

/** Shared look for the Season 4 admin forms: large touch targets, 16px text (no zoom on iPhone). */
export const fieldClass =
  "s4-admin-field h-12 w-full rounded-xl px-3 text-base text-white placeholder:text-s4-lilac/60 focus-visible:outline-none disabled:opacity-60";

/** Aurora look of the admin screens (styles in index.css): the main panel, a pop-up and a boxed group of fields. */
export const panelClass = "s4-admin-panel rounded-2xl p-4 hover:translate-y-0 sm:p-6";
export const dialogClass = "s4-admin-dialog";
export const groupClass = "rounded-xl border border-s4-lilac/25 bg-s4-ground/45 p-3";

/** List row that glows in from the left; the colours flow blue → violet → ruby down the list. */
export const rowClass = "s4-admin-row rounded-xl p-3";
export const rowStyle = (index: number, count: number) => ({ "--row": rowColour(index, count, 0) }) as CSSProperties;

/** Edit button at the end of a row. */
export const rowButtonClass = "h-11 w-11 shrink-0 border-white/40 bg-s4-ground/50 text-white";

/** A choice button: aurora filled when chosen, quiet when not. */
export const choiceClass = (chosen: boolean) => (chosen ? "s4-admin-chosen text-white" : "s4-admin-key text-white");

export const Field = ({ label, htmlFor, hint, className, children }: { label: string; htmlFor: string; hint?: string; className?: string; children: ReactNode }) => (
  <div className={cn("space-y-1", className)}>
    <label htmlFor={htmlFor} className="block text-sm font-semibold text-s4-lilac">
      {label}
    </label>
    {children}
    {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
  </div>
);

/** Whole number from a text box; empty counts as 0. Returns null when it is not a whole number >= 0. */
export const wholeNumber = (text: string): number | null => {
  const t = text.trim();
  if (t === "") return 0;
  return /^\d+$/.test(t) ? Number(t) : null;
};

export const errorText = (error: { message?: string; code?: string } | null | undefined) => {
  if (!error) return "Something went wrong";
  if (error.code === "42501" || /row-level security/i.test(error.message ?? "")) return "Only admins can save changes. Sign in with the admin account.";
  return error.message || "Something went wrong";
};

export type S4Team = { id: string; name: string; display_order: number };
