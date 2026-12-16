/* eslint-disable @typescript-eslint/no-explicit-any -- this wraps the untyped query-builder chain of supabase-js */
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Season 4 layer over the Supabase client (see src/season4/config/season.ts).
 *
 * - Teams, players, matches, points and scorecards are read from the Season 4 tables and
 *   views (s4_*), which have the same shape as the Season 3 ones the pages were written for.
 *   Season 3 tables are never read or written through these names.
 * - Gallery, votes, home-page counters and CricHeroes links are still answered locally, so
 *   nothing from Season 3 shows; changes to them are refused.
 * - Admins edit Season 4 through the admin screens, which use the s4_* tables directly.
 * - Everything else (sign-in, admin roles, app ratings, install counts) works as normal.
 */

type Row = Record<string, any>;

const READ_ONLY_ERROR = {
  message: "Season 4 details can't be saved yet. To edit Season 3, switch the season to 2026.",
  code: "S4_PREVIEW_READ_ONLY",
  details: "",
  hint: "Season 4 teams, squads, fixtures, points and scorecards are edited in the Season 4 admin screens.",
};

const refused = () => Promise.resolve({ data: null, error: READ_ONLY_ERROR, count: null, status: 403, statusText: "Forbidden" });

/** A refused write that can still be chained, e.g. .update(...).eq(...).select().single(). */
const refusedWrite = (): any => {
  const chain: any = new Proxy({}, {
    get: (_t, prop) =>
      prop === "then" ? (onOk: any, onErr: any) => refused().then(onOk, onErr) : () => chain,
  });
  return chain;
};

/** Season 3 table name the pages ask for -> the Season 4 table or view that answers it. */
export const SEASON4_TABLES: Record<string, string> = {
  teams: "s4_teams",
  players: "s4_players",
  matches: "s4_matches",
  points_table: "s4_points_standings",
  match_scorecards: "s4_match_scorecards",
};

/** Rewrites joined-table syntax written for the Season 3 tables so it works on the Season 4 ones. */
export const season4Select = (table: string, select: string) => {
  // s4_players already carries the player's team as a "teams" column
  if (table === "players") return select.replace(/teams(!inner)?\s*\([^)]*\)/g, "teams");
  // a team's squad: the Season 4 players view, under the name the pages expect
  if (table === "teams") return select.replace(/(^|[\s,])players\s*\(/g, "$1players:s4_players(");
  if (table === "matches") {
    return select
      .replace(/teams!matches_(\w+)_fkey/g, "s4_teams!s4_matches_$1_fkey")
      .replace(/players!matches_player_of_match_id_fkey\s*\(\s*name\s*\)/g, "s4_people!s4_matches_player_of_match_id_fkey(name:full_name)");
  }
  return select;
};

/** Reads go to the Season 4 table; only the match "scorer link" may be saved from the pages. */
const season4Query = (client: SupabaseClient<any, any, any>, table: string) => {
  const real = () => client.from(SEASON4_TABLES[table]);
  return {
    select: (cols = "*", opts?: any) => real().select(season4Select(table, cols), opts),
    update: (values: Row) =>
      table === "matches" && Object.keys(values).every((k) => k === "scorer_link") ? real().update(values) : refusedWrite(),
    insert: () => refusedWrite(),
    upsert: () => refusedWrite(),
    delete: () => refusedWrite(),
  };
};

/** Tables answered locally: Season 4 has no rows for these yet, and Season 3's must not show. */
const localTables: Record<string, () => Row[]> = {
  gallery_images: () => [],
  gallery: () => [],
  potm_votes: () => [],
  site_stats: () => [
    { id: "s4-stat-teams", stat_key: "teams_count", stat_value: 18, stat_label: "Teams", display_order: 1, updated_at: "2026-12-15T00:00:00Z" },
    { id: "s4-stat-matches", stat_key: "matches_count", stat_value: 33, stat_label: "Matches", display_order: 2, updated_at: "2026-12-15T00:00:00Z" },
    { id: "s4-stat-season", stat_key: "season_year", stat_value: 2027, stat_label: "Season", display_order: 3, updated_at: "2026-12-15T00:00:00Z" },
  ],
  match_predictions: () => [],
  // Season 3 CricHeroes links: return the keys with empty values so no Season 3 embed is shown
  tournament_settings: () =>
    ["cricheroes_tournament_base_url", "cricheroes_stats_url", "cricheroes_points_table_url", "cricheroes_matches_url"].map(
      (k, i) => ({ id: `s4-setting-${i}`, setting_key: k, setting_value: "", updated_at: "2026-12-15T00:00:00Z" }),
    ),
};

const cmp = (a: any, b: any) => (a === b ? 0 : a === null || a === undefined ? 1 : b === null || b === undefined ? -1 : a < b ? -1 : 1);

