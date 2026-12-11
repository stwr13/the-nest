# Bank-alert reader: setup (release 1 of the bank-alert pile)

UOB emails Shawn an alert for every card charge, reversal and refund. A
small Google Apps Script in Shawn's own Google account reads those emails
every 5 minutes and posts them to the Nest's `bank-alerts` Edge Function,
which adds each one to the `pending_charges` table.

Nothing is logged to the ledger. The table is a holding pile; release 2
shows it in the app, where each charge waits for a tick. Until then the
app doesn't change and hand-logging carries on.

```
Gmail (UOB alerts) ─► Apps Script, Shawn's account ─► bank-alerts function ─► pending_charges
   read-only             every 5 min, secret header        reads, adds only       household read-only
```

What can go wrong, and what it costs:

- **The secret leaks.** Someone could add made-up rows to the pile. They
  can't read, change or delete anything, and nothing reaches the ledger
  without a tick. Fix: set a new secret in both places.
- **UOB changes its wording.** The alert lands as `unread`, with the
  bank's own sentence, so it shows up instead of going missing. Fix:
  teach `parse.js` the new sentence.
- **The database refuses an alert.** The others still go in. The
  refused one is sent again every run until it goes in, and each of
  those runs fails, so Google emails Shawn. An alert the function
  rejects outright also fails the run, but isn't sent again. Google's
  failure emails come as a daily summary unless the trigger is set to
  "Notify me immediately" (Apps Script → Triggers → the trigger's
  pencil → Failure notification settings).
- **Google answers "We're sorry, a server error occurred".** The run
  saves nothing, so the next one catches up, and the run ends quietly.
  Only if that error lasts 30 minutes does the run fail, so Google
  emails Shawn. Every other error, Google's other ones included, fails
  the run at once.
- **The script stops running.** Google emails Shawn a failure summary
  (daily, unless set to immediately as above).
  Release 2 adds an in-app warning when no alert has arrived for two days.

## 1. The table (Supabase SQL editor)

Run `db/migrations/2026-12-04-pending-charges-r1.sql`. It creates the
table, read-only for the household and add-only for the function. The
undo is in the file's header.

## 2. The function (Supabase dashboard)

1. Edge Functions → **Deploy a new function** → **Via editor**.
2. Name it `bank-alerts`. Paste `supabase/functions/bank-alerts/index.ts`
   into `index.ts`, then add the files `parse.js` and `add.js` and paste
   each one in.
3. Deploy. In the function's **Details**, turn **Verify JWT** OFF.
   (The caller is Google, not a signed-in user. The secret is the gate.)
4. Edge Functions → **Secrets** → add `NEST_ALERTS_SECRET` with a long
   random value (at least 32 characters; the function refuses every call
   until one is set). Shawn pastes this himself; it is not written down
   anywhere else, including this repo.

Check: opening the function's URL in a browser gives `{"error":"POST only"}`.

## 3. The reader (Shawn's Google account)

1. https://script.google.com → **New project**. Name it
   `Nest bank-alert reader`.
2. Project Settings (gear) → tick **Show "appsscript.json" manifest file
   in editor**.
3. Editor → `appsscript.json` → replace it with
   `supabase/functions/bank-alerts/appsscript.json`.
4. Editor → `Code.gs` → replace it with
   `supabase/functions/bank-alerts/gmail-reader.gs`. Save.
5. Project Settings → **Script Properties** → add
   `NEST_ALERTS_SECRET` with the same value as step 2.4.
6. Editor → pick `setup` in the function menu → **Run**. Google asks for
   access: it lists read-only Gmail, connecting to an external service,
   and running on a timer. Google warns the app isn't verified, because
   it's Shawn's own script: Advanced → Go to Nest bank-alert reader.
7. `setup` starts the 5-minute timer and does a first read, reaching
   back 30 days. Each run reads at most 30 emails, oldest first (Gmail
   limits how fast a script may read), so the catch-up takes a few runs.
   The log shows the Nest's answer, e.g.
   `{"received":30,"added":29,"skipped":1,...}`.

Rows from before release 2 goes live are check rows: those charges were
also logged by hand. Release 2 decides how they leave the pile.

## 4. The five-day check

The reader runs for about five days while hand-logging carries on. Then
compare every UOB alert in Gmail for those days with the table:

```sql
select date_trunc('day', emailed_at at time zone 'Asia/Singapore') as day,
       kind, count(*)
  from public.pending_charges
 group by 1, 2 order by 1 desc, 2;

select * from public.pending_charges where kind = 'unread';
```

Every card alert should have exactly one row; GIRO and other bank-account
debits are left out on purpose (the card bill's GIRO would double-count
every charge). Apps Script's **Executions** page shows every run.

## Turning it off

- Stop reading: Apps Script editor → run `stop()`. Or delete the project.
- Close the door: delete the `bank-alerts` function, or its secret.
- Remove the data: the `drop table` undo in the migration's header.
