import React from "react";
import { createRoot } from "react-dom/client";
import { ACTIVE_YEAR } from "./season4/config/season";
import { registerServiceWorker } from "./lib/registerServiceWorker";

const rootElement = document.getElementById("root")!;
const root = createRoot(rootElement);

// Each season has its own pages and its own styles, and only the chosen season's are loaded:
//   2026 = Season 3, the original app in src/
//   2027 = Season 4, in src/season4/
const start = async () => {
  if (ACTIVE_YEAR === 2026) {
    const [{ default: App }, { default: BackToSeason4 }] = await Promise.all([
      import("./App.tsx"),
      import("./season4/BackToSeason4"),
      import("./index.css"),
    ]);
    root.render(
      <React.StrictMode>
        <App />
        <BackToSeason4 />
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
