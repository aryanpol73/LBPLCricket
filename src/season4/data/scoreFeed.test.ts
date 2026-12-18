import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createScoreFeed, type ChangedMatches, type FeedClient } from "./scoreFeed";

type Handler = (payload: { new?: { id?: string } }) => void;

const fakeClient = () => {
  const state = { channels: 0, removed: 0, onChange: null as Handler | null, onStatus: null as ((s: string) => void) | null };
  const client: FeedClient = {
    channel: () => {
      state.channels += 1;
      const ch = {
        on: (_t: "postgres_changes", _f: Record<string, string>, cb: Handler) => {
          state.onChange = cb;
          return ch;
        },
        subscribe: (cb: (s: string) => void) => {
          state.onStatus = cb;
          return ch;
        },
      };
      return ch;
    },
    removeChannel: () => {
      state.removed += 1;
    },
  };
  return { client, state };
};

describe("scoreFeed", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const setup = (hidden = { value: false }) => {
    const { client, state } = fakeClient();
    let visibleCb: (() => void) | null = null;
    const feed = createScoreFeed(client, {
      random: () => 0.5, // waits 1000 + 1500 = 2.5 s
      isHidden: () => hidden.value,
      onVisible: (cb) => {
        visibleCb = cb;
        return () => (visibleCb = null);
      },
    });
    return { feed, state, hidden, showApp: () => visibleCb?.() };
  };

  it("keeps one subscription for every section and waits a random moment before telling them", () => {
    const { feed, state } = setup();
    const a: ChangedMatches[] = [];
    const b: ChangedMatches[] = [];
    feed.subscribe((c) => a.push(c));
    feed.subscribe((c) => b.push(c));
    expect(state.channels).toBe(1);
    state.onStatus?.("SUBSCRIBED");

    state.onChange?.({ new: { id: "m1" } });
    state.onChange?.({ new: { id: "m2" } });
    vi.advanceTimersByTime(2400);
    expect(a).toHaveLength(0);
    vi.advanceTimersByTime(200);
    expect(a).toHaveLength(1);
    expect([...(a[0] as Set<string>)]).toEqual(["m1", "m2"]);
    expect(b).toHaveLength(1);
  });

  it("doesn't reload in the background and catches up when the app is opened", () => {
    const hidden = { value: true };
    const { feed, state, showApp } = setup(hidden);
    const got: ChangedMatches[] = [];
    feed.subscribe((c) => got.push(c));
    state.onStatus?.("SUBSCRIBED");
    state.onChange?.({ new: { id: "m1" } });
    vi.advanceTimersByTime(10000);
    expect(got).toHaveLength(0);
    hidden.value = false;
    showApp();
    expect(got).toHaveLength(1);
  });

  it("refreshes every 20 seconds while the live connection is down, then catches up when it's back", () => {
    const { feed, state } = setup();
    const got: ChangedMatches[] = [];
    feed.subscribe((c) => got.push(c));
    state.onStatus?.("CHANNEL_ERROR");
    vi.advanceTimersByTime(20000 + 2500);
    expect(got).toEqual(["all"]);
    vi.advanceTimersByTime(20000);
    expect(got).toEqual(["all", "all"]);

    state.onStatus?.("SUBSCRIBED");
    vi.advanceTimersByTime(2500);
    expect(got).toEqual(["all", "all", "all"]); // one catch-up refresh
    vi.advanceTimersByTime(60000);
    expect(got).toHaveLength(3); // polling stopped
  });

  it("falls back to refreshing if the live connection never starts", () => {
    const { feed } = setup();
    const got: ChangedMatches[] = [];
    feed.subscribe((c) => got.push(c));
    vi.advanceTimersByTime(10000 + 20000 + 2500);
    expect(got).toEqual(["all"]);
  });

  it("closes the subscription when nobody is listening", () => {
    const { feed, state } = setup();
    const stop1 = feed.subscribe(() => undefined);
    const stop2 = feed.subscribe(() => undefined);
    stop1();
    expect(state.removed).toBe(0);
    stop2();
    expect(state.removed).toBe(1);
    feed.subscribe(() => undefined);
    expect(state.channels).toBe(2);
  });
});
