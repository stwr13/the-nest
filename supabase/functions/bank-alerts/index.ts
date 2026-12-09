// The Nest: bank-alerts (release 1 of the bank-alert pile)
//
// The Google Apps Script in Shawn's account (gmail-reader.gs, same
// folder) posts new bank alert emails here every few minutes. This
// function reads each one (parse.js) and adds it to pending_charges.
// It only ever adds rows: it never logs an expense and never changes or
// removes anything (the table's grants enforce that too). Release 2
// shows the pile in the app.
//
// Deploy: Dashboard → Edge Functions → Deploy a new function → Via
// editor. Name it bank-alerts and add all three files: index.ts,
// parse.js and add.js.
// Turn "Verify JWT" OFF: the caller is Google, not a signed-in user, so
// the gate is NEST_ALERTS_SECRET instead. docs/bank-alerts.md has the
// step-by-step.
//
// Secrets (Dashboard → Edge Functions → Secrets):
//   NEST_ALERTS_SECRET: a long random string. The same value goes in the
//                       Apps Script's Script Properties, same name.
// (SUPABASE_URL and SUPABASE_SECRET_KEYS are injected automatically.)

// An exact version: a bare "@2" would take whatever is newest at each
// redeploy, inside a function that holds the full-rights key. Move it on
// purpose, after reading what changed.
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import { parseAlert } from "./parse.js";
import { addRows } from "./add.js";

const MAX_ALERTS = 100;
const MAX_BODY = 2_500_000; // 100 alerts × two 20k-char bodies, with room

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

// compare without leaking, through timing, how much of a guess was right
function sameSecret(given: string, expected: string): boolean {
  const a = new TextEncoder().encode(given);
  const b = new TextEncoder().encode(expected);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

// The project's server-side secret key. This project uses the newer
// sb_secret_ keys (SUPABASE_SECRET_KEYS, a JSON dictionary); the legacy
// service-role key is the fallback. Either acts as service_role.
function serverKey(): string {
  try {
    const keys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    const key = keys.default ?? Object.values(keys)[0];
    if (typeof key === "string" && key) return key;
  } catch {
    // not set or not JSON: use the legacy key
  }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
}

// fail loudly: the reader sees a 500, keeps its place and retries, and
// Google emails Shawn if it keeps failing
function failed(step: string, message: string) {
  console.error(`${step} failed:`, message);
  return json({ error: `${step} failed` }, 500);
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  // refuse everyone until a proper secret is set, then everyone without it
  const expected = Deno.env.get("NEST_ALERTS_SECRET") ?? "";
  if (expected.length < 32 || !sameSecret(req.headers.get("x-nest-secret") ?? "", expected)) {
    return json({ error: "forbidden" }, 403);
  }

  const raw = await req.text();
  if (raw.length > MAX_BODY) return json({ error: "too large" }, 413);
  let alerts: unknown;
  try {
    alerts = JSON.parse(raw)?.alerts;
  } catch {
    return json({ error: "not JSON" }, 400);
  }
  if (!Array.isArray(alerts) || alerts.length > MAX_ALERTS) {
    return json({ error: `expected { alerts: [...] }, at most ${MAX_ALERTS}` }, 400);
  }

  const rows = new Map<string, Record<string, unknown>>();
  const skipped: string[] = [];
  const rejected: string[] = [];
  for (const a of alerts) {
    const r = parseAlert(a);
    if (r.row) rows.set(r.row.gmail_id, r.row); // one row per email
    else if (r.skip) skipped.push(r.skip);
    else rejected.push(r.reject);
  }

  let added: Record<string, unknown>[] = [];
  // rows the database refused: the reader sends these again every run
  // until they go in, so a fault in the table loses nothing
  let refused: { gmail_id: string; code: string }[] = [];
  if (rows.size > 0) {
    // service role: the key never leaves Supabase. The table lets this
    // role add and read only.
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, serverKey(), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    // an email already in the pile is left as it is. A plain insert of the
    // new ones only: the role may add rows but never update them.
    const { data: have, error: readError } = await supabase
      .from("pending_charges")
      .select("gmail_id")
      .in("gmail_id", [...rows.keys()]);
    if (readError) return failed("read", readError.message);
    for (const h of have ?? []) rows.delete(h.gmail_id);
    try {
      const result = await addRows([...rows.values()], (list) =>
        supabase.from("pending_charges").insert(list)
      );
      added = result.added;
      refused = result.refused;
    } catch (e) {
      return failed("insert", e instanceof Error ? e.message : String(e));
    }
  }

  const unread = added.filter((r) => r.kind === "unread").length;
  if (rejected.length) console.warn("rejected:", rejected.join(", "));
  if (refused.length) console.warn("refused:", refused.map((r) => `${r.gmail_id} (${r.code})`).join(", "));
  return json({
    received: alerts.length,
    added: added.length,
    already: alerts.length - added.length - refused.length - skipped.length - rejected.length,
    unread,
    skipped: skipped.length,
    rejected,
    refused,
  });
});