class LocalQuery implements PromiseLike<any> {
  private filters: ((r: Row) => boolean)[] = [];
  private orders: { col: string; asc: boolean }[] = [];
  private lim: number | null = null;
  private from = 0;
  private to: number | null = null;
  private mode: "many" | "single" | "maybeSingle" = "many";
  private selectStr = "*";
  private head = false;
  private wantCount = false;

  constructor(private table: string, private source: () => Row[]) {}

  select(cols = "*", opts?: { count?: string; head?: boolean }) {
    this.selectStr = cols;
    this.head = !!opts?.head;
    this.wantCount = !!opts?.count;
    return this;
  }
  eq(c: string, v: any) { this.filters.push((r) => r[c] === v); return this; }
  neq(c: string, v: any) { this.filters.push((r) => r[c] !== v); return this; }
  gt(c: string, v: any) { this.filters.push((r) => r[c] > v); return this; }
  gte(c: string, v: any) { this.filters.push((r) => r[c] >= v); return this; }
  lt(c: string, v: any) { this.filters.push((r) => r[c] < v); return this; }
  lte(c: string, v: any) { this.filters.push((r) => r[c] <= v); return this; }
  in(c: string, vs: any[]) { this.filters.push((r) => vs.includes(r[c])); return this; }
  is(c: string, v: any) { this.filters.push((r) => (v === null ? r[c] === null || r[c] === undefined : r[c] === v)); return this; }
  ilike(c: string, p: string) {
    const re = new RegExp("^" + p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*") + "$", "i");
    this.filters.push((r) => typeof r[c] === "string" && re.test(r[c]));
    return this;
  }
  like(c: string, p: string) { return this.ilike(c, p); }
  not() { return this; }
  or() { return this; }
  filter() { return this; }
  match(obj: Row) { Object.entries(obj).forEach(([k, v]) => this.eq(k, v)); return this; }
  order(col: string, opts?: { ascending?: boolean }) { this.orders.push({ col, asc: opts?.ascending !== false }); return this; }
  limit(n: number) { this.lim = n; return this; }
  range(a: number, b: number) { this.from = a; this.to = b; return this; }
  single() { this.mode = "single"; return this; }
  maybeSingle() { this.mode = "maybeSingle"; return this; }
  abortSignal() { return this; }

  // Writes are refused
  insert() { return refusedWrite(); }
  update() { return refusedWrite(); }
  upsert() { return refusedWrite(); }
  delete() { return refusedWrite(); }

  private run() {
    let rows = this.source().filter((r) => this.filters.every((f) => f(r)));
    for (const o of [...this.orders].reverse()) rows = [...rows].sort((a, b) => (o.asc ? 1 : -1) * cmp(a[o.col], b[o.col]));
    const count = rows.length;
    rows = rows.slice(this.from, this.to !== null ? this.to + 1 : undefined);
    if (this.lim !== null) rows = rows.slice(0, this.lim);
    const base = { error: null, count: this.wantCount ? count : null, status: 200, statusText: "OK" };
    if (this.head) return { ...base, data: null };
    if (this.mode === "many") return { ...base, data: rows };
    if (rows.length === 0) {
      return this.mode === "maybeSingle"
        ? { ...base, data: null }
        : { ...base, data: null, error: { message: "No rows", code: "PGRST116", details: "", hint: "" }, status: 406 };
    }
    return { ...base, data: rows[0] };
  }

  then<A = any, B = never>(onOk?: ((v: any) => A | PromiseLike<A>) | null, onErr?: ((e: any) => B | PromiseLike<B>) | null) {
    return Promise.resolve(this.run()).then(onOk, onErr);
  }
}

/** Season 4 (2027): reads come from the s4_* tables; Season 3 can be neither seen nor changed. */
export const withSeason4Preview = <C extends SupabaseClient<any, any, any>>(client: C): C =>
  new Proxy(client, {
    get(target, prop) {
      if (prop === "from") {
        return (table: string) => {
          if (SEASON4_TABLES[table]) return season4Query(target, table);
          const local = localTables[table];
          return local ? new LocalQuery(table, local) : target.from(table);
        };
      }
      if (prop === "rpc") {
        // Season 4 fixture slots have no votes to count yet
        return (fn: string, ...rest: any[]) =>
          fn === "get_match_prediction_counts"
            ? Promise.resolve({ data: [], error: null, count: null, status: 200, statusText: "OK" })
            : (target as any).rpc(fn, ...rest);
      }
      if (prop === "storage") {
        return {
          from: (bucket: string) => {
            const real = target.storage.from(bucket);
            if (bucket !== "gallery") return real;
            return {
              getPublicUrl: real.getPublicUrl.bind(real),
              upload: refused,
              update: refused,
              remove: refused,
              move: refused,
              copy: refused,
              list: () => Promise.resolve({ data: [], error: null }),
            };
          },
        };
      }
      const v = (target as any)[prop];
      return typeof v === "function" ? v.bind(target) : v;
    },
  }) as C;
