import { supabase as db } from "@/integrations/supabase/client";
import { defaultPrefs, type Alert, type AlertPrefs } from "@/season4/lib/alerts";

/**
 * Season 4 match alerts on this phone: turning them on and off, and (for the scorer) sending them.
 * The server side is supabase/functions/s4-push. The service worker shows them (public/push-handler.js).
 */

const PREFS_KEY = "lbpl_s4_alerts";
/** Set once the person has answered the "Get match alerts" card (chose a team, all matches, or Not now). */
const ASKED_KEY = "lbpl_s4_alerts_asked";

export type PushSupport = "ok" | "needs-install" | "unsupported" | "blocked";

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  window.matchMedia("(display-mode: fullscreen)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

export const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/** Can this phone get alerts? iPhones only can once the app is added to the Home Screen. */
export const pushSupport = (): PushSupport => {
  if (typeof window === "undefined") return "unsupported";
  if (isIos() && !isStandalone()) return "needs-install";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "unsupported";
  if (Notification.permission === "denied") return "blocked";
  return "ok";
};

export const savedPrefs = (): AlertPrefs | null => {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return raw ? { ...defaultPrefs(null), ...JSON.parse(raw) } : null;
  } catch {
    return null;
  }
};

export const alertsAsked = () => {
  try {
    return localStorage.getItem(ASKED_KEY) === "1";
  } catch {
    return true;
  }
};

export const markAlertsAsked = () => {
  try {
    localStorage.setItem(ASKED_KEY, "1");
  } catch {
    /* storage blocked */
  }
};

const call = async <T,>(body: Record<string, unknown>): Promise<T> => {
  const { data, error } = await db.functions.invoke("s4-push", { body });
  if (error) throw error;
  return data as T;
};

const keyBytes = (base64Url: string) => {
  const pad = "=".repeat((4 - (base64Url.length % 4)) % 4);
  const raw = atob((base64Url + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

const workerReady = async () => {
  const reg = await Promise.race([
    navigator.serviceWorker.ready,
    new Promise<null>((resolve) => setTimeout(() => resolve(null), 8000)),
  ]);
  if (!reg) throw new Error("Alerts work on lbplofficial.com, not in this preview.");
  return reg;
};

/**
 * Turns alerts on (asking the phone's permission) or saves new choices.
 * Must be called from a tap: phones only show the permission question after one.
 */
export const turnOnAlerts = async (prefs: AlertPrefs) => {
  const support = pushSupport();
  if (support === "needs-install") throw new Error("On iPhone, first add the app to your Home Screen, then turn alerts on.");
  if (support === "unsupported") throw new Error("This phone or browser can't show alerts.");
  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw new Error("Alerts are blocked. Allow notifications for this site in the phone's settings.");

  const reg = await workerReady();
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    const { publicKey } = await call<{ publicKey: string }>({ action: "key" });
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
  }
  await call({ action: "subscribe", subscription: sub.toJSON(), prefs });
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  markAlertsAsked();
};

export const turnOffAlerts = async () => {
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await call({ action: "unsubscribe", endpoint: sub.endpoint }).catch(() => undefined);
      await sub.unsubscribe();
    }
  } finally {
    localStorage.removeItem(PREFS_KEY);
  }
};

/** Scorer only: sends one alert. Never blocks or fails the scoring. */
export const sendAlert = (matchId: string, teamIds: (string | null)[], alert: Alert) => {
  call({ action: "send", match_id: matchId, team_ids: teamIds.filter(Boolean), alert }).catch((e) => {
    console.warn("Alert not sent", e);
  });
};

/**
 * The fan changed "Your team" on the Teams page: alerts already on follow the new team.
 * Only when the phone already allowed notifications, so no permission question appears.
 */
export const alertsFollowTeam = (teamId: string) => {
  const prefs = savedPrefs();
  if (!prefs || prefs.team_id === teamId || pushSupport() !== "ok" || Notification.permission !== "granted") return;
  const next: AlertPrefs = prefs.team_id ? { ...prefs, team_id: teamId } : { ...prefs, team_id: teamId, wicket: true, innings: true };
  turnOnAlerts(next).catch((e) => console.warn("Alerts not moved to the new team", e));
};
