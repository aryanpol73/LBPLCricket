import type { ReactNode } from "react";
import { Navigation } from "@/season4/components/Navigation";

/** Puts the LBPL app bar (menu, logo, season) on top of a page that doesn't draw it itself. */
export const WithAppBar = ({ children }: { children: ReactNode }) => (
  <>
    <Navigation />
    <div className="pt-16">{children}</div>
  </>
);
