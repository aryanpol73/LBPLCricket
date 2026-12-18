/**
 * One shared "a match changed" feed for the whole app.
 *
 * Every scored ball updates the match row in s4_matches. Instead of each section of a page opening its
 * own realtime subscription (Home had about 7), every phone keeps ONE subscription and passes the news
 * to all sections. To keep match day smooth with many viewers:
 * - each phone waits a random 1–4 seconds before telling its sections, so 100 phones don't all reload
 *   in the same second;
 * - a phone with the app in the background (other app open, screen locked) doesn't reload at all, and
 *   catches up the moment the app is opened again;
 * - if the live connection drops (bad network, or the service's limit is reached), the phone refreshes
 *   every 20 seconds instead and goes back to live updates as soon as the connection returns.
 */

/** The ids of the matches that changed, or "all" when we can't tell (a refresh after a dropped connection). */
export type ChangedMatches = ReadonlySet<string> | "all";
export type ScoreListener = (changed: ChangedMatches) => void;

type Payload = { new?: { id?: string } | null; old?: { id?: string } | null };

/** The bits of the Supabase client the feed uses (a fake one in tests). */
export interface FeedClient {
  channel: (name: string) => {
    on: (type: "postgres_changes", filter: Record<string, string>, cb: (payload: Payload) => void) => unknown;
    subscribe: (cb: (status: string) => void) => unknown;
  };
  removeChannel: (channel: unknown) => unknown;
}

export interface FeedOptions {
  minDelayMs?: number;
  maxDelayMs?: number;
  pollMs?: number;
  /** How long to wait for the live connection before falling back to refreshing */
  connectTimeoutMs?: number;
  random?: () => number;
  isHidden?: () => boolean;
  /** Calls back when the app comes to the front again; returns a function that stops listening */
  onVisible?: (cb: () => void) => () => void;
}

const browserHidden = () => typeof document !== "undefined" && document.visibilityState === "hidden";
const browserOnVisible = (cb: () => void) => {
  if (typeof document === "undefined") return () => undefined;
  const handler = () => {
    if (document.visibilityState === "visible") cb();
  };
  document.addEventListener("visibilitychange", handler);
  return () => document.removeEventListener("visibilitychange", handler);
};

export const createScoreFeed = (client: FeedClient, options: FeedOptions = {}) => {
  const {
    minDelayMs = 1000,
    maxDelayMs = 4000,
    pollMs = 20000,
    connectTimeoutMs = 10000,
    random = Math.random,
    isHidden = browserHidden,
    onVisible = browserOnVisible,
  } = options;

  const listeners = new Set<ScoreListener>();
  let channel: ReturnType<FeedClient["channel"]> | null = null;
  let live = false;
  let wasDown = false;
  let pending: Set<string> | "all" | null = null;
  let deliverTimer: ReturnType<typeof setTimeout> | undefined;
  let pollTimer: ReturnType<typeof setInterval> | undefined;
  let connectTimer: ReturnType<typeof setTimeout> | undefined;
  let stopVisible: (() => void) | null = null;

  const merge = (ids: Set<string> | "all") => {
    if (ids === "all" || pending === "all") pending = "all";
    else pending = new Set([...(pending ?? []), ...ids]);
  };

  const deliver = () => {
    deliverTimer = undefined;
    if (!pending) return;
    if (isHidden()) return; // kept in `pending` until the app is opened again
    const changed = pending;
    pending = null;
    for (const l of [...listeners]) l(changed);
  };

  const schedule = (ids: Set<string> | "all") => {
    merge(ids);
    if (deliverTimer !== undefined) return; // already waiting: this change goes out with that one
    const wait = minDelayMs + Math.floor(random() * Math.max(0, maxDelayMs - minDelayMs));
    deliverTimer = setTimeout(deliver, wait);
  };

  const startPolling = () => {
    if (pollTimer !== undefined) return;
    wasDown = true;
    pollTimer = setInterval(() => {
      if (!isHidden()) schedule("all");
    }, pollMs);
  };
  const stopPolling = () => {
    if (pollTimer !== undefined) clearInterval(pollTimer);
    pollTimer = undefined;
  };

  const open = () => {
    const ch = client.channel(`s4-score-feed-${Math.floor(random() * 1e9).toString(36)}`);
    ch.on("postgres_changes", { event: "*", schema: "public", table: "s4_matches" }, (payload) => {
      const id = payload?.new?.id ?? payload?.old?.id;
      schedule(id ? new Set([id]) : "all");
    });
    ch.subscribe((status) => {
      if (status === "SUBSCRIBED") {
        live = true;
        if (connectTimer !== undefined) clearTimeout(connectTimer);
        stopPolling();
        if (wasDown) {
          wasDown = false;
          schedule("all"); // catch up on anything missed while the connection was down
        }
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
        live = false;
        if (listeners.size > 0) startPolling();
      }
    });
    channel = ch;
    connectTimer = setTimeout(() => {
      if (!live) startPolling();
    }, connectTimeoutMs);
    stopVisible = onVisible(() => {
      if (pending) deliver();
    });
  };

  const close = () => {
    if (deliverTimer !== undefined) clearTimeout(deliverTimer);
    if (connectTimer !== undefined) clearTimeout(connectTimer);
    stopPolling();
    stopVisible?.();
    stopVisible = null;
    if (channel) client.removeChannel(channel);
    channel = null;
    live = false;
    wasDown = false;
    pending = null;
    deliverTimer = undefined;
  };

  return {
    /** Listen for match changes. Returns a function that stops listening. */
    subscribe(listener: ScoreListener) {
      listeners.add(listener);
      if (!channel) open();
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) close();
      };
    },
    /** For tests and the page that shows connection state */
    get isLive() {
      return live;
    },
  };
};
