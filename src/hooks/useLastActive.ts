import { useEffect } from "react";

/** localStorage key: when the fan last used the app (ms since epoch) */
const LAST_ACTIVE_KEY = "lbpl_last_active_at";

/** Skip the welcome screen if the app was used less than this long ago */
export const WELCOME_SKIP_WINDOW_MS = 5 * 60 * 1000;

const readLastActive = (): number | null => {
  try {
    const raw = localStorage.getItem(LAST_ACTIVE_KEY);
    const value = raw ? Number(raw) : NaN;
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
};

const markActive = () => {
  try {
    localStorage.setItem(LAST_ACTIVE_KEY, String(Date.now()));
  } catch {
    /* storage blocked: the welcome screen will simply show each time */
  }
};

/**
 * Read once when the app starts: show the welcome screen unless the app
 * was used within the last 5 minutes.
 */
export const shouldShowWelcomeOnOpen = (): boolean => {
  const last = readLastActive();
  return last === null || Date.now() - last > WELCOME_SKIP_WINDOW_MS;
};

/** Keeps the last-active time fresh while the app is open and when it is hidden or closed. */
export const useLastActive = () => {
  useEffect(() => {
    markActive();
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") markActive();
    }, 30_000);
    const onVisibility = () => markActive();
    window.addEventListener("pagehide", markActive);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("pagehide", markActive);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);
};
