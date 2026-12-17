// Season 4 push notifications (web push).
//
// POST { action: "key" }                                   -> { publicKey }
// POST { action: "subscribe", subscription, prefs }        -> saves this phone's alert choices
// POST { action: "unsubscribe", endpoint }                 -> removes this phone
// POST { action: "send", match_id, team_ids, alert }       -> admins only: sends one alert
//
// Secrets (set in Lovable Cloud): VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (mailto: or https: URL).
// Table: s4_push_subscriptions (docs/s4-push.sql). Only this function reads or writes it.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

type Kind = "start" | "wicket" | "innings" | "over" | "result";
const KINDS: Kind[] = ["start", "wicket", "innings", "over", "result"];

interface Prefs { team_id: string | null; start: boolean; wicket: boolean; innings: boolean; over: boolean; result: boolean }

// Same rule as src/season4/lib/alerts.ts wantsAlert
const wants = (p: Prefs, kind: Kind, teamIds: (string | null)[]) => {
  if (!p[kind]) return false;
  const mine = !!p.team_id && teamIds.includes(p.team_id);
  if (kind === "start" || kind === "result") return true;
  if (kind === "over") return !p.team_id || mine;
  return mine;
};

const UUID = /^[0-9a-f-]{36}$/i;
const clean = (s: unknown, max: number) => (typeof s === "string" ? s.slice(0, max) : "");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  const PUBLIC = Deno.env.get("VAPID_PUBLIC_KEY");
  const PRIVATE = Deno.env.get("VAPID_PRIVATE_KEY");
  const SUBJECT = Deno.env.get("VAPID_SUBJECT") || "https://lbplofficial.com";
  if (!PUBLIC || !PRIVATE) return json({ error: "Push keys are not set up yet" }, 503);

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Bad request" }, 400);
  }

  switch (body.action) {
    case "key":
      return json({ publicKey: PUBLIC });

    case "subscribe": {
      const sub = body.subscription as { endpoint?: string; keys?: { p256dh?: string; auth?: string } } | undefined;
      const p = (body.prefs ?? {}) as Partial<Prefs>;
      if (!sub?.endpoint || !sub.keys?.p256dh || !sub.keys?.auth || !sub.endpoint.startsWith("https://")) return json({ error: "Bad subscription" }, 400);
      const team_id = typeof p.team_id === "string" && UUID.test(p.team_id) ? p.team_id : null;
      const prefs = Object.fromEntries(KINDS.map((k) => [k, !!p[k]]));
      const { error } = await db.from("s4_push_subscriptions").upsert(
        { endpoint: clean(sub.endpoint, 1000), p256dh: clean(sub.keys.p256dh, 200), auth: clean(sub.keys.auth, 100), team_id, prefs, updated_at: new Date().toISOString() },
        { onConflict: "endpoint" },
      );
      return error ? json({ error: error.message }, 500) : json({ ok: true });
    }

    case "unsubscribe": {
      const endpoint = clean(body.endpoint, 1000);
      if (!endpoint) return json({ error: "Bad request" }, 400);
      await db.from("s4_push_subscriptions").delete().eq("endpoint", endpoint);
      return json({ ok: true });
    }

    case "send": {
      // Admins only: the scorer's sign-in token must belong to a user with the admin role
      const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
      const { data: userData } = await db.auth.getUser(token);
      const userId = userData?.user?.id;
      if (!userId) return json({ error: "Sign in as admin" }, 401);
      const { data: role } = await db.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").maybeSingle();
      if (!role) return json({ error: "Admins only" }, 403);

      const alert = (body.alert ?? {}) as { kind?: Kind; title?: string; body?: string };
      const kind = alert.kind && KINDS.includes(alert.kind) ? alert.kind : null;
      if (!kind || !alert.title) return json({ error: "Bad alert" }, 400);
      const teamIds = Array.isArray(body.team_ids) ? (body.team_ids as unknown[]).filter((t): t is string => typeof t === "string") : [];
      const matchId = typeof body.match_id === "string" && UUID.test(body.match_id) ? body.match_id : null;

      webpush.setVapidDetails(SUBJECT, PUBLIC, PRIVATE);
      const { data: subs, error } = await db.from("s4_push_subscriptions").select("endpoint, p256dh, auth, team_id, prefs");
      if (error) return json({ error: error.message }, 500);

      const payload = JSON.stringify({
        title: clean(alert.title, 120),
        body: clean(alert.body, 240),
        tag: matchId ? `lbpl-${matchId}-${kind}` : `lbpl-${kind}`,
        url: "/matches",
      });
      const targets = (subs ?? []).filter((s) => wants({ team_id: s.team_id, ...(s.prefs as Omit<Prefs, "team_id">) }, kind, teamIds));
      const gone: string[] = [];
      let sent = 0;
      // Wickets and overs are urgent and short-lived; results can wait a while
      const options = { TTL: kind === "result" || kind === "start" ? 6 * 3600 : 600, urgency: "high" as const };
      for (let i = 0; i < targets.length; i += 50) {
        await Promise.all(
          targets.slice(i, i + 50).map(async (s) => {
            try {
              await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, options);
              sent++;
            } catch (e) {
              const code = (e as { statusCode?: number }).statusCode;
              if (code === 404 || code === 410) gone.push(s.endpoint);
            }
          }),
        );
      }
      if (gone.length) await db.from("s4_push_subscriptions").delete().in("endpoint", gone);
      return json({ ok: true, sent, removed: gone.length });
    }

    default:
      return json({ error: "Unknown action" }, 400);
  }
});
