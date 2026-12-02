# IDEAS.md — candidates for after v1.0

Not commitments. Two weeks of real use decides what earns a place
(SPEC.md rule). This file is the curated backlog. The raw inbox used to
be the in-app idea box; it was retired in v1.26 (2026-11-13), and things
are now raised in session and written straight to the board below. The
`ideas` table and its rows are kept in Supabase. Harvested 2026-07-26: 11 captures,
2026-07-17 → 07-26, both authors — Claude now drives the SQL editor
through Chrome directly (Claude in Chrome extension), so future
harvests need no copy-paste. Second harvest 2026-08-01: 3 new
captures, all Claire — she is now the module's most demanding user;
Shawn has logged nothing in-app since 07-26 (he raises things in
session instead).

## Open decisions — board as of 2026-12-03 (resume here)

Live app is **v1.29.0**: the daily screens protected (v1.19), Overview in
place of the Recurring tab (v1.20), ten categories instead of eighteen,
Recurring items editable from Overview (v1.21), the repairs from a full
review (v1.22), tick boxes in Due now with tighter Running rows (v1.23),
money in (v1.24), a $ shortcut to it in the header (v1.25), the whole
ledger loaded, the idea box retired, a bills-only tick on cards and a
monthly backup inside Supabase (v1.26), Month by month in place of
Year ahead (v1.27), 📋 to the Ledger with shorter card rows (v1.28), and
a category's entries from Money with 🧮 to the month (v1.29).
Scope and rules are in SPEC.md. No next ship is locked.

**Shipped 2026-12-03, v1.29: tap a category, see its entries; 🧮 to the
month.** Shawn's ask (2026-11-30): "once I click into the categories
here, it shows me the ledger with all these categories preset". A tap on
a Money category row (the not-counted one too) opens the Ledger on that
category and the month on screen: every entry, no cap, Who back to All,
and a line reading category · month · total · count with ✕ Show all and
↑ Back. Picking a category by hand clears the month. 🧮 in the header
jumps to the top of Money's month card; his pick over 🧾 and 🏷️. Locked
2026-12-02 ("Keen with B", then "Ok"/"ok" on each point); shipped with
"Ship it". Detail in JOURNEY.md. Also in the ship, found in the preview:
the header icons are 38px wide (from 44px) so Sign out stays on one line;
it already broke at 375px in v1.28. Watch, costing nothing:

- **Does the line answer "how much went on this"** without scrolling?
- **Are 38px icons easy enough to hit** on the phone? If not, say so;
  the name pill can give up room instead.
- **Changing Who while a category is open** keeps the scope (my call,
  told before ship). Say if it should drop the scope instead.

