# JOURNEY.md — how The Nest got built

One dated entry per shipped step: what shipped, what was decided, and
why. Screenshots live in `docs/snapshots/` — **sample data only, never
real ledger amounts** (this repo is public). Raw material for a future
"how we iterated" deck.

## 2026-07-16 — Idea box: in-app friction capture

Shawn's ask: stop the Notes-app-and-copy-paste pipeline — let both
users log itches inside the app during the two-week trial. Built as
feature 7 (spec amended): `ideas` table (RLS: household reads,
add/delete own; no update — the inbox stays honest), one-line input
below the ledger, "log the itch, not the fix" in the UI copy.
**Decision:** this passed the build-now bar that filtering failed —
it is the instrument for the usage trial, so its value is front-loaded;
waiting would forfeit the data. **Lesson:** the usage-earns-scope rule
has a corollary: tooling that *harvests* usage is exempt from waiting
for it. **Same-day sequel:** shipping it before its table existed
blanked the ledger — the ideas fetch was coupled into the core load.
Fixed by isolating it (`3ff209f`); header 💡 button added after the
below-the-ledger placement failed the thumb test (`af25fff`).
Blast radius should match the importance of what failed.

## 2026-07-16 — Security audit + privacy correction (`39cd3ab`)

Full pass at v1.0 close. **Verified:** anon refused on every read/
write/delete/signup/admin call (grant layer, tested live with the
publishable key); owner-only insert/update/delete confirmed in
`pg_policies` (`created_by = auth.uid()`) and armed via
`pg_tables.rowsecurity = true` on both tables; no secrets in code or
git history; no XSS sinks (all DOM via `textContent`). **Fixed:** the
`HOUSEHOLD` map shipped both login emails in the public repo — removed;
display names now come from Supabase auth metadata via
`js/identity.js`. **Decisions:** git history scrub declined — emails
were public from step 2, force-push is irreversible and only partial
(GitHub retains commits by hash; caches/forks persist), low value for
the effort. **Lesson:** an email is a username, not a secret — brute-
force defense is closed signups + auth rate-limiting + strong unique
passwords, not email secrecy. Leaked-password protection (HaveIBeenPwned
check) enabled 2026-07-16; it applies when a password is set or changed.

## 2026-07-15 — Step 1: schema + RLS (`955f7d6`)

Two tables (`expenses`, `categories`) deployed to Supabase. Two-layer
security: table grants to `authenticated` only, then deny-by-default
RLS — household-wide reads, owner-only edits. Verified by attacking our
own API with the public key: 401 on read, write, and signup.
**Decision:** disable signups *before* creating the two accounts, so
the door was never open. **Lesson:** grants gate tables, RLS gates
rows; the publishable key is identification, not authorization.

## 2026-07-15 — Step 2: scaffold + auth (`f4d9eda`)

Vanilla ES-module scaffold, green × pastel-pink palette, supabase-js
via CDN (no build step), email/password login with visible errors.
Deployed to GitHub Pages; first real login on Shawn's phone.
**Decision:** `onAuthStateChange` as the single view-state machine.
**Lesson:** iOS Chrome is WebKit — Safari rules apply identically.

## 2026-07-15 — Step 3: expense form + shared ledger (`443a191`)

Log-an-expense form tuned for the 10-second budget (defaults: today,
logged-in payer; amount+note clear after save, the rest sticks).
Reverse-chron ledger, edit/delete own entries only. **Decision:** a
data-layer file (`js/data.js`) owns every query. **Lesson:** UI hides
buttons as courtesy; RLS is the actual enforcement. Notes render via
`textContent` — XSS killed by API choice.

## 2026-07-16 — Step 4: monthly dashboard (`bffc02e`, `e77cce7`)

Headline total top-left (Z-pattern), category split bars, last-month
comparison. Computed client-side from the ledger's own fetch — zero new
queries. **Decision:** bar style chosen by rendering four candidates
and picking by eye (green fill, pink track). **Lesson:** sum money in
integer cents; floats drift.

## 2026-07-16 — Ledger polish + IDEAS.md (`ebe29f1`)

Category bold, note muted — same line, clear hierarchy. IDEAS.md
created for deferred candidates (multi-currency, filtering).
**Decision:** polish shipped features immediately; new scope waits for
usage evidence.

## 2026-07-16 — Step 6: PWA install + service worker

Manifest (standalone display, relative start_url/scope for the Pages
subpath), icon — two eggs in a nest, one green one pink — and a
service worker with a deliberate strategy: network-first for our own
files (staleness impossible while online, cache is the offline
fallback), stale-while-revalidate for the CDN, and no caching at all
for Supabase so data failures stay visible. **Decision:** categories
stay table-editor-edited in v1.0; in-app manager deferred to IDEAS.md.
v1.0 feature-complete.

## 2026-07-16 — Comparison redesign: 3-month view + average

Shawn's critique from real use: one reference month is noise — a
big-ticket June makes the anchor moot. **Decision** (from two rendered
candidates): past-3-months row under the headline plus a 3-month
average top-right; the average dilutes one-off months, the row shows
the distribution. Whole dollars in trend text, cents stay in the
ledger. Month-window logic unit-tested in Node (first-month, partial
history, zero-spend months). SPEC.md feature 3 amended — first
usage-driven spec change. Also: JOURNEY.md + snapshot practice added
to CLAUDE.md process standards.

## 2026-07-16 — Step 5: duplicate warning + CSV export (`93496cf`)

±1-day same-amount check against the database (catches the other
phone's entry), warns via confirm and never blocks — even when the
check itself fails. CSV export pages past the 1000-row API cap,
escapes properly, BOM for Excel. **Lesson:** a backup that silently
truncates is worse than none.

## 2026-07-16 — Privacy correction: login emails out of client code

Review found both real login emails hard-coded in `js/config.js` — a
public repo, and Pages serves every client file to anyone regardless.
Removed the `HOUSEHOLD` email map; display names now come from Supabase
auth metadata (`user_metadata.display_name`, set once per account) via
`js/identity.js`, unit-tested in Node (`node --test tests/*.test.mjs`).
Fallbacks stay visible: header shows the login email until metadata is
set; the
paid-by radio keeps `required` and simply asks. **Decision:** personal
identifiers never ship in repo or client code — rule added to CLAUDE.md.
**Lesson:** RLS protects rows, not facts printed in source; "no secrets"
and "no real amounts" weren't rules enough to catch PII. Still pending
(separate, deliberate steps): set `display_name` on both accounts,
scrub the two old commits from public history, then deploy.

## 2026-07-29 — v1.1 locked + piece 1: entry-first layout

Harvested the idea box (11 captures, both authors) into IDEAS.md and
scoped v1.1 with Shawn: entry-first layout, category system (+ one-time
recategorization, Blessing excluded-from-totals), ledger day-grouping +
person filter, inline amount calculator. v1.2 direction: zero-touch
capture from bank alerts (discovery fieldwork runs during the build).
**Decision:** receipt parsing's "zero raises" was anticipation, not
absence of demand — silence only counts as evidence when users don't
think the thing is already promised. Tagged `v1.0` as rollback anchor;
DB changes additive-only. Piece 1 shipped: the log form now sits above
the dashboard — both users independently asked for it on 07-19; the app
is an input tool first, a report second. Verified: section order + no
console errors in local preview, node tests green.

## 2026-07-29 — v1.1 piece 2a: categories in the database + icons + Blessing

Ran the first production migration through Shawn's Supabase session
(after his explicit go): icons + excluded_from_totals columns, four new
categories (🎁 Gifts, 💆 Wellness, 📚 Learning, 🙏 Blessing), Other
sorted last. Additive + idempotent, verified by read-back — 10 rows.
App side: icons render in dropdown, ledger, and dashboard; dashboard
math moved to js/dashboard-math.js (pure, Node-tested) and now honours
excluded_from_totals — Blessing shows on the dashboard as "not counted"
and never inflates the monthly total or past-month sums. **Decision:**
piece 2 split 2a (data + display) / 2b (manager UI) to keep ships
small. Tests 4/4; preview console clean.

## 2026-07-29 — v1.1 piece 2b: in-app category manager

Categories card + native dialogs: add / rename / icon / excluded flag,
delete-via-reassign. Cross-user reassign runs through a SECURITY
DEFINER function (reassign_and_delete_category) — the one narrow door
past the own-rows RLS policy; grants verified by read-back: execute
for authenticated only, anon/public revoked, prosecdef true.
**Decision:** category taxonomy is retroactive by design (renames free,
reassigns rewrite history, excluded flag applies at render time); CSV
exports are the time-capsules. Recorded in SPEC.md after Shawn's
pre-go design review; per-category month-on-month comparison logged in
IDEAS.md from the same conversation. **Process note:** the SQL editor's
autocomplete corrupted a typed migration ("returns void" became
"returns storage.vector_indexes") — caught by the screenshot-verify-
before-run rule; retyped single-line. Verify before run is not
optional.

## 2026-07-29 — 2b polish from phone check: header 🏷️ jump

Shawn couldn't find the Categories card (below the full ledger — right
home for a rare-use feature, wrong reachability). His fix shipped: a
🏷️ header button jumping to the card, mirroring the 💡 idea-jump
pattern. Shopping category added by Shawn himself via the manager —
the feature validating itself. Reordering wart (new categories land
after Other) recorded in IDEAS.md.

## 2026-07-29 — three phone-check fixes: 🔖 contrast, instant jump, sort bug

Shawn's second phone pass found: (1) 🏷️ faded into the pastel header
— now 🔖; (2) the jump didn't scroll at all on iOS — smooth
scrollIntoView silently no-ops in the PWA (💡 only works because
focusing its input makes iOS scroll to the keyboard); instant jump
now, reliable everywhere; (3) real bug: fetchCategories omitted
sort_order, so the manager's "append at end" computed from undefined
and sent 🛍️ Shopping to position 1 (tied with Groceries, displayed
second). Fetch fixed + deterministic tie-break; Shopping/Other
sort_order repaired by one-off SQL (the reorder-on-request precedent).
**Lesson:** the phone check catches what unit tests structurally can't
— the tests never fetch.

## 2026-07-29 — the glide, done properly: 🗃️ + hand-rolled scroll animation

