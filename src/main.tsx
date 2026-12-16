import React from "react";
import { createRoot } from "react-dom/client";
import { ACTIVE_YEAR } from "./season4/config/season";
import { shouldShowWelcomeOnOpen, useLastActive } from "./season4/hooks/useLastActive";
import { registerServiceWorker } from "./lib/registerServiceWorker";

const rootElement = document.getElementById("root")!;
const root = createRoot(rootElement);

// Each season has its own pages and its own styles, and only the chosen season's are loaded:
//   2026 = Season 3, the original app in src/
//   2027 = Season 4, in src/season4/
//
// Opening the app on the home page always starts with the welcome screen (unless the app was
// used in the last 5 minutes), whichever season was open last. The welcome screen belongs to
// the Season 4 bundle; its two buttons open Season 4 or Season 3.
const welcomeFirst = window.location.pathname === "/" && shouldShowWelcomeOnOpen();

/** Keeps "last used" fresh while Season 3 is open, exactly as Season 4 does. Renders nothing. */
const LastActive = () => {
  useLastActive();
  return null;
};

const start = async () => {
  if (ACTIVE_YEAR === 2026 && !welcomeFirst) {
    const [{ default: App }] = await Promise.all([
      import("./App.tsx"),
      import("./index.css"),
    ]);
    root.render(
      <React.StrictMode>
        <App />
        <LastActive />
      </React.StrictMode>
    );
  } else {
    const { default: App } = await import("./season4/start");
    root.render(
      <React.StrictMode>
        <App />
      </React.StrictMode>
    );
  }
};

start();
registerServiceWorker();