Declined 2026-12-02: a one-line hint under Savings ("not your bank
balance"). Shawn: "dont need the hint under savings".

Decided 2026-12-01 on the way, no logic change: Shawn: "As long as it's
money out, it wouldn't reflect as savings. Savings is a definite delta
between money in - money out." Savings is a monthly flow, not cash on
hand (no bank balance; card bills are paid a month later). "Do I have
the cash" is the bank app's job and is not rebuilt here. Investment &
Insurance stays in Out. Not all of it comes back (protection premiums
never do), so a "future savings" figure would need each item marked; that
stays parked with his reconciliation tag. The offered "Of Out, $X went
to Investment & Insurance" line is dropped.

**Shipped 2026-11-30, v1.28: 📋 to the Ledger, shorter card rows.** The
header 🗃️ is now 📋 and jumps to the Ledger; Categories stays at the foot
of Money with no shortcut ("I don't need this quick entry function
anymore"). Card rows put the name and amount on one line, with the note
under them cut to two lines; a tap still opens the editor with the full
note. Shawn's picks: 📋, option A (cut the existing note) and 1A (the
editor is the "see more"); shipped with "Ship it". Detail in JOURNEY.md.
Watch, costing nothing:

- **Are two lines enough to pick a card by?** If not, the declined
  option B is the next step: a short written "Best for" line per card.
  It needs a new column and a live load, so it's Opus work.
- **A caveat past line two** is now only in the editor. Put anything
  that decides the card at the front of its note.

**Planning 2026-11-26: the Shanghai trip into the ledger (working scope,
not locked).** Live data only, no code. Source: his Alipay export plus
the card alerts in Gmail. Decided by Shawn so far: the trip goes into
the Nest, every entry under Travel, with the bucket and detail as the
note (for example "Shanghai · Dining out · Sushiro · ¥…"). The existing
stopgap applies: the S$ figure is the amount, the yuan goes in the note.
Decided the same day: the S$ amount is an estimate of what the card
bills (mid-market plus the bank's FX fee), marked "S$ est." in the note;
one row per payment, with the Meituan rider tips as one row; the whole
trip, so WeChat Pay and direct card payments from the alerts go in too;
load now, not after the trip; and a phone PDF of the trip as well.
Hotel card charges are held out until he confirms they aren't deposits
(both rooms were prepaid in September). Each card's entries point at
its existing Nest card. Figures and the SQL with its undo go in a vault
note, never here. **Run 2026-11-26 on Shawn's "Run it"**, checked by a
SELECT afterwards; the vault note has the ids and the undo. Still to come:
a second, smaller load for the last day of the trip and any hotel
checkout charges. Handed to a fresh session on 2026-11-28; the brief,
with the pending charges and four open questions, is at the end of the
vault note. Not run.

**Shipped 2026-11-14, v1.27: Month by month.** Year ahead is gone from
Overview. In its place, seven bars: the last six full months and this
one, "so far". Each bar is Money's total for that month, stacked as
Commitments, Everyday and One-offs; tap one for its three parts. Months
before the ledger's first full month stay blank. Shawn locked it with
"Yes, lock it" after two mockups, asked for a final check, and shipped
it with "Yes, ship it". Detail in JOURNEY.md. Watch, costing nothing:

- **Is this what he compares against?** He asked for the bars "to look
  at the past in comparison". If he still steps back through months on
  Money instead, the bars aren't earning their place.
- **The blank months** fill in one a month, from the ledger's first full
  month.

Decided on the way, so it isn't offered again: **no forward view of
charges.** Shawn: "I don't really need to see the forecast, because it's
just going to come, and these are recurring bills that I already take
into consideration." A locked v1.26.1 (Year ahead opening on this month,
the heaviest month's year, an overdue rarer charge counted in this
month) was built and held, then dropped with Year ahead; it never went
live. Owed bills stay in Due now.

**Shipped 2026-11-13, v1.26.** Shawn locked it with "ok build based on
the plan in a new session" and shipped it from a phone-width preview on
sample data with "Yes, ship it". Both database changes were run and
checked the same day, and the first backup copy was taken. Detail in
JOURNEY.md. Watch, costing nothing:

- **The tick is not on any card yet.** Which account gets it is Shawn's
  own tap in the card editor (Cards, tap the card, tick Bills only).
- **The first scheduled backup** is due on 1 December 2026, about 08:10
  Singapore time. Worth one look at `snapshots` after that date; a run
  missed while the project is paused is not caught up.
- **Late January 2027**, when the ledger passes 1,000 entries: the oldest
  month on Money should still add up. Tested on sample data only.

Still open from that scope, undecided: whether a copy of the backup
should also land outside Supabase (in the vault on the Mac mini). It
needs a read-only credential kept on the Mini, so it is his decision and
nothing was built or stored for it.

**Shipped 2026-11-08, v1.25: the $ shortcut.** The 💡 header button is now
a green $. It opens one sheet for the month on Money: In · Out · Savings,
Salary and Other, the month's inflows and "+ Money in". ‹ › in the sheet
step months and move Money's month with them, so closing the sheet lands
on the same month. The idea box stays at the bottom of Money with no
header jump. Watch: does money in now get logged as it lands, rather than
in a batch?

**Shipped 2026-11-08, v1.24: money in.** "+ Money in" on Money logs each
inflow; Money shows In · Out · Savings for the viewed month; tap In for the
list. Two changes from the mockup, both Shawn's before ship: "Left over" is
now **Savings**, and Investment & Insurance stays plain Out with no hint
calling it saving ("it isn't realized savings yet"). When a policy or
investment matures, the payout is logged as money in. Now in use, unproven:
watch whether both of them log salary each month, or only one does.

Parked, Shawn's own (2026-11-08): **tagging Investment & Insurance for
reconciliation**, so what went in can later be matched to what comes back
at maturity, "for record purposes". Not built; wait for him to raise it.

**Done 2026-11-10: security review.** Sound from outside and inside; one
database tidy-up run (three functions closed to logged-out callers, no
app change, still v1.25.0). Watch: the first Confirm or Skip tap on a Due
now item after it. Detail in JOURNEY.md.

**Decided 2026-11-13, at the v1.26 lock, so they aren't asked again:**

- **No projection.** "Still to come" (item 4 on the 2026-09-19 board)
  and any month-end estimate are declined. Shawn: "i dont want a
  projection, i want an accurate depiction of actual."
- **No quick repeat.** Shown as a mockup (chips of his usual entries
  above the form). Shawn: one category holds many different past
  entries, so a prefill often needs changing again, "its not practical...
  i dont think this is needed."
- **Backup on a schedule, not a button** ("yes, schedule for it"). The
  one-tap backup sheet is dropped.
- **The idea box is retired** ("yes retire the idea box"). The `ideas`
  table and its rows stay in Supabase.
- **Bills-only tick.** His reply at the lock was "ok"; he saw it working
  in the preview and shipped it.

Shown or raised 2026-11-13 and still undecided, so not built:

- Ledger search by note, with a count and average per category on Money
  (shown as a mockup).
- Removing the unused event form and tucking the category manager away.
- A line on Money for due items not yet logged.
- The header wrapping onto two lines at phone width (seen in a render;
  the v1.26 preview at 375px wraps "The Nest" and "Sign out" too; not
  yet checked on a phone).
- Found while planning: the duplicate warning fires on any same amount
  within a day either side, whatever the note, so a daily repeat at the
  same price triggers it. Not raised by him as a problem.
- Known and left from the v1.26 code review: if the other phone deletes
  an entry in the instant between two page requests, one row can be
  missing until the next refresh; and past 1,000 entries each save
  reloads the ledger in two requests.

Shawn's to answer, none of them blocking:

1. **Picker tile.** Built in v1.26 as the Bills only tick; it waits on
   his tap on the payment-only account. With 14 tiles in four rows, Save
   is still below the first screen even with Due now folded; losing a
   row takes getting down to 12, so one tick alone does not do it.
2. **Group meals logged at full value with no split.** A handful from
   August to October. If any were paid in advance for others, entering
   the share lowers Everyday.
3. **Unconfirmed details in the registry:** a charge with no card set, a
   payment route assumed, three premiums assumed annual, and two tithe
   dates taken from past entries.
4. **Optional settings from the 2026-11-10 review**, all his own clicks in
   Supabase: a longer minimum password length, and switching off the
   unused legacy API keys. Backups on the current plan are unchecked.

Decided, so it isn't asked again: the two tithe rows stay named after
people, so they can be told apart and tracked, even though they show by
name when Bills & Commitments opens on Overview (Shawn, 2026-11-07). All
insurance premiums sit in Investment & Insurance and don't count as
spending, advice against it heard (Shawn, 2026-11-07). The Apple-billed
items are on DBS WWMC, and the placeholder card is gone (Shawn,
2026-11-08).

Known and accepted: a follow-up to a big one-off that comes in under $300
stays in Everyday.

## Earlier board — 2026-09-19

Live app was **v1.15.0**. Two versions shipped in two days, and the
feature backlog raised by real use is now **empty** — everything
Claire or Shawn has asked for since launch is built. What remains is
new ground, not catch-up.

The operating change that made this possible, recorded because it
resolves a stall this file has tracked since August: **Shawn granted
Claude full Supabase access** (2026-09-19, "You should be able to do it
yourself, right?"). Migrations no longer wait on him — v1.14 and v1.15
were both run and verified by Claude against production. The
dashboard-chore bottleneck is gone.

Now in use, unproven:

1. **Recurring (v1.14)** and **Coming up + Someday (v1.15)** both have
   zero real use. The two-week rule applies to them before anything is
   built on top. What to watch, costing nothing: does the due strip get
   cleared or does it accumulate? If it accumulates, the premise is
   wrong. And do joint events actually migrate into Coming up, the way
   the shopping list migrated out of Telegram — or do they stay in
   Google, leaving the view thin?

Declined, with reasons, not parked by neglect:

2. **Telegram reminders** — declined twice now (2026-09-18 "a little
   bit painful"; 2026-09-19 "a bit lazy at this point in time"). Code
   ready since 2026-08-20. Claude can now do the Supabase half itself,
   leaving ~2 minutes with BotFather. Not to be raised again unless
   Shawn asks or a reminder need becomes concrete.
3. **Zero-touch capture** — Shawn, 2026-09-19: "I'm still not convinced
   that this can completely work. It's a bit tricky, but we can figure
   it out another time." Fieldwork done: alerts arrive as SMS, email
   and sometimes app push, so partial capture is the ceiling. Recurring
   has now built the pending-confirm spine it would use, so the
   groundwork is free either way.

Cheap and ready when wanted:

4. **"Still to come" on the money dashboard** — one line turning "we've
   spent $1,200" into "we'll end near $1,540". The registry now holds
   the data and Coming up already computes the figure
   (`upcomingChargeCents`), so this is arithmetic and a paragraph of
   CSS. Offered 2026-09-19; Shawn chose the calendar instead.
5. **Link-instead-of-duplicate** — if a manual expense matches a due
   item, the strip could offer "this is it, link it" rather than a
   duplicate warning. Wait for the itch; it may never come.

Passive:

6. **Claire's two stragglers** — the tithe left Other for its own Tithes
   category in v1.19; that build left the book purchase alone.
7. **The idea box is dead as a channel** (confirmed 2026-09-18: neither
   uses it). Every raise now arrives in session. A harvest remains
   worth one cheap run, but this file's opening paragraph no longer
   describes how feedback actually travels.

Closed 2026-09-19: **recurring commitments registry** (v1.14 — parked
by its own author 2026-07-26 as "may not be the immediate next fix",
re-raised by him 2026-09-18 with a concrete failure: items that never
get logged because there is no spend moment to trigger them) and
**shared calendar / things we want to do** (v1.15 — the founding
vision's phase 3, built as a household horizon rather than a calendar).

Closed 2026-09-18: **ledger de-clutter** and **per-category
month-on-month**, both shipped in v1.13.0 (see JOURNEY) — the first
after two raises from Claire since July, the second fifteen versions
after Shawn first named it. Both had been sitting parked-with-a-shape,
which is exactly what made them cheap to ship the moment he said go.

Closed 2026-09-06: the entire 2026-08-12 board — todos migration run,
`v1.2` merged and phone-checked; card/miles tracking **BUILT 2026-08-13
(v1.4.0)**, design locked in-session (in-app cards list · required with
smart per-person default · dedicated Cards area rather than the ledger ·
clean start, no backfill), the at-the-shop recommendation shipping as
cap-headroom guidance while merchant-aware earn rules stayed deferred —
and everything it grew into through v1.8 (earn tags, real card faces
from private Storage, the usage-ordered picker, group-bill splitting).
See JOURNEY 2026-08-13 → 2026-08-14.

Closed 2026-08-02: v1.1 (tagged); Gifts/Blessing boundary (confirmed
into SPEC); category reorder (waived by Shawn — audit found no
alarming discrepancies; notables in JOURNEY); Claire's collapse ask
(clarified: whole-ledger length — parked below with a shape);
vendored-client phone check (verified faster).
Closed 2026-08-01: month-review gap (shipped); alphabetical category
reorder (dropped by Shawn); ledger-render performance theory
(measured — not the cause).

Ordered by evidence strength: live-use raises beat pre-launch
speculation.

- **Month-review gap — past months have no breakdown** (raised
  2026-08-01 by Claire, unprompted, on the first day of the new
  month: "i clicked the month 'July' in the dashboard but am unable
  to see the breakdown of July's expenses"). What happened: the
  dashboard rolled over to August, so July's category bars vanished —
  past months survive only as single totals in the comparison row.
  **The one moment you most want a month's breakdown is the moment
  the app stops showing it**; CSV is the only remaining route. She
  also tapped a month name expecting drill-down — a discovered
  affordance, not one we designed (and the same interaction shape
  guessed at for category filtering). Shapes: (a) tap a month in the
  comparison row → that month's breakdown, (b) month picker on the
  dashboard, (c) simple "previous month" toggle. Pairs naturally with
  per-category month-on-month below — same screen, same data.
  Strongest fresh evidence in this file: real friction, real moment,
  from the trailing user, dated to the day it hurt.
  **SHIPPED 2026-08-01** (Shawn: "can we fix that now, first") —
  month-navigable dashboard: ‹ › arrows step through months, and the
  comparison-row months are tappable, honouring the affordance Claire
  reached for. Bounded to real history (no walking before the first
  entry, no future). Saving an expense jumps the dashboard to that
  entry's month so a save is never invisible. Per-category
  month-on-month (below) is now one step away — the data is on screen,
  only the delta is missing.

- **Categories: more of them, editable, in-app** (deferred pre-launch
  2026-07-16; re-raised in live use ×3). Claire (07-19): needs Gifts,
  Wellness, Learning — "Fun or Others is too broad". Shawn (07-19):
  instead of presets, create/edit/delete categories in-app — and his
  own caution: don't over-engineer with too many; open question raised:
  what happens to past data when a category is renamed/deleted? The
  v1.0 stopgap (Supabase Table Editor) is not being reached for — the
  case the entry said would build itself has built. Related polish:
  **category icons** (Shawn 07-18) — visual differentiation doubles as
  ledger scannability.
- **Ledger filtering / de-clutter** — ~~parked~~ **SHIPPED 2026-09-18
  (v1.13.0)**: the ledger now renders the last 25 entries with a "show
  all" control, cutting on whole days so no day header ever prints a
  total that disagrees with the rows under it. Claire's root need —
  the whole list is too long on screen — is met; the original entry
  and its long evidence trail are kept below for the record.
  Original entry: (raised pre-launch 2026-07-16,
  incl. long-ledger scroll fold-in; re-raised in live use by both
  users independently). Shawn (07-17): filter by person — "the entire
  ledger is a clutter. I can't easily see if I logged something I just
  bought". Claire (07-19): "view by individual dates or weekly —
  viewing in a list just looks too cluttered". Live use favours two
  shapes from the pre-launch list: per-person filter and day/week
  grouping (a variant of collapsible month groups) — both shipped
  2026-07-29 (v1.1 piece 3). Category filter re-raised same day
  (Shawn, minutes after the person filter shipped: "a drop down of
  sorts?") — deferred at the v1.1 finish line: no concrete blocked
  moment named yet, and two shapes compete (ledger dropdown vs tapping
  a dashboard category row to see its entries; the latter pairs with
  the per-category month-on-month idea below). The itch names its
  moment, then the shape picks itself. **Re-raised 2026-07-30 by
  Claire**: "Add a function to collapse and expand the Ledger
  section, and also to View By Date. The long list now is unnecessary
  and unsightly." **Resolve before acting:** this landed the day
  *after* day-grouping + filters shipped, and "View By Date" is
  precisely what day-grouping delivers — so either she had not yet
  received the update (iOS PWA caching; needs a close/reopen,
  sometimes twice), or grouping alone isn't enough and she wants
  *collapsible* day sections. **Process gap exposed:** the app shows
  no version anywhere, so a capture can't be tied to a build — we
  can't tell whether feedback describes shipped or unshipped
  behaviour. Cheap candidate fix: a small version marker in the
  header or on the idea card. **Resolved 2026-08-02 (Shawn, after
  asking her):** she means the *entire ledger* is too long on screen.
  Shape suggested by Shawn: show only the last 20–30 entries with an
  expand-all control. Explicitly "not important or crucial now" —
  parked with its shape until it earns a slot. Root need confirmed
  within the first week of real data.
- **Entry-first layout** (new in live use; both users independently,
  same day). Claire (07-19): "my main purpose upon opening the app is
  to log my expense... I would prefer this function right at the top"
  — the dashboard headline is "too big". Shawn (07-19): "logging of
  expense at the top, then the overview as the section below".
  Reverses the v1.0 Z-pattern decision (headline number top-left) —
  usage overrules it: the app is an input tool first, a report second.
  Cheapest item on this list.
- **"Blessing" category excluded from totals** (new, Shawn 07-19).
  Giving/tithing should be logged but not counted in household
  spending totals — "this shouldn't be calculated together with our
  expenses". Data-model wrinkle: an excluded-from-totals flag on a
  category plus dashboard math that honours it. Root need: the
  monthly total should mean "what we spent on ourselves".
- **Per-person emoji on "paid by"** (new, Shawn 07-21). Small
  personalisation; pairs with category icons under one "make the
  ledger scannable" umbrella.
- **Consolidated multi-item entry / calculator** (new, Shawn 07-23;
  expanded 2026-07-28 in scoping). Food-court case: drink + meal +
  snack as one log instead of three. Bill-split case: dinner with
  friends, 405 ÷ 4 — today that means app-switching to Calculator and
  remembering the result. Smallest shape: the amount field accepts
  arithmetic with + − × ÷ ("3.5+6+2", "405/4") and shows the computed
  amount live before saving. Bigger shape: true itemised entry or a
  separate calculator screen — both add taps/modes; likely
  over-engineering. Direction agreed 2026-07-29: inline shape, in the
  v1.1 working scope.
- **Per-category month-on-month comparison** — ~~waiting on live-use
  demand~~ **SHIPPED 2026-09-18 (v1.13.0)**: every category bar now
  carries its move against the previous month (▲ alert colour for a
  rise, ▼ green for a fall, nothing where last month has no such
  category). The data model had always supported it; only the delta was
  missing. Original entry: (raised 2026-07-29 by
  Shawn during the 2b design review: "we might compare or analyse
  which category we spent more in comparison"). Today's dashboard
  compares months as absolute totals only; category bars exist for the
  current month alone. The data model already supports the full
  version (every entry keeps category_id + date forever), and the
  retroactive-taxonomy semantics recorded in SPEC.md mean past months
  re-bucket cleanly under today's categories. Shapes when it earns a
  place: per-category "vs last month" deltas on the existing bars, or
  a tap-a-category month history. Waits for live-use demand (idea box).
- **Category reordering** (noted 2026-07-29 while shipping the
  manager; decided same day by Shawn). New categories append after
  Other; no in-app reorder. **Not becoming a feature**: reordering is
  a rare, settle-once need — after the category set stabilises
  (~1-2 weeks of use), Shawn requests a one-off reorder (single SQL)
  instead. Same rule that kept the category manager out of v1.0: no
  UI for a twice-a-year task. **Re-raised in live use 2026-07-30 by
  Claire** ("Rearrange the categories in alphabetical order") — now
  raised independently by both users, the strongest evidence class at
  n=2. It does *not* overturn the decision: her ask is satisfied
  exactly by the one-off reorder already promised. Open design
  question for the household: alphabetical (predictable, what she
  asked for) vs frequency-of-use (fastest for the daily dropdown —
  Eating out and Groceries dominate the ledger). Today's order is
  neither, which is probably why it grates. **Closed 2026-08-01:
  Shawn — "ignore the alphabetical order task."** Not doing it; the
  one-off reorder offer stands if either of them asks again.
- **Inline ledger editing / return-to-place after edit** (raised and
  deferred by Shawn same breath, 2026-07-29). Editing jumps to the
  form (it IS the editor — one form, one validation path) and leaves
  you at the top afterwards. Inline editing: big surface for a rare
  action — not built. Return-to-place after save: cheap (the glideTo
  helper exists) but also deferred — the current edit spike is
  cleanup, which the one-time recategorization makes obsolete. Either
  earns a place only if the itch recurs in normal post-cleanup use.
- **Back-to-top affordance** — rejected 2026-07-29: iOS's status-bar
  tap already scrolls to top in the installed PWA (Shawn uses it
  naturally). No build for what the platform gives free; revisit only
  if it appears in the idea box (especially from Claire).
- **Recurring payments / commitments registry** (new, Shawn 07-26,
  self-flagged "may not be the immediate next fix"). Track recurring
  outflows with end dates, plus payout-bearing commitments
  (insurance / investment-linked: "$X at age/date Y"). Was explicitly
  out of scope for v1.0 (recurring expenses); big surface area —
  parks unless it survives another usage cycle.
- **Multi-currency entry** (raised pre-launch 2026-07-16, travel use
  case; **not re-raised in live use** — though no trips fell inside
  the trial window, so the silence is weak evidence either way).
  Stopgap stands: log the SGD charge, foreign amount in the note.
- **Shared to-do list — the second Nest module** (raised 2026-07-30
  by Shawn: "things we can dump there and track together"). First
  module beyond money; the Shared Brain vision always implied this
  class, so it's on-mission — the open question is *sequencing*
  against zero-touch capture. Structurally a sibling of the idea box:
  dump one-liners fast, household-shared. Smallest shape: a To-dos
  card on the current page (add, check off, clear). Bigger shapes:
  its own page/tab (the app's first navigation change — the single
  page is getting long), assignees, due dates, recurring chores.
  Scoping answers (Shawn, 2026-07-30): vision confirmed — The Nest
  was "always going to be a multi-module home… all if not most areas
  of our lives". Items live in Telegram/WhatsApp today (buried in
  scrollback, no state). Contents: everything household — errands,
  to-buy, to-plan, pay MCST, check on repair. Flat shared list, no
  assignment ("don't matter for 2 people"). Due dates: yes, and
  "notifications is good".
  Shape agreed in scoping (pending lock): **split in two ships.**
  Ship 1 = tab navigation (the multi-module skeleton: Money /
  To-dos / Ideas) + To-dos core: one-line dump at messaging speed,
  check off, optional due date shown + sorted, overdue highlighted
  in-app — no push yet. Ship 2 = **notifications platform**: iOS PWA
  Web Push (installed app only, iOS 16.4+, permission prompt; needs
  push-subscription storage + pg_cron + Edge Function sender) —
  deliberately a platform piece: the same plumbing later serves
  zero-touch capture's "pending to confirm" nudges. Adjacent notes:
  "pay MCST" is recurring — will eventually meet the parked
  recurring-payments registry; and since the household lives in
  Telegram, a future Telegram→Nest capture bridge is a natural lane
  (noted only, not scoped). Roadmap consequence to decide at lock:
  to-dos would step in front of zero-touch capture (still gated on
  alert fieldwork anyway).
- **Zero-touch capture** (reframed 2026-07-28 during v1.1 scoping —
  the root need behind the pre-launch "AI receipt parsing" earmark).
  Evidence note corrected 2026-07-29: it got zero idea-box raises
  *because both users assumed AI entry was already the next build* —
  the silence was anticipation, not absence of demand. Lesson for
  future triage: absence of raises only counts as evidence when users
  don't believe the thing is already promised. Shawn: "we want to
  avoid manual input as much as possible — based on incoming SMSs,
  transactions, or emails, pull the data directly instead of typing."
  Reality check, recorded so we don't re-litigate: a PWA — and iOS
  apps generally — cannot read SMS directly, so "the app watches my
  messages" is off the table. Workable paths: (a) bank *email* alerts
  auto-forwarded to a Supabase Edge Function that parses them into
  pending ledger entries awaiting one-tap confirm; (b) an iOS
  Shortcuts personal automation ("when a message containing X
  arrives") that posts the alert text to an Edge Function — per-phone
  setup, somewhat fragile, but real; (c) receipt-photo parsing — the
  original idea, weakest fit (still manual, still per-purchase).
  Alert texts are highly structured, so parsing is likely regex, not
  AI; any AI stays behind an Edge Function per the standing security
  rule. **Slated as the v1.2 headline** (direction agreed 2026-07-29;
  Shawn: v1.2 is this, v1.3 stays open). **Discovery runs during the
  v1.1 build, costs nothing:** for each real payment, note whether
  the alert that "pops up" is (a) an SMS, (b) an email, or (c) a
  bank-app push notification — and from which bank. The distinction
  is decisive: SMS and email are capturable (Shortcut / forwarding);
  app push notifications are sealed off by iOS and capturable by
  nothing. If most alerts turn out to be app pushes, the fix is
  usually enabling per-transaction email alerts in the bank's
  settings. Design sketch agreed in conversation 2026-07-29: shared
  spine = alert text → Edge Function parser (regex first, AI only if
  ever needed, server-side per standing rule) → RLS-protected
  `pending_expenses` pile → one-tap confirm in-app; **nothing ever
  auto-commits to the ledger**, and unparseable alerts surface as raw
  pending rows (fail visibly), never silently drop. Email path =
  Gmail auto-forward to the function (sturdy, per-account); SMS path
  = iOS Shortcuts message-trigger automation posting to the same
  function (per-phone, fragile). Existing duplicate warning covers
  alert-vs-manual overlap.

- **Separate shopping / to-buy list** — ~~parked~~ **BUILT same day
  (v1.3.0, the 🛒 To-buy tab)**: the park lasted about an hour, until
  Shawn surfaced that the household already runs this list over
  Telegram — observed behaviour predating the app beats the two-week
  wait, which exists to filter predictions, not to delay moving real
  usage home. Next lane it opens: **Telegram bot reminders** (pg_cron +
  Edge Function → household chat; recommended over iOS Web Push as the
  first reminder channel; awaiting Shawn's go). **GO given 2026-08-20 —
  code side BUILT same day (v1.12): function + cron SQL + setup doc in
  repo; goes live when Shawn runs docs/telegram-reminders.md (~10 min,
  BotFather + two dashboard pastes).** Original park
  reasoning kept below for the record.
  Original entry: deliberately parked, not rejected: the to-do list was hours old at
  the time — crowding is a prediction, and the SPEC two-week rule
  exists for exactly this. Mitigations already in place: done-list
  collapses, due-first + urgent-first sort keeps the top relevant.
  If the list crowds in real use, a shopping list is a genuinely
  different interaction (in-store checking, no dates, maybe
  quantities) and deserves its own shape — not a category bolted onto
  to-dos. Evidence to watch: either user scrolling to find items, or
  purchase-type entries drowning task-type entries.