Shawn wanted the 💡-style glide for the category jump — rightly. Root
cause finally clear: iOS PWAs silently ignore smooth scrollIntoView;
💡's glide was never our code, it's iOS animating toward a focused
input's keyboard. Fix: hand-rolled rAF glide (ease-out cubic, 400ms)
with a 100ms no-frame fallback to an instant jump — verified in the
frame-suspended preview (fallback) and awaiting phone check (glide).
Icon now 🗃️ (Shawn's pick for backdrop contrast). Back-to-top:
explicitly NOT built — iOS status-bar tap covers it (recorded in
IDEAS.md). Two lessons: platform quirks hide behind lookalike
behaviour, and the cheapest feature is the one the OS already ships.

## 2026-07-29 — v1.1 piece 3: ledger day-grouping + person filter

The Claire-and-Shawn de-clutter ask, live: entries now group under
uppercase day headers (per-entry dates dropped as redundant), and an
All / Shawn / Claire segmented filter sits under the Ledger title —
view-only state, re-rendered from cache, dashboard untouched. Logic
extracted pure (js/ledger-view.js, 3 Node tests: grouping order,
filter dropping empty days, empty states). Filter wiring verified
end-to-end in preview; day-header styling checked dressed at mobile
width. Tests 7/7.

## 2026-07-29 — v1.1 piece 4: inline calculator + category filter (scope change)

The amount field is now a calculator: + − × ÷ with standard
precedence, cent rounding, live "= S$x" preview, strict hand-rolled
parser (no eval — form input stays inert). iOS reality shaped the UX:
the decimal keypad has no operator keys, so four insert-chips sit
under the field (pointerdown+preventDefault keeps the keypad open).
Same ship: ledger **category dropdown filter**, combined with the
person filter — a deliberate scope change ("Build it") minutes after
Shawn raised it post-piece-3; the defer was recorded, he overruled,
IDEAS/SPEC updated in step. Tests 14/14; calculator flow verified
end-to-end in preview (chip insert → live result).

## 2026-07-29/30 — recategorization dissolved; second module scoped

The one-time recategorization was prepped (snapshot + CSV backup,
87 rows read, 7-entry proposal) and then **not needed**: Claire had
already fixed 5 of the 7 herself in the manager shipped that morning,
including the largest-single-entry judgement call I'd flagged as
"yours to make" (housewarming → Blessing; amount redacted — public
repo). Two stragglers left in Other at Shawn's
call. Her filing settled the Gifts/Blessing boundary in practice.
Scoping 07-30: The Nest's multi-module vision restated by Shawn, so
the to-do module arrives with tab navigation (Money / To-dos / Ideas)
as Ship 1 and a notifications *platform* as Ship 2 — proposed as v1.2,
reordering zero-touch capture to v1.3. Nothing locked; open-decisions
board added to the top of IDEAS.md so any session can resume cold.

## 2026-08-01 — month-navigable dashboard (Claire's find, fixed same day)

Second idea-box harvest (3 captures, all Claire) surfaced a real hole:
on 1 August the dashboard rolled over and July's category breakdown
vanished — past months survived only as totals. The moment you most
want a month's breakdown is the moment the app stopped showing it. She
found it by tapping a month name expecting drill-down, an affordance
we never built. Fix shipped the same day at Shawn's call ("can we fix
that now, first"): ‹ › month stepping on the dashboard label, plus the
comparison-row months made tappable — honouring the interaction she
reached for. Bounded to real history (no stepping before the first
entry or into the future); saving an expense now jumps the dashboard
to that entry's month so a save is never invisible while browsing an
older month. summarize() already accepted an arbitrary target date, so
the math needed no change — one new Node test pins past-month
breakdowns (15/15). Layout caught in preview: the arrows pushed the
"3-mo avg" line off the card; fixed by tucking the ‹ to the card edge
and letting the line wrap. Also decided: alphabetical category
reordering dropped (Shawn); Claire's collapse/expand capture still
ambiguous — he reads it as minimising the whole Ledger card, and we
can't tell which build she was on because the app shows no version.

## 2026-08-01 — cold-open fix: Supabase client vendored

Shawn: "slow to open… 2-3 seconds." Measured before guessing, and his
hypothesis (rendering the whole ledger) was wrong — 90 entries render
in 20ms, 500 in 20ms, 2000 in 71ms. The real cost was the CDN: the
client was imported from esm.sh, which expanded into **16 chained
cross-origin requests**, starting at ~850ms and finishing at ~1.19s,
with the last resource at 1.35s — before a single row of data was
requested. 17.5 KB total, so pure latency, not bandwidth.
Fix: vendored the official single-file UMD build (2.111.0, no external
imports) into js/vendor/, loaded with `defer` ahead of the module, and
precached with the shell (cache bumped nest-v1 → nest-v2, esm.sh
branch deleted from the SW). One same-origin request replaces sixteen
cross-country ones. The version is pinned in the filename — upgrades
are a deliberate drop-in, not a silent CDN roll. Note: this doesn't
breach the no-build-tools rule — the dependency already shipped, it
just came from someone else's server.
Two other findings recorded, not yet acted on: the SW is network-first
for the shell (every open waits on the network even when cached — a
deliberate v1.0 trade-off, and the reason a version can lag on a
phone), and `background-attachment: fixed` on the body gradient is a
known iOS scroll-jank source. Both await Shawn's call.

## 2026-08-02 — security audit: clean bill, two fixes shipped

Full audit at Shawn's ask ("no backdoor capable of accessing my Mac
Mini or just screwing things up"). Verdict: no backdoor, and nothing
in the project can reach the Mini — static files on Pages, dev server
loopback-only, network calls go to Supabase and nowhere else. The
vendored client is byte-identical to the official 2.111.0 build
(SHA-256 matched against the npm registry). Live probes from outside:
anon reads of expenses/ideas and the anon RPC call all refused (401),
and the decisive one — account signup — returns `signup_disabled`, so
"authenticated", the role every RLS policy trusts, stays a two-person
club. First-party code has zero innerHTML/eval sinks; rendering is
textContent throughout.
Two findings, both about the public repo, both fixed today:
1. **Real ledger amounts had leaked into the narrative docs** —
   SPEC/JOURNEY/IDEAS named real figures while the code obeyed the
   no-real-data rule. Amounts redacted forward (history not scrubbed —
   accepted); CLAUDE.md now says explicitly that the rule binds the
   docs too.
2. **CSP added** (meta tag — Pages can't set headers): only own-origin
   scripts/styles run, the page can only talk to itself + Supabase,
   object-src none. Verified in preview: app renders clean, Supabase
   reachable, foreign fetch / eval / injected inline script all
   refused by the browser. XSS defence is now two independent layers.
Noted, not done: CSV formula-escaping (theoretical — only the
household writes notes).
**Record corrected:** the 07-16 entry says leaked-password protection
was enabled — the dashboard (checked live via Chrome today) shows it
DISABLED and **Pro-plan-gated**; on Free it cannot be on, so either
the save never took or it was misrecorded. Accepted as-is: the
compensating controls are closed signups, Supabase auth rate limits,
and two strong unique passwords. Also observed on the email provider
panel, left untouched pending Shawn's call: minimum password length 6
with no character requirements, and "secure password change" off.

## 2026-08-02 — v1.1 closed; category audit; debrief

Debrief held, then closure: Shawn's phone check confirmed the
cold-open fix is felt, so v1.1 was declared done — tagged `v1.1` as
the new rollback anchor. The Gifts/Blessing boundary is ratified into
SPEC (money given = Blessing, purchased presents = Gifts). The
one-off category reorder was waived; in its place, a discrepancy
audit of the live categories (12 categories, 119 entries). Verdict:
**nothing alarming.** No duplicates, no orphans, icons complete,
exactly one excluded-from-totals category (Blessing). Notables, for
the record: Eating out dominates (86 of 119 entries — 72%); Fun and
Gifts have zero entries ever; the two in-app additions (Shopping,
Essentials) sit semantically close to each other and to Home — worth
a shared definition if misfiles appear; Other still holds 3 entries
including the tithe, so July's counted total stays high until it
moves (standing household item). Cosmetic only: Shopping's sort_order
slots before Other, breaking the append-after-Other pattern.
Claire's collapse ask resolved by asking her: the whole ledger is too
long. Parked with a shape (last 20–30 entries + expand all) at
Shawn's call — "not important or crucial now."
Ops note: the backup-table drop was first blocked by Claude's
permission layer (destructive SQL), then went through on Shawn's
explicit retry instruction — with Supabase's own destructive-query
dialog as the second gate. Verified after: public schema is back to
exactly categories/expenses/ideas.
A pattern from this closure worth naming: the permission layer's
denials (auth-settings typing, destructive SQL) map onto "changes a
human should explicitly sanction" — one clear re-approval in chat is
what it takes, and that friction is a feature.

## 2026-08-12 — v1.2 locked and built on a branch: piece 0 + ship 1

Scope locked by Shawn (all four open board calls answered in one
sitting): **v1.2 = ship 1 only** — tab navigation + the to-dos core,
no push yet; **piece 0 first** (version marker + cache-first service
worker); **branch-then-merge** replaces build-on-main (the v1.1 tag
stays the rollback anchor — a separate "Nest 2.0" copy was considered
and rejected: git already protects the code, and a fork would split
the one thing git can't protect, the shared database); scroll-jank
one-liner **waived** — neither phone feels it.

Built on branch `v1.2`, all in one pass:

- **Piece 0.** `js/version.js` is the single version source — the page
  footer shows it (v1.2.0) and the service worker derives its cache
  name from it, so one bump does both jobs. The SW flips from
  network-first to **cache-first with background revalidate**: the
  shell opens instantly (and offline), the refresh lands one launch
  later. That lag stopped being scary the moment it became visible —
  and it proved itself during this very build: the first post-edit
  reload served the stale CSS, the second showed the fix, exactly as
  designed, with the footer version there to arbitrate.
- **Ship 1.** Bottom tab bar — Money / To-dos / Ideas. Money keeps
  everything that exists today; Ideas gets its own tab (the 💡 header
  jump now switches tabs and focuses the box); To-dos is new: one-line
  add at messaging speed, optional due date, due-first sort with
  dateless items sinking (pure logic in `js/todos-view.js`,
  Node-tested like its siblings), overdue in red, round-checkbox
  check-off, collapsible done list. The app always opens on Money —
  same rationale as v1.1's entry-first layout.
- **RLS deviation, deliberate.** `todos` allows household-wide
  update/delete (expenses are edit-your-own): completing — or
  clearing — the other person's item is the entire point of a shared
  list. Recorded in the migration file itself.

Verified locally (mobile viewport, tab switching, sort/overdue logic
in-browser, zero console errors, 19/19 Node tests). NOT yet merged:
the migration (`db/migrations/2026-08-12-todos-v1_2.sql`) must run in
the Supabase SQL editor first, then merge → Pages deploy → phone
check. Note for that check: cache-first means the SECOND launch after
deploy shows v1.2.0 in the footer — the first launch still serves the
old build. That's the feature working, not the deploy failing.

## 2026-08-12 (later) — v1.2.1: the form opens on your usual category

Raised by Shawn during the v1.2 phone-check wait: "can we have Eating
out as the default — on a daily we use that in comparison to others."
Built as a smart default rather than a hardcode: the expense form's
cold open lands on the category the signed-in user logs most (their
own entries, last 60 days, all-time fallback — pure logic in
`js/category-default.js`, Node-tested). Today that IS Eating out for
both accounts (72% of the ledger); if habits change or the category
is renamed, the default follows without a code change. Per-person by
design — Claire's habit sets Claire's default. Within a session the
last pick still sticks (existing behaviour). Version bumped to 1.2.1
— the phone-check target in the footer moves accordingly.

## 2026-08-12 (close) — phone check: Shawn verified; the one-time re-add

The installed PWA would not pick up the deploy — WebKit's known sticky
cache on standalone home-screen apps, the exact disease piece 0 cures,
but the phone had to swallow the new build once to get the cure.
Browser-on-phone confirmed the deploy reached the device (isolating it
to the installed app's cache), so: delete icon → re-add from the share
sheet. One-time cost; data untouched in Supabase. Shawn is on v1.2.1
(Chrome on iOS — same WebKit), tabs live, smart default live, first
to-do added. Pending to fully close ship 1: Claire's cross-account
check-off (exercises the household-wide todos RLS) and her own
re-add, no urgency — her old build keeps working against the
migrated database.

## 2026-08-12 (v1.2.2) — ship 1 CLOSED by the household test; urgent flag

Claire checked off Shawn's to-do from her account — the
household-wide todos RLS verified in real use, closing ship 1's last
gate. First live-use raises arrived within the hour, and the fast one
shipped same-session: **urgent flag** — checkbox on the add form,
urgent items pin above everything (even dateless ones above overdue
dated ones — that gap was the ask), red URGENT tag, and an
Urgent/Not-urgent toggle on open items for either account, because
"this became urgent" is half the value. Column added additively
(boolean default false — old clients unaffected); sort logic stays
pure and Node-tested (26/26). Version 1.2.2.

The second raise — a separate to-buy/shopping list against future
overcrowding — was deliberately NOT built: the list is hours old, and
the SPEC rule (usage, not imagination, earns a place) exists for
exactly this. Parked in IDEAS with its reasoning.

## 2026-08-12 (v1.3.0) — To-buy list: the Telegram workflow comes home

The shopping list parked hours earlier under the two-week rule got
unparked by better evidence: Shawn surfaced that the household ALREADY
runs a shopping/reminder list — over Telegram. That flips the entry
from prediction to observed behaviour predating the app; the rule is
"usage earns a place," and the usage existed, just elsewhere. Built as
a fourth tab (🛒 To-buy): same table with an additive `list`
discriminator ('todo'|'shopping'), same check-off/urgent/delete
machinery, lean form (item + urgent, no due date), check-offs read
"bought by". Pre-migration rows count as to-dos; old clients
unaffected. 27/27 tests. Version 1.3.0.

Also scoped in conversation: **reminders**. Two routes on the table —
Telegram bot (pg_cron + Edge Function posting into the household chat;
token server-side per the no-secrets rule; recommended first: it's the
channel they already use, and it opens the later bot→Nest capture
lane) vs iOS Web Push (the Ship 2 spec; heavier, per-device permission
+ VAPID + subscription storage). Awaiting Shawn's go on the Telegram
route.

## 2026-08-12 (v1.3.1) — rows uncrowd: Edit/Delete replaces the toggle

Shawn, minutes into using the urgent flag: the checkbox at add-time is
right, but the per-row Urgent/Not-urgent toggle crowds the list — "once
it's logged, edit/delete should be there." Replaced with the
expense-form pattern both users already know: open rows carry Edit and
Delete only; Edit loads the item back into its list's form (body, due
date, urgent), the button flips to Update with a cancel. Urgency,
wording, and due-date changes are now one affordance instead of three.
No schema change. 27/27 tests. Version 1.3.1.

## 2026-08-12 (v1.3.2) — three tabs, money bag

Shawn's trim after a day of tabs: the Ideas tab goes — "no point, it's
a smaller function" — the capture box returns to the bottom of Money
where it lived pre-tabs, still one 💡 header tap away (the tap now
switches to Money, focuses the box, and lets the iOS keyboard animation
do the scrolling). And the Money icon swaps 💸 → 💰 — a money bag, not
money flying away, which on reflection was the wrong omen for a
household ledger. Tab bar: Money · To-dos · To-buy. 27/27 tests.
Version 1.3.2.

## 2026-08-13 — v1.4.0: cards + miles-cap tracking (the deadline build)

The sign-off ask, built next morning, well before the Sep 1 deadline.
Shawn's lock answers reframed the feature: not "tag entries with a
card" but CAP TRACKING — the at-the-shop question is "which card
still has bonus headroom?" Shipped: in-app cards manager (name,
monthly cap, earn-rule note; seeded "PayNow / transfer" so the
required select works from launch); required card on every new entry
with the per-person smart default (defaults generalized in
category-default.js); a Cards area on Money — per card for the viewed
month (follows the dashboard's ‹ › nav): spent vs cap, progress bar,
red "cap hit" flag, and a "Most headroom" line, which IS the v1
recommend feature (cap-aware; merchant-aware earn rules stay out
until real use demands them — the note field carries the rule for
human eyes instead). Card sums deliberately include
excluded-from-totals categories: Blessing spend still earns miles.
Editing a pre-v1.4 entry shows a temporary "(unspecified)" option —
old entries stay honest (clean-start decision), new entries must
pick. CSV export gains a card column. FK on-delete-restrict; deleting
a card with history maps to "rename it instead". 31/31 tests.

## 2026-08-13 (v1.5.0) — "which card at this shop?" answered with chips

Shawn pushed back on the v1.4 deferral with two concrete cases
(Watsons; an F&B place) — and the pushback was right: what stays out
is merchant DETECTION (no data source), but the decision logic itself
is buildable. Shipped: **earn tags** per card — free-form,
comma-separated, the household's own vocabulary, deliberately not a
fixed menu (a fixed set would inevitably be wrong for specific cards;
this way the model can't disagree with reality, because the user IS
the model — the app contributes ranking and cap math). The Cards area
grows a **"Which card for…" chip row** built from the union of all
tags: tap `retail` at Watsons → answer pill names the best card and
its headroom, matching cards float up ranked by remaining cap,
cap-hit matches stay VISIBLE flagged "cap hit" (that's the warning
that saves wasted spend), non-earning cards dim. All-capped-out gets
said plainly. Chips can never go stale — they come from the cards'
own data. 34/34 tests. Version 1.5.0.

## 2026-08-13 (v1.5.1) — cards ordered by month spend; buckets split (data-only)

Two refinements from live strategy use. (1) Data-only, no deploy:
Shawn caught that pooled caps hide the moment that matters — "I won't
know when I hit $750 dining" — so Solitaire and PPV became two card
rows each (Dining/Transport at $750, Mobile-tap/Online at $600), true
per-bucket caps with no schema change. (2) This release: the Cards
area now orders by the viewed month's spend, busiest first, ties by
manager order; with a chip active, tag-ranked matches still lead. The
form's card dropdown deliberately keeps fixed order — pickers that
reshuffle break muscle memory, and the smart default already does the
speed work. 34/34 tests. Version 1.5.1.

## 2026-08-14 (v1.6.0) — mini card faces

Shawn: "just words gets boring after a while" — right, and cheap to
fix. Each card row now leads with a CSS-drawn mini card: the card's
own colour (a new `color` column, editable via a colour picker in the
card dialog), a diagonal sheen, gold chip, and network circles.
Deliberately NOT real card artwork — copyright, plus the repo is
public and the CSP is self-only by design; a colour evokes the
physical card without importing anyone's brand assets. Colours loaded
for all 12 rows (rose-gold Solitaires, OCBC/HSBC twin reds, Citi/
KrisFlyer navies, DBS pink, platinum PPVs, graphite PRVI, PayNow
purple). Base colour paints everywhere; the gradient layers on where
color-mix is supported. 34/34 tests. Version 1.6.0.

## 2026-08-14 (v1.7.0) — real card faces, kept private

Shawn asked for actual card pictures in the entry form and the card
list. The line that made it buildable: bank card art must never enter
the PUBLIC repo (that's republishing copyrighted assets) — but a
PRIVATE Supabase Storage bucket behind auth is personal use, same
boundary as the card names and caps themselves. Shipped: `cards`
bucket (private; household-read policy; uploads owner-only via
dashboard), `image` column, signed-URL loading (12h expiry, batch,
falls back silently to the v1.6 CSS minis on any failure — art must
never block the ledger), CSP img-src widened to the app's own
Supabase domain only. The form's card dropdown became a **visual
picker** — a scrollable strip of tappable card faces driving the
hidden select, so validation, smart default, and the "(unspecified)"
edit case all survive unchanged. Cards area rows show the real faces.
All 9 official card images sourced from the banks' own sites by
research agents (UOB PRVI ships only as an animated GIF cycling
networks — first frame extracted), normalized, uploaded, and wired;
both Solitaire buckets share the physical card's face, ditto the PPV
pair; PayNow keeps its purple CSS mini. 34/34 tests. Version 1.7.0.

## 2026-08-14 (v1.7.1) — picker strip → grid

Shawn, on first phone contact with the strip: "drop down is faster to
select isn't it? Sliding left and right may not be most efficient."
Half right — a dropdown is actually three interactions (open, wheel,
pick); the strip's real sin was hiding most cards off-screen. Fix:
a wrapped 4-across GRID — every card visible, one tap, no sliding —
ordered by the current user's own usage (pure `usageRank`,
Node-tested; never-used cards keep manager order at the back), with
qualifier labels on shared faces (the two Solitaire buckets both wear
the rose card; their tiles now read just "Dining" / "Transport").
The "(unspecified)" tile stays first while editing a pre-card entry.
35/35 tests. Version 1.7.1.

## 2026-08-14 (v1.8.0) — the group-bill split, and two SW bugs it flushed out

Shawn: what about group dining — what the card was charged vs what I
actually spent? A real hole: one number was doing two diverging jobs.
Shipped: **amount stays the household's true expense** (dashboards,
categories); a new optional **"Charged to card"** field records what
hit the card (blank = same as amount, so the everyday flow is
unchanged); card caps and the which-card chips now count the charged
figure — the bank neither knows nor cares who PayNow'd you back.
Same calculator rules in both fields. CSV gains the column.
Deliberately NOT built: IOU/who-owes tracking — the field records the
split's effect on caps, not the debts.

Preview testing flushed out two real service-worker bugs, both fixed
in this release: (1) the background refresh wasn't under
event.waitUntil, so a quickly-closed page could let the browser kill
the SW mid-write and the cache never advanced; (2) install's addAll
went through the HTTP cache, so a SW installing inside the CDN's
10-minute max-age window could bake STALE files into its new cache —
a torn build (fresh version.js, stale index.html — watched it happen
live). Install now uses cache:"reload" Requests; the runtime refresh
uses cache:"no-cache" revalidation. 36/36 tests. Version 1.8.0.

## 2026-08-14 (v1.8.1) — group split goes total-first

Shawn, within the hour: "why not a simple checkbox — in Log an
expense I will put the total amount first." Right about the capture
order: at the terminal the number in your head is the TOTAL, and
v1.8.0 made you compute your share first. Reworked: Amount is always
what you paid; a "Group bill — I paid for others too" checkbox
reveals "Our share" (own calculator + live preview, so 200/4 shows
= $50.00). On save the total feeds the card's cap math, the share is
the recorded expense. Unticked = the everyday one-number flow,
untouched. Editing a split entry reopens total-first. Data model
unchanged from v1.8.0 — this was purely capture ergonomics.
36/36 tests. Version 1.8.1.

## 2026-08-14 (v1.8.2) — the split reads itself from the expression

Shawn, with a live screenshot mid-dinner-log: he types 815÷5×2
anyway — the total bill, five ways, times two for the household. "Not
me having to input the total again." He's right for the third time
today: the expression already CONTAINS both truths. Now the checkbox
is the whole interaction — ticked, the FIRST NUMBER of the expression
is what the card was charged (815) and the RESULT is the recorded
expense (326). No second field at all (v1.8.1's share field lived
four hours). A live legend under the checkbox spells out exactly what
will save: "Card charged $815.00 · our expense $326.00" — and nudges
when the expression is a plain number (no split expressed). Editing a
split entry synthesizes a sum with the same contract (charged-diff),
legend making it legible. leadingNumber() joins the pure calculator
module, tested. Data model untouched. 37/37 tests. Version 1.8.2.

## 2026-08-17 (v1.9.0) — the compact form: everything on one screen

Shawn, from a live phone screenshot: the Money form ran past the fold —
the screen ended at Group bill, with Date, Note and Save below it.
Ask: compact, mobile-first — "more is on the screen." Three iterations
in one sitting, each against a rendered iPhone-width preview (headless
Chromium on mock data — the preview-before-commit loop, no deploy
burned): (1) ops beside the amount input in one row — rejected, the box
got too small for sums like 3.5+6+2; (2) his counter-design: calc keys
stacked 2×2 beside a full-height amount box — the box grew ~2.4× wider
AND taller while the keys kept their footprint; (3) Paid by moved
beside Category on the same pattern — pills stacked like the keys,
select stretched to match. His final catch: the amount and category
boxes ended at different right edges — "visually it's ugly." Fixed with
one shared `--form-aside` width for both right-side columns; the two
blocks now mirror exactly. Density pass rode along: card padding
1.5→1.1rem on phones (desktop keeps 1.5), tighter labels/inputs/gaps —
font held at 1rem, the iOS auto-zoom floor. Placeholder shrank to
"0.00": the visible keys teach the calculator now. **Deliberate
tradeoff:** pills and keys sit at 36–38px, under Apple's 44px
guideline — they're chunky, isolated targets. **Lesson:** the user's
layout instinct beat the first implementation — he wasn't asking for
"ops on the right," he was asking for a bigger box; the stacked-keys
shape gave both. Whole form now fits one screen through Save. Other
surfaces verified by render (To-dos, ledger, dialogs — they inherit
the tightened primitives). 37/37 tests. Version 1.9.0.

## 2026-08-17 (v1.9.1) — the date box learns to stay in its lane

Shawn's phone check of v1.9.0: everything landed except the Date
field — wider than every other input, value centered. iOS renders
`type=date` at intrinsic width with centered text, ignoring the shared
input styling; the desktop-engine preview couldn't show it. Fix:
`-webkit-appearance: none` plus the `::-webkit-date-and-time-value`
text-align reset — the one field the mock can't vouch for is exactly
the one the phone check exists to catch. Version 1.9.1.

## 2026-08-17 (v1.9.2) — centered date, by choice this time

Correction from Shawn on v1.9.1: the centered date value was never the
bug — he wants it centered; only the overflowing width was wrong. The
left-align reset is now an explicit center (appearance:none left-aligns
on some WebKit versions, so stating it beats trusting the default).
Lesson: a quirk report names the symptom, not the verdict on every
symptom's sibling — the misalignment was the complaint, the centering
was the design. Version 1.9.2.

## 2026-08-17 (v1.10.0) — the ledger answers back: day totals + the saved-jump

Two asks in one sitting, both from real use. **Shawn:** after logging,
the verification trip to the ledger is a long scroll — give it a
button. Shipped as a "Saved ✓ — check it in the ledger ↓" line that
appears after every save: a tap glides to the new row and flashes it;
if the active filter would hide the row, the jump resets to All first —
a jump that lands nowhere reads as a lost entry. Deliberately a button,
not an auto-scroll: auto would hijack back-to-back logging. **Claire:**
see daily spending, and the past two days. Day headers now carry the
day's counted total beside the date (excluded categories stay
uncounted, matching the dashboard's "spent"; totals follow the active
filters), and the newest header's right side glances back two calendar
days in whole dollars, zero-filled — a quiet day is a fact, not a gap.
Three design rounds against rendered previews, all Shawn: total beside
the date, not far right; the freed right edge takes the two-day FYI;
an oval on the newest date so the eye anchors there first. Pre-push
audit: insert().select("id") verified against the household-read RLS
policy; the returned id made a courtesy, not a contract — if it ever
came back empty, throwing would report "couldn't save" on an entry
that DID save, the double-log trap; the jump falls back to the ledger
top; headers wrap on tiny screens. 41/41 tests. Version 1.10.0.

## 2026-08-17 (v1.10.1) — the oval takes the total in

Refinement on sight of v1.10.0: the anchor pill should hold the date
AND the day's amount as one unit — they're one fact ("today: this
much"), so they share one shape. Version 1.10.1.

## 2026-08-20 (v1.11.0) — Note grows, Date shrinks: the third mirrored row

Shawn, closing the compact-form thread: the date "doesn't need to be
so long", the note needs room — "we type the details often... so we
can see what we type". Note and Date now share the form's third
big-left/small-right row: Date drops into the shared --form-aside
column (same width as the calc keys and the Paid-by pills — three rows,
one rhythm), and Note takes the rest as a one-line textarea that grows
with its content. Growing beats the smaller-font idea he floated:
under 16px, iOS zooms the page on focus (the standing no-zoom floor),
and smaller text still scrolls out of a one-line input — wrapping is
what actually shows you what you typed. Newlines collapse to spaces on
save (a note is one thought); the ledger renders unchanged. resizeNote
fires on input, on edit pre-fill, and on both resets, so the box never
stays stretched after its content is gone. 41/41 tests. Version 1.11.0.

## 2026-08-20 (v1.11.1) — date left, note capped at two lines

Phone check of v1.11.0, two refinements from Shawn. Date moves to the
LEFT of the row — the rarely-touched field steps aside, the note takes
the prime slot — and its type drops to 0.9rem so the value sits in the
narrow box with air instead of cramping (idle-small, 16px on focus:
the iOS zoom trigger reads the focused size, so the floor is honoured
exactly when it matters). The note's growth is capped at two lines —
household fact, recorded as asked: we don't type more than two lines
of detail; past the cap it scrolls inside rather than stretching the
form. En route the mock exposed that flex-basis and the JS-set height
fight over a textarea differently per engine — flex:none ends the
argument. Version 1.11.1.

## 2026-08-20 (v1.12, code side) — the Nest learns to speak: Telegram reminders

The parked next lane gets built — Shawn's go after a cost/architecture
walkthrough (his sharp questions: does his Telegram need to be open
anywhere? No — cloud-to-cloud, the bot is its own account; does the API
burn tokens? No — Telegram's "token" is a password, not a currency;
zero AI anywhere). First server-side piece of the app: pg_cron (01:00
UTC = 09:00 SGT) → `send-reminders` Edge Function → one digest of
due-today + overdue to-dos to the household chat, silent when nothing's
due, ‼️ for the urgent flag, "today" computed in Asia/Singapore.
Security holds the standing lines: token/chat-id/cron-secret live in
the function's secret store only — the committed cron SQL carries a
`<CRON-SECRET>` placeholder because the repo is public; the function
answers 403 to anything but the matching header; plain-text sends (no
parse_mode) for the same reason the app only uses textContent. Not live
yet: activation is Shawn's ~10-minute paste run (docs/telegram-
reminders.md, written paste-by-paste). No client change, no version
bump — the footer version stays an app-build marker.

## 2026-08-20 (v1.12, addendum) — one topic, not the whole chat

Same-day follow-up to the Telegram lane, from Shawn's question about
where the digest would actually land: does a bot in the household chat
mean a bot *reading* the household chat? No — Telegram bots run in
privacy mode by default and receive only /commands and direct replies,
never normal conversation, so a plain-member bot is deaf to the couple
talk by design. That guarantee is now written into the setup doc rather
than left as something to trust, along with the sharper option: a small
dedicated group (us two + bot) buys separation that needs no guarantee
at all. Code side, `TELEGRAM_TOPIC_ID` became an optional secret — when
present the send carries `message_thread_id` so the digest lands in one
topic of a forum-style group; absent, it posts to the group root. The
doc explains where to find the id (tap a message → Copy Link, middle
number). Optional-by-absence, so nobody who doesn't use topics has to
think about it. No client change, no version bump.

## 2026-08-28 (v1.12.1) — the blank screen only a reopen could cure

A real symptom, finally understood: on the first launch of the day the
app sometimes came up blank — no login, no ledger — and closing and
reopening was the only fix. The cause sat in the boot path. Both views
start hidden and the auth handler is the ONLY thing that unhides one,
but supabase-js won't emit `INITIAL_SESSION` until it has refreshed an
expired token — a network round-trip. On a cold open, radio still
waking, that refresh can hang, and a hung refresh means no event, which
means no view, forever. The app wasn't broken; it was waiting, silently,
with nothing on screen to say so.

Fix is a 4-second watchdog: if neither view is visible by then, surface
the login view with a visible line — "Still connecting — this screen
will sort itself out in a moment." When auth does answer, the handler
wins: it clears the message and shows the correct view, so a slow
network costs a beat of honest text instead of a dead screen. The rule
underneath it is the same one the save path already follows: fail
visibly. A blank screen is the worst failure mode available — it is
indistinguishable from a broken app, and it teaches the user that the
thing is unreliable even when it isn't.

Reproduced before it was fixed, against a stand-in endpoint made to
hang, and verified in preview. Still wants one real cold-open
confirmation on the phone. Version 1.12.1.

## 2026-09-18 (v1.13.0) — the ledger gets shorter, the bars get a memory

Two long-standing raises shipped in one sitting, both cleared by a
session where Shawn was explicit about having no time to think: "strapped
for time... currently it's working and the tracking becomes a habit
already." A habit is the strongest signal this app has ever had — it
means the daily job is done and the remaining asks are about living with
the data, not capturing it.

**Ledger cap** (Claire, raised twice since July — the whole list is
"unnecessary and unsightly"; shape from Shawn: last 20–30 with an
expand). `capGroups` cuts at 25 entries but on WHOLE days only: a
part-day would print a day total that doesn't match the rows beneath it,
and a total that lies is worse than a long list. The newest day always
survives however big it is, so today is never what gets hidden. The
expand control appears only when something is genuinely hidden — a "show
all" over a list that already shows all is a lie about length. One trap
closed on the way: editing an old entry keeps its old date, so its row
can sit below the fold; the saved-jump now expands before giving up,
because a jump that lands nowhere reads as a lost entry.

**Per-category month-on-month** (Shawn, 2026-07-29, during the 2b
review). `summarize` now returns the previous month's per-category
totals from the same pass — the data model always supported this (every
entry keeps category_id + date forever), only the delta was missing.
Each bar carries its move: ▲ in the alert colour for a rise, ▼ in green
for a fall, "same as Aug" when flat, and nothing at all where last month
has no such category — a delta against nothing is not a 100% rise, it's
a category that didn't exist yet.

Pre-push catch: `.cat-row span:last-child` also matched the new delta
span nested inside the value wrapper and overrode its colour — the
classic descendant-selector collision. Scoped to a direct child, with
the wrapper carrying the colour so the amount still inherits it. Caught
by reading the existing CSS before writing the new rule, not by seeing
it break. 43/43 tests. Version 1.13.0.

## 2026-09-18 (v1.14 groundwork) — the registry that predicts, the ledger that records

Recurring commitments get their foundation, prompted by Shawn naming the
gap precisely: some things "I don't even input because I don't 'spend'"
— Spotify, ChatGPT, Claude, insurance. The diagnosis that shaped the
build: it isn't that recurring items are tedious to type, it's that
**there is no spend moment, so there is no trigger**. Subscriptions are
designed to be unconscious. No amount of habit fixes that; only a due
date can.

Settled first, in conversation, and worth keeping because it decides
everything else: **the ledger mirrors money movement.** One row per
actual charge, on the actual date, with the actual payment mode. Shawn's
own reconciliation instinct produced the rule — splitting an annual
premium into twelve phantom entries would break any attempt to check the
ledger against a statement. So amortisation (a yearly premium shown as a
monthly figure) is a REGISTRY view and never reaches the ledger. The
registry predicts; the ledger records; the only bridge is a person
tapping Confirm. Nothing auto-commits — the day you cancel Spotify is
the day auto-commit starts lying, and it's the day nobody is looking.

The third case settled itself on existing machinery: a large monthly
investment-linked premium must be in the ledger (it left the account,
reconciliation needs it) but must not count as spending (it would swamp
the household number every month and teach both of them to distrust the
total). That is exactly what `excluded_from_totals` already does for
Blessing — no new mechanism, and the card-cap math already counts
excluded spend because the bank does.

Shipped in this commit: the migration (recurring table, nullable
`expenses.recurring_id` with on-delete-restrict so a row with history is
deactivated rather than deleted, two RPCs) and the pure maths with
tests. `confirm_recurring` is atomic and pins the confirm to the due
date the caller SAW — the due strip is household-shared, so without that
guard both phones tapping at once write the charge twice. It dates the
expense on the DUE date, never today: confirming a week late must not
misdate the charge. `skip_recurring` is deliberately separate from
deactivating, because a cancellation mistaken for a skip returns as a
phantom next month while the reverse costs nothing.

`anchor_day` is stored apart from `next_due` for one reason: an item
anchored on the 31st must land on the 28th in February and RETURN to the
31st in March. Stepping from the previous due date instead would pin it
to the 28th permanently — tested both directions, leap years included.
51/51 tests. Screens still to build.

## 2026-09-19 (v1.15.0) — Coming up: a snapshot, deliberately not a calendar

Phase 3 of the founding vision ("shared calendar, things we want to
do") finally built, and the design was decided by Shawn doubting his
own request: "I'm not sure if I'm overbuilding this or over-engineering
it, because calendars already exist."

He wasn't — but only because of the word he reached for. He said "one
snapshot", not "a calendar", and the two are different objects. A
calendar holds your dentist appointment; Google already does that
better, on both phones, and building it again would be pointless. A
snapshot of what's coming *for the household* — a charge landing, a
chore due, an evening booked — is something Google structurally cannot
assemble, because it knows nothing about the money or the lists. The
test is written into the module so it survives the session: **would a
dentist appointment belong here? If yes, it belongs in Google.**

That decision paid for itself immediately in what got left out. A
forward-looking list, not a month grid. No recurrence rules, no
invites, no reminders, no Google sync — each is a step toward being a
worse copy of the calendar already on the phone, and the migration
comment says so, because the pressure to add them will come later from
someone who has forgotten why. Overdue items are excluded too: they
already have two homes (the To-dos tab, the due strip), and repeating
them here would quietly turn "what's coming" into "what's late", a
different question with two existing answers. What it does carry that
nothing else can: the figure the dashboard cannot know — what is still
to land before the month ends.

The risk, named to Shawn before building rather than discovered after:
if most of their joint events live in Google, the view will feel thin,
because adding them here is manual. Not solved with a sync build — too
big, too fragile. The precedent says wait: the shopping list migrated
out of Telegram once the app was a better home, and two weeks of use
will say whether events do the same.

**Someday** shipped alongside it as a third value on the todos `list`
discriminator. A wish is not a task — no date, never overdue, and
checking it off means "we did it" rather than "handled" — but it is
structurally the same row, so it rides the existing machinery rather
than earning a table. It earned a *section* inside To-dos, not a tab:
six bottom tabs is past what a phone carries, and a wishlist is a
monthly interaction, not a daily one. Five tabs verified legible at
375px before committing to the arrangement.

Migration run by Claude through the Supabase dashboard and verified in
the database (events: 8 columns, 4 policies; `todos_list_check` now
admits 'wish'). 58/58 tests. Version 1.15.0.

## 2026-09-19 (v1.15.1) — the number that mixed two months

Shawn, hours after v1.15.0 shipped, asking the right question about the
summary line: "is it showing $500 of recurring charges coming up in the
next 30 days?" It was — and that was the bug, though nothing was
broken. The horizon window is a ROLLING thirty days, so on 19 September
the figure quietly included a 2 October charge, while the words "still
to land" implied "before this month ends". Anyone would have added that
number to the dashboard's "spent this month". The result would have
meant nothing, and nothing would have flagged it.

The fix is a split, not a relabel. The headline is now the rest of the
current month — the figure that actually composes with the dashboard —
and whatever else sits in the window is shown beside it as its own
fact, never summed into the first.

His second question ("if I click that, will it show me what those
are?") had the answer "no, scroll down and mentally filter out the
chores and events", which is not an answer. The line is now a button:
it opens to every charge with its date and amount, the ones past the
month boundary greyed, so the headline is checkable against its own
rows rather than taken on trust.

Worth recording as a pattern, not just a fix: both catches came from
him reading a single line of summary text closely and asking what it
actually counted. A derived figure earns its place only if the reader
can get back to the rows behind it — that is the same rule the ledger
already follows, arriving late to the dashboard. 60/60 tests. No
migration. Version 1.15.1.

## 2026-09-20 (v1.16.0) — the card tells you it's full

Shawn, with a screenshot of the card picker: could the card be
clickable, so checking whether he'd maxed one out didn't mean two or
three scrolls down to the Cards area — "or an additional can be in the
picture to be red hue once max has been hit?"

Two ideas, and the second is the better one, because a jump still costs
a trip. The question "have I maxed this out?" is asked *while choosing
a card* — that is the only moment it matters — so the answer has to be
on the card. The real cost of three scrolls was never the scrolling; it
was that the question went unasked, and the spend landed on a card that
had stopped earning.

Each capped tile now carries a thin fill bar: green while there's room,
pink past 80% so the bar warns before the tile does, and at the ceiling
the whole tile turns — red border, greyed-out art, red name, FULL. The
desaturation is what does the work: a spent card reads as spent before
any word is processed. Uncapped cards get no bar, because a permanently
empty gauge would say "nothing spent here" rather than "no ceiling".

Exact headroom went into aria-label instead of onto the tile — four
columns at phone width leave no room for a figure, and that label is
the only form a screen reader would otherwise get. His clickable idea
survives as a small "caps ↓" link by the Card label, for when the
detail genuinely is what's wanted.

Computed against the current month always, even while editing an entry
from an older one: the cap question is about now, not about the month
the entry belongs to. Version 1.16.0.

## 2026-09-20 (v1.16.1) — one affordance, not two

Shawn on the v1.16.0 screenshot: "Why another link for the caps? Why
not just click card and it brings me there too? But make 'card' more
obvious that it's clickable."

Right on both counts. The separate "caps ↓" link was a second control
for a job the label was already sitting beside — and of the two, the
label is the one the eye lands on. The label is now the button.

What makes it non-trivial: it has to keep reading as a field label
while being visibly tappable, inside a form where every other label is
plain grey text. It keeps the label's exact metrics and spends the
difference on colour and a stated destination — "Card" in green with a
"see caps ↓" pill — so it is the only label in the form that looks like
it leads somewhere. Making it obvious was the harder half of his
request, not the merging.

Consequence worth noting: the <label> element went with it, so the
select carries its own aria-label now and keeps an accessible name in
both states (picker showing, or the raw select when no cards exist).
Version 1.16.1.

## 2026-09-20 (v1.16.2) — subtracting the word

Shawn, on sight of v1.16.1: "let's remove the FULL, the current red
border and grey out card is sufficient. Too many words gets messy
visually."

Four signals were carrying one state — red border, desaturated art, red
name, and the word. The word was the weakest of them and the only one
that cost a line of vertical space, so it went. A second benefit fell
out that wasn't asked for: every tile is the same height again, which
tightens the grid and pulls Save up the screen.

The pattern across v1.16.0 → .1 → .2 is worth naming, because all three
came from Shawn looking at a rendered screen rather than a description:
first put the state where the question is asked, then merge two
affordances into one, then subtract the redundant signal. Each step
removed something the previous one had added. The state still reaches a
screen reader through the aria-label — words belong there once the
visual carries the meaning. Version 1.16.2.

## 2026-09-20 (v1.17.0) — the rule that expires

Shawn, having just re-picked his UOB Lady's Solitaire bonus categories
for Q4 (dining and family), asked three things at once: should the app
preload those categories, should he simply keep them updated in the
app, and should it store the earn details of every miles card.

The first answer was already written down. v1.5's comment in
cards-math.js says tags are the household's own vocabulary
"deliberately not a fixed menu, so the model can't be wrong about how
a specific card earns; the app only contributes ranking and cap math."
That holds, and it is worth restating why: bank terms change without
announcement, carry MCC exclusions and minimum spends, and a wrong
rule costs real miles quietly for a whole quarter. A wrong rule
entered by the bank's own customer is a mistake; a wrong rule asserted
by the app is a betrayal of the one thing the Cards area is trusted
for. So the app still refuses to know.

But the question exposed a real defect, and it is not storage — it is
**staleness**. A card whose categories are re-picked each quarter will
go on being recommended under last quarter's rules with no error and
no flag. The failure has no symptom, which is what makes it expensive.

So: an optional "rules good until" date. Past it, the Cards area says
the rule needs a check, and the card sinks below every card with a
confirmed rule in both the generic recommendation and the per-tag
chips. Flagged, never hidden — a stale rule is usually still roughly
right, and hiding the card would replace a loud silence with a quiet
one. The test that matters guards exactly the inversion: an expired
card with MORE headroom must lose to a confirmed one.

The flag deliberately does not appear on the picker tile. That tile
answers "am I maxed out", and a second unrelated warning there is
precisely the clutter subtracted in v1.16.2 the same day.

Note widened 120 → 500 characters: "4mpd online only" fits in 120,
"10 mpd on dining + family, min $800/month, excludes utilities" does
not.

Refused, and recorded so it isn't revisited: a per-period earn-rules
table with valid_from / valid_to and per-category rates. That models
the *history* of rules, and the history has exactly one reader — no
one is ever going to ask which card was best last July. The rule in
force is the only one with a consumer, and what it needed was an
expiry, not a timeline. Version 1.17.0.

## 2026-10-31 (v1.18.0) — retiring a card without losing its history

The Lady's Solitaire converted to the standard Lady's, which has one
bonus category instead of two. The Dining bucket was renamed in place,
so its entries stayed attached. The second bucket couldn't be deleted
because past entries point at it, and the foreign key is
on-delete-restrict on purpose: history keeps its card. The data-only
fix was to strip its cap and tags. That took it out of every
recommendation, but its face stayed in the logging picker, one wrong
tap away from a new entry. Shawn saw it there in the live app and
asked for it gone.

So cards now have a **retired** flag, a checkbox in the card editor.
A retired card is left out of the logging picker, the recurring form's
card list, the tag chips, "Most headroom" and the per-tag ranking. It
stays attached to its old entries and its spend still counts in past
months. Editing one of those entries brings it back as a temporary
option, the same mechanism a pre-card entry already used. Without
that, the select would quietly fall back to another card and a save
would move the entry. It also stays in the Cards area, last and
dimmed, labelled "retired — not in the picker", because that list is
also the card manager and a card that can't be reached can't be
un-retired.

The delete error now says "Tick Retired instead" rather than "Rename
it instead". Renaming was the old workaround, and it is what left a
"· retired" tile in the picker in the first place.

Not built: hiding retired cards from the Cards area altogether, or a
separate archive view. One retired card doesn't justify a second
screen. Migration run against production and verified. 67/67 tests
(3 new, including the case that matters: a retired card with more
headroom never wins). Version 1.18.0.

## 2026-11-07 (v1.19.0) — the registry outgrew the daily screens

Recurring went from 7 active items to 26 in one sitting through the SQL
editor, and two screens that had been fine quietly stopped being fine.
The due strip sat above the log form on both phones at about 169px a
row, so a normal week's backlog would have undone the one-screen form
from v1.9. Coming up listed every charge in its window and read as a
bills list, burying the events and to-dos it exists for. Nothing was
broken, which is why it needed saying: the registry worked exactly as
built, and that was the problem.

**Due now folds to one line**, about 70px, hidden when nothing is owed.
Opened, each item is a compact row with its amount and how late it is,
and Edit and Skip behind the same amount editor and skip fork as before.
**Confirm all** only exists in the opened view, so the amounts have been
seen first, and it is not a new write path: it runs the same doConfirm
per item, so every item keeps its duplicate check and its pin to the due
date the phone saw. A possible duplicate is the one thing that
interrupts it. Answer no and the run stops with the rest still listed.
If the other phone got there first, nothing was logged twice, so that
reads as news and the run carries on. It hides while a row is mid-edit,
because otherwise it would confirm the old amount over the one being
typed.

**Coming up's day list drops monthly charges.** They stay inside the
summary line, which still opens to every charge, because the v1.15.1
rule holds: the headline has to be checkable against its own rows.
Anything rarer than monthly keeps its date, since those are the charges
worth a heads-up. The empty message now looks at everything rather than
the list, so it can't claim nothing is coming while charges sit in the
line above.

**Money gets three boxes under the total**: Everyday, Commitments and
One-offs. The total keeps its meaning and the boxes add up to it, a test
holds that. The comparison changed underneath them. It used to set a
month's total against the average of earlier totals, and months before
the bills were being confirmed hold almost no commitments, so every
month from here on would have looked like a jump. Everyday now compares
with the Everyday of up to three earlier full months, listed and still
tappable (Claire reached for that before it existed). A part-month at
the start of history doesn't count as one of them.

**The rule under all of it, from Shawn: spending is the share.** "Make
sure that the total amount spent on card is not the reference for
spending. There are dinners that we pay in advance but our actual
spending attributed to us is separate." So every sum reads the entry's
amount, and only cards-math.js reads the card charge, because a bank's
cap counts the whole bill. A group dinner counts at our part, in
Everyday, and is not a one-off just because the card took a big number.
A test holds both sides of that, and another fails if any other pure
module starts reading the charge.

Classification lives in one pure function and its order is the point:
giving, then set aside, then anything linked to a commitment, then
one-offs, then everyday. A confirmed tithe has a recurring link and must
stay giving. It reads a new `categories.kind` and never a category's
name or a note's text, because either of them can rename a category at
any time. Tithes, Tax and Subscriptions became categories, and past
entries were linked to their commitments so they stop counting as
Everyday. The cadences half-yearly and one-time arrived too, in the
database and in `CADENCE_MONTHS`, with a test that reads the migration
and compares them. A cadence with no step would break confirm_recurring,
so a new check also insists a running one-time row ends on its own due
date. Without that it would quietly come back a year later.

Before anything moved: a CSV export and a snapshot of expenses,
categories and recurring in a private schema the API can't reach, the
SPEC's undo rule. Real figures stayed out of this repo at every step,
including the tests, which meant not copying the example from the build
brief because it was a real ledger entry. The preview ran the real code
on an in-memory stand-in for Supabase kept outside the repo, so the
brief's numbers could be checked to the cent, and every flow tapped,
before production changed.

Worth recording: **Claire was using the app during the build.** Between
the snapshot and the data steps she added her own recurring item,
confirmed two months of it, logged the month before by hand, logged a
meal and recategorised an entry. None of it collided, because every step
named its rows by id, but the counts came back different from the brief
and it was worth stopping to find out why rather than assuming. Diffing
live tables against the snapshot by id explained every difference. An
expected-numbers table describes the data on the day it was written, and
this data has two people in it.

Also: production writes in this session were refused by an automated
guard until Shawn gave his own go-ahead in the conversation, even though
the brief already authorised them. A session started from another
session should bring that question to the first preview rather than
discover it halfway.

Not built: a way to set a category's kind in the manager. New categories
default to everyday, and there are four non-everyday ones in the whole
ledger. 88/88 tests. Migration run against production and verified.
Version 1.19.0. Snapshot, sample data:
`docs/snapshots/2026-11-07-v1.19.0-due-now-fold-sample-data.png`.

## 2026-11-07 (v1.20.0) — Overview: the picture, without the report

It began as a one-time spending audit, done outside the app and saved
privately. Shawn then asked for that picture to live inside The Nest,
not in the report's shape. So the goal became three questions the app
can answer from data it already holds: what does a normal month take,
what's inside each part, and when do the big charges land. He reviewed
two rounds of phone mockups before any of it was built.

**Overview replaces the Recurring tab.** There is no sixth tab, because
six is past what a phone carries (v1.15 found that). The list and the add
form are still there, tucked at the bottom, and "Make this recurring"
still lands on the open form.

**A typical month is one figure rounded to the nearest hundred, reading
"About".** Two of its four layers are promises (the registry) and two are
habits (the ledger), so a figure to the cent would claim a precision it
doesn't have. Under it sit one stacked bar and four rows that open:
Bills & insurance down to each item, Everyday by category, and Set aside
and Giving, both labelled "Not spending" because they are the household
choosing to do something with money rather than spending it. The bar's
blue and gold are there because four green-and-pink sets failed a
colour-blind check. They appear on this bar and nowhere else.

**No names, anywhere on the tab.** Shawn: "between claire and myself, we
dont track and scrutinize who spends what. so we can leave out the
separate pills." Opened Giving shows one line per category, never one per
person, and a test fails if this screen starts reading `paid_by`. That
column stays only because Confirm needs it for the ledger. One seam,
left on purpose at his call: two rows are named after people, and the
tucked Running list shows row names.

**Year ahead** is twelve months of what's already promised, with
everyday spending left out, and one sentence naming the heaviest month.
Tapping a month lists what's in it. A monthly item counts in full for
the current month even once it has been charged, and so does a rarer
item confirmed this month, or this month's bar would shrink with every
confirm and stop meaning anything. The bars are set in pixels rather
than the mockup's percentages, because a percent height inside nested
flex boxes is exactly what can differ between a desktop preview and the
phone.

**Big one-offs get a list and a total, never a monthly average.** Shawn:
"there are some one off items. we rarely travel that much, just that in
the past few months we've paid for travel items." Averaging them would
turn a few trips into a standing cost that isn't there. They have their
own query, because the ledger cache holds only the newest 1000 rows and
would stop covering a 12-month look-back within the first year.

A one-time charge (the last payment of a short plan) lands once, on its
date, in Year ahead. It stays out of a typical month for the same
reason.

Left out on purpose: budgets and income, as ever ("visibility, not
budgets"). A hint the mockup carried, that one recurring charge may
change around its renewal, because no data sits behind it and hard-coding
it would print a personal fact in a public repo. Setting a category's kind
in the manager.

Checked the same way as v1.19: the real code run on a mirror of the
ledger kept outside the repo, against the private table of expected
numbers, which reconciled to the cent. 106/106 tests. Version 1.20.0.
Snapshot, sample data:
`docs/snapshots/2026-11-07-v1.20.0-overview-sample-data.png`.

## 2026-11-07 (v1.20.1) — eighteen categories down to ten

Hours after Overview shipped, Shawn looked at the category list and said
it plainly: "There are just too many, and we're going too granular. It
defeats the purpose." A list that long costs a decision on every entry,
and the one question it was meant to answer gets harder to read.

Now ten: Groceries, Eating out, Transport, Home, Health & Wellness,
Shopping, Essentials, Travel, Investments and Gifts/Blessings. Three
small ones with a handful of entries between them went into Shopping.
Insurance, Tax, Subscriptions and Tithes went into Essentials. Gifts and
Blessing became one. Two health entries filed under Insurance moved to
Health & Wellness on the way.

Two of those were real decisions, and both reverse something. **Tithes
now count as spending,** in Essentials. That undoes a choice made earlier
the same day, when Tithes got a category of its own to stay out of the
total. **Gifts/Blessings count too,** which replaces the convention
written down on 2026-08-02 that a present counts and money given doesn't.
A category is either counted or it isn't, so merging them forced one rule
for both. Claude recommended the other way on each and laid out what it
would cost; Shawn weighed it and chose. The taxonomy has always been
retroactive by design, so past months' totals rose and two large gifts
now sit in Big one-offs. The typical month barely moved: the same money
on fewer shelves.

So nothing is left in the Giving layer, and Overview's rows now hide
themselves when empty rather than showing a zero. The first row is now
"Bills, insurance & commitments", because that is what it holds. The two
tithe rows keep their people's names, Shawn's call: "i need to know the
difference. just because entry is by diff people and also to track." That
is a deliberate exception to the no-names rule, and they now show when
Essentials opens. The kind `give` stays in the schema with
nothing using it, which costs nothing.

A near miss worth recording. The fresh CSV backup silently failed, because
Chrome blocks a second automatic download from the same page, and the
merge had already been sent before the file was checked. The only reason
it didn't run ahead of its backup was the SQL editor's own warning on
destructive queries, which paused it. It was cancelled, the CSV was taken
through the app's Export button and verified, and the merge ran after
that. The rule to keep: confirm the backup exists before sending the step
that needs it, never alongside.

Run through the SQL editor with a fresh CSV and snapshot first, and
verified against numbers predicted beforehand. A planned tidy-up came
free with it: the second household tax item sits in Essentials now, and
its past entry is linked. 106/106 tests. Version 1.20.1.

Same evening, with both phones confirmed on v1.20.1, the last three
registry rows moved to the new cadences: one half-yearly charge replaced
two yearly rows, and the final payment of a short plan became a one-time
item, so Year ahead now names the right heaviest month. The Overview
build is complete: every figure in the private table of expected numbers
reconciles, with the only differences traced to the household's own later
changes (Claire's new item, a refund, the category decisions above).

## 2026-11-07 (v1.20.2) — insurance sits with investments

Shawn, looking at the shorter list: "Should insurance combine with
investments? in a way its investment." Claude's advice was to move only
the policies that pay something back, because Investments isn't counted
as spending and pure cover is a cost. Shawn heard that and chose otherwise:
every premium goes in one category, renamed Investment & Insurance. The
cost is stated here so it isn't lost: premiums no longer reach the Money total or a typical
month's spending. They still count in Year ahead, and they still show
under Money as "not counted", so nothing disappears from view.

Essentials became Bills & Commitments, which says what it now holds. That
left Overview's first row promising insurance it no longer contained, and
reading almost the same as the category inside it, so the row became
Regular commitments. The layer that was Set aside became Investment &
insurance, "not counted as spending". Its old hint said "Still yours",
which was true of an investment and isn't of a motor premium, so the
words changed with the data.

He also asked for the home loan to sit under Home and the car loan under
Transport. Both already did, so nothing moved.

The CSV was confirmed on disk before the snapshot and the move were sent,
the rule the v1.20.1 near miss left behind. Numbers predicted and matched.
No migration. 106/106 tests. Version 1.20.2.

Later the same evening, with no app release: both loans moved from Home
and Transport into Bills & Commitments, Shawn's call ("cleaner that way").
No past entries were linked to them, so only the two registry rows changed.

## 2026-11-07 (v1.20.3) — what we spent, and what went out

Once insurance joined investments outside the Money total, Shawn asked the
question that had been sitting under it: "I still want to track what my
outflow is regardless." Overview and Year ahead already counted everything.
Only Money's headline didn't. Offered the choice of counting everything or
showing two numbers, he chose two: the headline stays spending, and a line
under it gives total outflow and how much of that isn't counted. The line
hides when the two agree, because the same number twice says nothing. It
reads each entry's amount like every other sum here, so a group bill still
counts at our share. 108/108 tests. No migration. Version 1.20.3.

## 2026-11-07 (v1.21.0) — the registry gets an editor

Shawn, reading Overview: could tapping an item take him to the recurring
entry, "so I can edit as necessary: the amount, how it is being categorized,
the naming convention, or the date." Until now the registry had no editor
at all. An amount could change only at Confirm, and everything else only
through the SQL editor.

Tapping an item under Regular commitments or Investment & insurance opens
its name, amount, category and next due date, and the Running list gets an
Edit button that also reaches one-time items. Everyday's categories aren't
tappable because they are averages, and Big one-offs are ledger entries that
already edit from the Ledger.

The founding rule holds: the registry predicts and the ledger records, so
an edit changes what comes next and never rewrites a logged entry. Only
changed fields go back. Resending an untouched due date could undo a
confirm made on the other phone while the editor was open, and would pin a
31st item to a short month's 28th, so a test holds both. A one-time item's
end date follows its due date, because the database requires it. 112/112
tests. No migration. Version 1.21.0.


## 2026-11-08 (v1.22.0) — a review, and the repairs it asked for

With Overview live, Shawn asked for a pass over everything: "Check what you
need to, and review in case any area needs to rework." The review changed
nothing. Live data was sound, and row security kept outsiders out, but the
code since v1.18 had ten problems, none of which had touched data. The
worst: when Recurring failed to load, Overview built its figures from an
empty list and showed them with no warning, "Nothing big lands" included.
He chose to fix all ten, and to take back four table rights the app never
uses.

What shipped. Overview shows no figures until Recurring and the ledger have
both loaded, and says what failed. Confirm all hands its button back and
keeps where it got to when the refresh after it fails. A category rename or
delete reaches Overview at once. Due now keeps a typed amount through a
re-render, a declined duplicate or a failed confirm. Every message checks
for "no connection" through one helper, which knows the iPhone's wording.
The Giving layer went, since nothing had used it since v1.20.1, and the
set-aside row now takes its category's name.

Migration `2026-11-08-category-delete-v1_22.sql`: deleting a category moves
its Recurring items too. Until now that failed on any category holding one,
which after the merge is four of the ten. It also revokes TRUNCATE, TRIGGER,
REFERENCES and MAINTAIN from logged-out and signed-in users, now and for
future tables. Row security never covered TRUNCATE.

Before releasing, Shawn asked for a final check: "Do a final check and
scrutinize. If anything you spot that needs changes, highlight to me and
share what you plan to do before executing." It found six more, and all six
went in. The revoke had missed MAINTAIN, a right new in Postgres 17. The
card fix below would have failed outright if iCloud were confirmed first,
because the database refuses to delete a card still in use. Five messages
had never had the no-connection check at all. A failed single confirm lost
both its reason and the typed amount. Coming up had Overview's fault,
showing no charges when Recurring hadn't loaded. And two wordings were
wrong.

Same release, no app change: Shawn said the placeholder Apple card is
actually DBS WWMC. Its four Recurring items moved to DBS WWMC and the
placeholder was deleted. No entries were on it, so no CSV was needed; an
in-Supabase snapshot holds the card and the links.

**Lessons.** "No connection now reads the same everywhere" was said before
it was checked. The first pass fixed the checks that existed and missed the
five paths that had none, so a test now fails if a raw error message skips
the check. And fixing Overview's empty-list fault left the same fault on
Coming up: a fix for a kind of bug needs a search for that kind. 118/118
tests. Version 1.22.0.

## 2026-11-08 (v1.23.0) — confirm some, not all

Two items were due and Shawn wanted to confirm one. The only way was Edit,
then Confirm, because the button took everything. Each item now gets a tick
box when two or more are due, all ticked when Due now opens so confirming
everything stays one tap; the button confirms only the ticked ones and says
how many and how much. He also found the Running list cluttered: stacked
pill buttons left white space under each item and crowded the right side.
Each item is now three lines, with Edit · Stop as links. Approved from a
mockup, then from a preview. No migration. 118/118 tests. Version 1.23.0.

He also raised inflow (income, dividends). SPEC rules out income tracking,
so it waits for its own decision rather than riding on this release.

## 2026-11-08 (v1.24.0) — money in

Shawn knew what went out but only roughly that income was higher, so the
app couldn't say what the household keeps each month. With that number he
can project, and rein spending in when needed. "It doesn't have to be a
full-blown feature." Locked from a mockup the same day.

What shipped: "+ Money in" on Money logs each inflow as it lands (amount,
date, whose, Salary or Other, optional note). Under the outflow line,
three boxes for the viewed month: In · Out · Savings, where Out is total
outflow, counted or not. Tap In for the month's list with Salary and Other
subtotals; tap a row you logged to edit or delete it. Names show only as
tags in that list, never as per-person totals, and a test holds that line.
A month with nothing logged as coming in shows Savings as "—" rather than
minus the outflow, which would read as a real answer.

Two changes from the mockup, both Shawn's at the preview: "Left over"
became **Savings** ("it doesn't seem right"), and Investment & Insurance
stays plain Out. The mockup's hint called it "saving too"; he disagreed:
it isn't realised savings until it matures, and then the payout is logged
as money in. Tagging those rows for reconciliation is parked on the board.

SPEC amended: income tracking is in scope; still no budgets. New table
`inflows` with RLS like expenses (household reads, each person adds, edits
and deletes their own), run in production after his go and checked by
SELECT: RLS on, four policies, signed-in users hold exactly select, insert,
update and delete, logged-out users nothing. The preview ran the real code
against an in-memory stand-in for Supabase with sample figures, kept
outside the repo. 127/127 tests. Version 1.24.0. Snapshot, sample data:
`docs/snapshots/2026-11-08-v1.24.0-money-in-sample-data.png`.

## 2026-11-08 (v1.25.0) — the $ shortcut

Raised right after v1.24 went live: seeing and logging money in took a
couple of scrolls down Money. Shawn's ask was to swap the 💡 header icon
for a dollar sign "where I can input the money". Locked from a mockup the
same day ("Lock it in and build").

What shipped: the 💡 header button is now a filled green $, so it stands
out from the pale 🗃️ and the pills. It opens one sheet for the month shown
on Money: "Money · <Month>" with ‹ › to step months, In · Out · Savings,
the Salary and Other subtotals, the month's inflows (your own rows tap to
edit or delete), "+ Money in" and Close. It is the v1.24 In list with the
three boxes added; tapping In on Money still opens it.

Decided in the build: stepping months in the sheet moves Money's month too
rather than keeping its own, so closing the sheet lands on the same month,
and it follows how a save for another month already moved Money. The
sheet's ‹ › take the same bounds as Money's. Both sets of boxes are painted
from one reading, with the Savings rule (wait for the first inflow, red
with a minus when short) moved into `savingsCents` in `inflow-math.js` and
tested. The idea box stays at the bottom of Money with no header jump; it
has had no use as a channel since September.

Nothing else moved: the boxes stay on Money, no new tab, no data or
schema change. Previewed at phone width against the in-memory Supabase
stand-in with sample figures: the header, the sheet, month stepping both
ways, add, edit and delete from the sheet, a month with no inflows, and
Money underneath. 128/128 tests. Version 1.25.0. Snapshot, sample data:
`docs/snapshots/2026-11-08-v1.25.0-dollar-sheet-sample-data.png`.

## 2026-11-10 — security review: sound, one database tidy-up

Shawn asked whether the app, Supabase and everything outward-facing was
well covered. Everything was checked read-only, from outside as a
stranger holding the publishable key and from inside through the
dashboard.

What held: all eight tables, both write functions and storage refused a
logged-out caller. Signups are closed and there are two accounts. Every
table has row security on, including the backup tables in `snapshots`,
which no app role can reach. All policies apply to signed-in users only.
No secret is in the repo or its history. The Security Advisor showed no
errors; most of its warnings are the shared-list policies, which are
deliberate.

What changed: `confirm_recurring`, `skip_recurring` and
`recurring_next_due` were still open to PUBLIC, the Postgres default the
v1.14 migration never took back. The two that write were already stopped
at the table grants and the third only does date arithmetic, so nothing
was exposed. They are now closed to logged-out callers and have a fixed
`search_path` (`db/migrations/2026-11-10-function-lockdown.sql`, with its
undo). Run and verified against production: a logged-out call is refused
on all three, and signed-in users keep the right. Still to see in real
use: one Confirm or Skip tap on a Due now item.

Decided: Shawn asked for a recommendation in plain words before
approving, with the condition that nothing is deleted and the app runs
as before. CLAUDE.md now says every new function revokes execute from
`public, anon`. He turned on two-factor for the code host and MFA for
the database account the same evening.

Caught on the way: the cadence test picked "the newest migration that
mentions `recurring_next_due`" and so read the new file, which only sets
rights on it. It now picks the newest file that defines the function.
128/128 tests. No app files changed, so the version stays 1.25.0.

Telegram reminders (v1.12) were never switched on: no function is
deployed and no cron job exists.

## 2026-11-13 (v1.26.0) — whole ledger, idea box retired, bills-only cards, a standing backup

Shawn reviewed the app and how it is used, saw a plan and mockups, and
locked four items with "ok build based on the plan in a new session". No
new screen.

What shipped:

- **The ledger loads every entry.** The API returns at most 1000 rows a
  request and the app asked once. The ledger was about ten weeks from
  that line; past it the oldest month on Money would have shown a
  part-total, and a wrong In · Out · Savings, with no warning. The load
  now asks in pages until a short one comes back (`js/paging.js`). If a
  page fails the whole load fails with the usual message, and a row
  repeated across two pages is counted once. CSV export uses the same
  loop.
- **The idea box is gone from Money.** Unused as a channel since
  September. The `ideas` table, its rows and its policies are untouched.
- **Bills only, a tick on a card,** above Retired in the card editor. A
  ticked card leaves the logging picker and the "which card" advice,
  stays in the Cards area undimmed with a line saying why it has no
  tile, is still offered for Recurring items and confirmed from Due now,
  and keeps its old entries. No card is ticked by the ship: that is the
  household's own tap.
- **A monthly backup inside Supabase.** A scheduled job copies every
  table in `public` into dated tables in `snapshots` at 00:10 UTC on the
  1st (08:10 in Singapore). It never prunes or replaces. No key is
  stored anywhere and the app is not involved.

Decided: no projection or month-end estimate ("i want an accurate
depiction of actual"), no quick-repeat row on the form, and a schedule
rather than a backup button. Whether a copy should also land outside
Supabase is undecided and nothing was built for it. Three things were
added beyond the brief and shown to him at the preview: the "bills only
— not in the logging picker" line in the Cards area, a bills-only card
getting no vote in which card the form opens on, and the backup copying
whatever tables exist on the day rather than a fixed list.

Caught on the way:

- The code review found that saving any card while an old entry on a
  hidden card was open for editing dropped that entry's card, so Update
  would have moved it to the first card in the picker. True for retired
  cards since v1.18; fixed for both.
- `pg_cron` turned out never to have been enabled. The v1.12 Telegram
  migration planned a job, but it was never run. This ship enables it.
- The repo rule grants a new function to `authenticated`. The snapshot
  function is closed to `authenticated` as well, since only the job
  calls it; the migration says so.
- Left as is: a delete on the other phone in the instant between two
  page requests can leave one row out until the next refresh, and past
  1,000 entries each save reloads the ledger in two requests.

Database, run in production after his "Yes, ship it" and checked by
SELECT: `cards.bills_only` exists, false on every card, and no card's
review date was touched
(`db/migrations/2026-11-13-bills-only-cards-v1_26.sql`). The job
`nest-monthly-snapshot` is active; the function has an empty
`search_path` and refuses logged-out and signed-in app callers; a first
copy taken by hand made eight tables dated 2026-11-13 whose row counts
match their sources, each with row security on and no rights for app
roles (`db/migrations/2026-11-13-monthly-snapshot-v1_26.sql`). The
column went in before the push, because the new app asks for it on every
load.

The SQL could not be tried anywhere first: there is no Postgres on the
Mac. Each migration is one transaction, so a failure would have changed
nothing. The preview ran the real code against an in-memory stand-in for
Supabase that honours the page cap, on 1,389 sample entries: the oldest
month and the month that straddles entry 1,000 both matched totals
worked out straight from the rows, and a forced failure on the second
page showed the load error with no ledger. 145/145 tests, 17 of them
new. Version 1.26.0. Snapshot, sample data:
`docs/snapshots/2026-11-13-v1.26.0-bills-only-sample-data.png`.

Still to see in real use: the first scheduled copy on 1 December 2026,
and the ledger passing 1,000 entries, expected in late January 2027.

## 2026-11-14 (v1.27.0) — Month by month replaces Year ahead

Shawn saw "Jul 2027" on Year ahead on 2026-11-13 and read it as a wrong
year. The figures were right: the panel under the bars opened on the
heaviest month, eight months out. He chose "This month", and v1.26.1 was
locked: open on this month, name the heaviest month's year, and count an
overdue rarer charge in this month (found while looking: Year ahead's
walk from `next_due` dropped a yearly, half-yearly, quarterly or
one-time charge left unconfirmed past its month). It was built, tested,
reviewed and previewed, then held before the push when he asked why
twelve months ahead were needed at all: "I feel that's overkill." A list
of the year's bigger charges was mocked up instead. On seeing it he said
what he uses the bars for: "I like the bar so that it allows me to look
at the past in comparison, maybe six months more. I don't really need to
see the forecast, because it's just going to come, and these are
recurring bills that I already take into consideration." Four questions,
a second mockup, "Yes, lock it", a final check he asked for, then "Yes,
ship it".

What shipped:

- **Month by month, in Year ahead's place on Overview.** Seven bars: the
  last six full months and this one. Each bar is that month's spending,
  the same figure as Money's total, stacked from the bottom as
  Commitments, Everyday and One-offs, from Money's three boxes
  (`monthByMonth` in `js/overview-math.js`). Each bar carries its figure.
- **This month is actual so far,** lighter and labelled "so far". No
  estimate of where it ends.
- **A month before the ledger's first full month stays blank** and can't
  be tapped, because a part-month would read as a light month. A full
  month with nothing logged is a real zero.
- **The panel under the bars opens on this month;** tapping a bar shows
  that month's three parts. The pick is not kept across launches.
- **Year ahead and its maths are gone,** with their nine tests. The note
  under Investment & Insurance about a one-time charge no longer points
  at it.
- **One-offs are amber.** In simulated colour-blind views it sits further
  from both the green and the pink than they sit from each other.

Decided: no forward view of charges at all, in line with no projection.
The overdue-charge fix went with Year ahead; owed bills are seen in Due
now. The held v1.26.1 build was never pushed, so 1.26.1 never existed on
the phones; its diff was kept outside the repo.

Caught on the way:

- The final check, which Shawn asked for: Money shows its total and,
  under it, Out, which also counts Investment & Insurance. The first
  wording, "the same figures as Money", could have read as wrong next to
  Out in a month with a premium. It now says "matching Money's total.
  Investment & Insurance isn't counted."
- The code review at medium raised two minor points, left as they are:
  the bars read the whole ledger seven times a render (quick at this
  size), and a month just under a thousand dollars would show in full
  beside the next one's short "k" figure.
- At 320px wide, the first iPhone SE, a figure of ten thousand or more
  would touch its neighbour. At 375px and wider it fits.

Checked in the preview, on sample data with a ledger starting mid-July:
a bar matched Money's total for its month to the dollar; logging an
entry moved Money's total and this month's bar together; a failed
ledger load showed "Needs the ledger to load." under the no-connection
line, with no bars. The preview pane refuses service workers, so its
one console error is not the app's. 142/142 tests, 6 of them new and 9
retired with Year ahead. No schema or live-data change. Version 1.27.0.
Snapshot, sample data:
`docs/snapshots/2026-11-14-v1.27.0-month-by-month-sample-data.png`.

Still to see in real use: whether these bars are what he compares
against, and the blank months filling in one by one.

## 2026-11-30 (v1.28.0) — 📋 to the Ledger, shorter card rows

Two asks from phone screenshots. Shawn: "When we want to look at
entries, we still have to scroll multiple times to the ledger", and the
🗃️ next to the $ led to Categories, which he no longer needs. On Cards,
some earn notes ran many lines longer than others, so the cap figures
were hard to scan: "summarize for best use and then if needed we can
click in to see more".

Shipped:

- **The header 🗃️ is now 📋 and jumps to the Ledger**, from any tab. The
  Ledger's filters are left as they are. Categories keeps its place at
  the foot of Money, with no shortcut.
- **Card rows: name and amount share the top line**, so the amounts line
  up down the right edge. The note and any flag (bills only, retired,
  rules need a check) sit under them at full width. The note is cut to
  two lines with "…".
- **A tap still opens the card editor**, which has the full note.

Decided on the way: Shawn picked 📋 over 📒 and 🧾, a cut of the existing
note (A) over a new written "Best for" field (B, which needed a schema
change and a live load), and the editor as the "see more" (1A) over a
row that opens in place. He shipped it from a phone-width preview on
sample data with "Ship it".

The code review at medium found double spacing above the flags, long
names that could run into the amount on a narrow phone, a row style that
only won on file order, stale comments about 🗃️, a leftover class name
from the idea box, and no SPEC entry. All fixed. Left as they are: the
repeated Ledger lookup, and a screen reader now hearing the amount before
the note.

Two things he was told before ship: with the Ledger expanded, reaching
Categories means scrolling past every entry; and anything past line two
of a note is now only in the editor, so a deciding caveat belongs at the
front of the note.

Checked in the preview, on sample data: 📋 lands on the Ledger from the
top of Money and from To-dos; no name overlaps its amount; notes of one
line stay one line; the editor shows the full note. 142/142 tests. No
schema or live-data change. Version 1.28.0. Snapshot, sample data:
`docs/snapshots/2026-11-30-v1.28.0-card-rows-sample-data.png`.

Still to see in real use: whether two lines are enough to pick a card
by, or whether the "Best for" line (B) earns its place.

## 2026-12-03 (v1.29.0) — a category's entries, and 🧮 to the month

Shawn's ask (2026-11-30): "once I click into the categories here, it
shows me the ledger with all these categories preset", so a category's
spend can be checked entry by entry. Locked 2026-12-02 as option B
("Keen with B"), built in a fresh session on Opus.

Shipped:

- **A tap on a Money category row opens the Ledger on that category and
  month.** Every entry, no 25-entry cap. A line at the top reads
  category · month · total · count, with ✕ Show all and ↑ Back. The total
  sums the listed entries in cents, so it matches the row tapped.
- **Who goes back to All on the tap**, since Money's figures are the
  household's. The not-counted Investment & Insurance row is tappable
  too, and its line says "not counted".
- **Picking a category by hand clears the month**, back to a plain
  filter across every month.
- **🧮 in the header jumps to the top of Money's month card**, on
  whichever month Money is showing, as $ does.

Found in the preview: Sign out already broke onto two lines at 375px and
393px in v1.28, and 🧮 made it break at 430px too. The three header
icons are now 38px wide (from 44px, height unchanged), and Sign out
stays on one line at 375px with either name. Shawn was told before ship.

Decided without him, told before ship: changing Who while a category is
open keeps the scope, and the total follows that person's entries.

The code review at medium found two unlikely edges, left as they are:
two categories sharing a name and icon would merge on Money but scope to
one; and if categories fail to load, the dropdown shows blank while the
list and total stay right.

Checked in the preview, on sample data: on a past month the row and the
line agree to the cent, every listed entry is that month's category, and
Who resets; a 45-entry month lists all 45 with no "Show all" button;
✕ Show all brings back the 25-entry cap; ↑ Back lands on the month card;
the not-counted row and a one-entry row read right. 145/145 tests (three
new). No schema or live-data change. Version 1.29.0. Shipped with "Ship
it". Snapshot, sample data:
`docs/snapshots/2026-12-03-v1.29.0-scoped-ledger-sample-data.png`.

Still to see in real use: whether the line answers "how much went on
this" without scrolling, and whether the 38px header icons are easy
enough to hit.

## 2026-12-04 — Bank-alert pile, release 1: the UOB reader (no app change)

First of the four releases Shawn locked on 2026-12-04 ("Okay, let's lock
it in"). Nothing on the phones changed, so js/version.js stays 1.29.0;
the pre-push check exempts `db/`, `supabase/` and `docs/`.

What shipped, all of it live the same day:

- **`pending_charges` table** (`db/migrations/2026-12-04-pending-charges-r1.sql`).
  Household read-only; the function may add and read rows, never change
  or delete them; logged-out callers get nothing. So a bug or a leaked
  secret can only add rows to a pile that nothing reaches the ledger from
  without a tick.
- **`bank-alerts` Edge Function**, Verify JWT off, gated by a shared
  secret that Shawn pasted himself into Supabase and Apps Script.
  It reads each alert with `parse.js` (Node-tested) and inserts only
  emails not already in the table.
- **Gmail reader**, a Google Apps Script in Shawn's account with
  read-only Gmail access, every 5 minutes. The first run reaches back
  30 days.

What the parser reads, from UOB's own wording (May–Dec alerts): card
charges, the first charge on a new card, the monthly transit bill and
per-ride BUS/MRT charges, reversals and refunds. GIRO and other
bank-account debits are skipped: the GIRO that pays the card bill would
double-count every charge. Wording it doesn't know is kept as `unread`
with the bank's sentence, so a change in format shows up instead of
charges going missing. A dry run on real alerts, kept out of the repo,
read every one right.

Found on the way:

- The project's functions get Supabase's newer secret keys; the legacy
  service-role key is marked deprecated. The function prefers the new
  key.
- Apps Script's Gmail service hands back email bodies already decoded,
  not as base64 text. The first live run failed on that.
- Reading the 30-day catch-up in one go hit Gmail's per-minute limit.
  The reader now takes at most 30 emails a run, oldest first.
- The code review at medium found one real risk, fixed before deploy:
  an upsert might need an update right the function doesn't have, so
  it now inserts only new rows. A minor one stays: bodies are always
  decoded as UTF-8, which matters only for other banks in release 4.

Second live run: 30 alerts read, all but one added, one GIRO skipped,
none unread or rejected. 156/156 tests (11 new).

Next: hand-logging carries on for about five days while the reader is
checked against Gmail, then release 2 puts the pile in the app. The
rows from this check period are charges already logged by hand;
release 2 must not show them as new.

## 2026-12-05 — Release 1 check, and a fix for amounts under a dollar (`c54a48c`)

Shawn asked for a full check of release 1: can he be hacked, can
anything leak, what will break. Tested against the live system:

- From outside, with only the public key: sign-ups are off, the new
  table and the ledger refuse reads, and the snapshots schema isn't
  exposed. The function refuses a visit, no secret, a wrong secret and
  the public key. Table rights: strangers nothing, the household reads
  only, the function adds and reads only. Row security is on.
- The reader script is shared with no one. The public repo has no
  card numbers, keys, emails or spending; the planning notes do name
  the banks and cards used.
- The catch-up finished: 159 rows, 4 Nov to 4 Dec, no duplicates.

One bug: UOB writes an amount under a dollar with no leading 0
("SGD .80"), and the reader expected a digit before the point, so
that charge landed as `unread`. It was kept, not lost. The four
amount patterns now allow it; the function was redeployed and still
refuses strangers. The one affected row stays `unread` in the pile
(the function never changes rows); release 2 deals with it. 157/157
tests (1 new).

## 2026-12-10 — Five-day check passed; the security review's three fixes (`4eb61f8`)

**The five-day check (9 Dec), read-only.** Every UOB alert email in
Gmail from 4 Nov to 9 Dec (183) was matched against `pending_charges`
(176 rows) by Gmail id:

- Since go-live, 4–9 Dec: 22 alert emails, 20 rows, and the counts
  agree day by day. The two left out are GIRO debits from a bank
  account, left out on purpose.
- Over the whole catch-up, the 7 without a row are 5 GIRO debits and 2
  card charges from the afternoon of 4 Nov, just before the reader's
  30-day look-back began. Every row traces to a real alert; none is
  doubled. The only `unread` row is still the known 28 Nov one; nothing
  since the 5 Dec fix came in unread.

**The fixes, decided 2026-12-05, shipped on Shawn's "Ok to go live".**
No app files changed, so the version stays 1.29.0.

1. `@supabase/supabase-js` is pinned to 2.120.0 in `bank-alerts` and
   `send-reminders`. That is the version a bare `@2` already resolved
   to at the 5 Dec deploy (published 30 Nov), so the pin changes
   nothing that runs. `send-reminders` was never deployed; only its
   file changed.
2. One refused row no longer jams the reader. A refused batch is retried
   row by row (`add.js`, new and tested), and stored text is cut by
   whole characters, so an emoji can't be split.
3. Problems are loud. A rejected alert fails the reader's run after it
   saves its place, so Google emails Shawn. The trigger's failure
   emails were set from daily to immediately.

The code review found that the first version let the reader move past
a refused alert for good: a fault in the table itself would have lost
every alert, where the old all-or-nothing insert retried. Now refused
alerts come back separately and the reader sends them again every run
(`RETRY`) until they go in. More than 20 refused means a fault in the
table, and the reader holds its place. It also caught a half-character
an HTML entity could decode to. A throwaway simulation outside the
repo ran the real reader script against the real function, with a fake
Gmail and a fake table: 15 of 15 cases passed, both switch-over
directions included. 162/162 tests.

Going live: the deployed `index.ts` and `parse.js` were confirmed equal
to `23f6c69` first, so that commit is the rollback. The three new files
were loaded from the pushed commit and fingerprinted before and after
deploy. The function answers a visit with "POST only" and a wrong
secret with "forbidden". The reader saved and ran once by hand in
Google's runtime without error; its manifest is unchanged. Supabase has
maintenance on 15 Dec, 22:15–23:15: the reader will retry through it.

## 2026-12-10 (v1.30.0) — Bank-alert pile, release 2: To review on Money (`e183436`, `78e5409`)

Locked with "Ok let's go"; live data and push on Shawn's "Go". UOB
hand-logging stops from here.

What shipped:

- **To review**, above Due now on Money, folded to one line. Each UOB
  alert shows shop, date, card and a guessed category. Rows start
  unticked; a tick approves a row as it stands, and only a row with an
  amount, category and card can be ticked. Paid by is whoever approves.
- **Edit** opens the log form as "Review a charge", with the bank's line
  on top and a Claimed back link (one cent, the full charge kept on the
  card). For an SGD alert the alert is the card charge, so typing a share
  records a group bill with no tick needed. A foreign charge starts with
  no S$ amount and the foreign figure in the note. A new shop has no
  category until one is picked. Approve glides back to the list.
- **"Drop it for me":** a cancellation that matches a charge exactly
  (card, currency, amount, shop) clears both quietly, and takes out the
  entry if it was already approved (Shawn's 1A). Anything else shows to
  dismiss. Hold-prone shops (EV charging, hotels, petrol) wait a day.
- **Refunds** come off their entry; on a group bill the share shrinks in
  proportion. With no entry, a refund goes in as money in.
- **A warning** shows if no UOB alert has come for two days.
- Shop names and the bank's line are drawn as plain text, never HTML.

Database (`db/migrations/2026-12-10-pile-r2.sql`, run before the push):
`pending_reviews`, `alert_cards` and four functions. The alerts function
gets nothing new and still only adds rows. Two functions run with the
owner's rights, because the ledger lets each person change only their
own entries and a cancellation can land on the other person's; each
checks the alert pair before touching the one entry linked to it. All
185 alerts already in the table were marked logged before, except one
transit charge from that morning that had no entry, left to show in the
pile. The card map rows and the exact SQL are in a vault note, not here.
Checked afterwards: logged-out callers reach none of it, row security is
on, and service_role has no update or delete on the alerts.

Found on the way: UOB writes every Grab charge as "Grab*" plus a booking
code, so food and rides look the same; the category guess keys on the
shop with codes stripped and follows the last approval. The dashboard's
results grid draws only the rows on screen; a card list read from it
looked short, and a count corrected it. PPV's two S$600 tracks (mobile
contactless, selected online) were checked against UOB's terms; PPV
alerts start on Mobile tap.

The code review at medium found ten things, all fixed before the push:
a pair the database refuses now shows instead of vanishing; shop names
trim the way Postgres does; a review closes and clears when its charge
is dealt with elsewhere, so it can't be logged twice; a new shop's
category must be picked; ticking needs a card; group-bill refunds are
proportional; a refund waiting on a held charge says so; bulk approve
doesn't flag its own entries as duplicates; guesses are built once a
render; the amount shows two decimals.

Checked in a phone-width preview on sample data with a fake backend:
tick and approve, a group bill at half, Claimed back, a foreign charge,
delete and dismiss, a matched cancellation clearing, a hold waiting, and
a review closing when its charge goes. 198/198 tests (36 new). Version
1.30.0. Snapshot, sample data:
`docs/snapshots/2026-12-10-v1.30.0-review-pile-sample-data.png`.

Watch, costing nothing: whether the guesses hold up (Grab especially);
the first real cancellation and refund; and whether both of them clear
the pile daily.

## 2026-12-11 — The reader waits out Google's passing faults (`c8c8602`, `231d979`)

**Why.** On the night of 10 Dec the Gmail reader failed five times
between 3 and 6:30 AM, each time with Google's own "We're sorry, a
server error occurred", and each failure emailed Shawn. Nothing was
lost: a failed run saves nothing and the next one catches up. A
read-only check matched all 13 UOB alerts since 9 Dec to a row,
including one that came in mid-window, and shop names with an
apostrophe or ampersand were stored clean.

**What changed, on Shawn's "Ok".** That one error now ends the run
quietly, and the run only fails (so Google emails Shawn) once it has
lasted 30 minutes. Every other error fails at once, as before:
refused or rejected alerts, a missing secret, the Nest not answering,
and Google's other errors. No app files changed, so the version stays
1.30.0.

The code review at medium found ten things. Three were fixed: a
Google fault while re-reading a refused alert no longer reports a false
database refusal; `stop()` clears an old fault so a restart gets the
full window; the marker is only cleared when set. The doc now names the
one error that passes quietly. Left as is, and told to Shawn: a fault
that comes and goes never adds up to 30 minutes (alerts still arrive on
the runs that work, and the app warns after two days without one), and
the reader has no repo test, as before.

A throwaway simulation outside the repo ran the real reader script with
a fake Gmail, a fake Nest and a moving clock: 11 of 11 cases passed;
the old script failed the six about Google's fault. 198/198 tests.

Going live: the script in Google was confirmed equal to `dea0e5b`'s
first, so that is the rollback. The new one was loaded from the pushed
commit, fingerprinted before and after saving, and run once by hand
without error. Its manifest and Gmail access are unchanged.

## 2026-12-12 — v1.31.0: where each Due now item is paid from (`ae93277`)

**Why.** Shawn, on approving recurring items: "I can identify it and I
know which bank account to look into to see whether it has been
deducted." Locked that morning as a second grey line: the card's name,
then the late badge.

**Built twice, same session.** The first build worked but wrapped badly
with real-length names: about 30 characters fit beside the amount, a
GIRO account's name runs past that, and the badge broke off onto its own
line. Three layouts were mocked up at phone width; Shawn proposed a
better one: "make the main item or name very clear, but then in terms of
which account is being used, just put it in small brackets", and policy
endings "right next to the key item" without "…". Labels are short
nicknames, not account numbers ("we won't remember the exact number"),
with bank accounts reading "(… GIRO)". He approved the label list, chose
1A 2A 3A 4A on the last four questions, and locked it with "Ok".

**What shipped.** Bold name, small bracketed label, badge alone below. A
new `cards.short_label` column, filled by SQL; no label falls back to
the full card name, and a card that didn't load says so. Nine recurring
names lost their "…". The migration and the label fill ran before the
push, on Shawn's "Ok", and a SELECT confirmed both; the label list, the
renames and their undo are in the vault, not here.

**Two code reviews at medium.** The first: a card list that failed to
load would have looked like "no card" (fixed), and a redraw on card save
could close an open amount box (dropped). The second: reading the label
from the ledger's card list meant a missing column could take down the
first screen, so the label now rides the Recurring items' join; the undo
now waits until both phones show v1.30.0, because the service worker
serves cached files first; and the label list moved off the public
board. Left: a card renamed in the app updates its Due now label on the
next refresh, not at once.

Checked in a phone-width preview on sample data with a fake backend: a
labelled card, a bank account, a card without a label (full name,
wrapping) and no card; ticks on and off, Edit and Skip open; Overview
next door. 203/203 tests (5 new). Version 1.31.0. Snapshot, sample data:
`docs/snapshots/2026-12-12-v1.31.0-due-tags-sample-data.png`.
