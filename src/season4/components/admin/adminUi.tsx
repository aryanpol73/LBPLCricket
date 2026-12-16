import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Shared look for the Season 4 admin forms: large touch targets, 16px text (no zoom on iPhone). */
export const fieldClass =
  "h-11 w-full rounded-md border border-input bg-background px-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";

export const Field = ({ label, htmlFor, hint, className, children }: { label: string; htmlFor: string; hint?: string; className?: string; children: ReactNode }) => (
  <div className={cn("space-y-1", className)}>
    <label htmlFor={htmlFor} className="block text-xs font-medium text-muted-foreground">
      {label}
    </label>
    {children}
    {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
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
