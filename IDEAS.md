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

## Open decisions — board as of 2026-12-12 (resume here)

Live app is **v1.31.0**: the daily screens protected (v1.19), Overview in
place of the Recurring tab (v1.20), ten categories instead of eighteen,
Recurring items editable from Overview (v1.21), the repairs from a full
review (v1.22), tick boxes in Due now with tighter Running rows (v1.23),
money in (v1.24), a $ shortcut to it in the header (v1.25), the whole
ledger loaded, the idea box retired, a bills-only tick on cards and a
monthly backup inside Supabase (v1.26), Month by month in place of
Year ahead (v1.27), 📋 to the Ledger with shorter card rows (v1.28), and
a category's entries from Money with 🧮 to the month (v1.29), and the
bank-alert pile, To review, on Money (v1.30), and where each Due now
item is paid from, in small brackets after its name (v1.31).
Scope and rules are in SPEC.md. **Next: release 3, pop-ups on both
phones, in a fresh session** (below).

**LOCKED 2026-12-12: the paying card or account on each Due now row.**
Version: the next minor (v1.31.0 if it ships before release 3), as this
repo numbers every visible change; it was called "v1.30.1" in the
session that locked it. Shawn: "I guess, go ahead." Why, in his words: "in the
approval, especially for this recurring, I can identify it and I know
which bank account to look into to see whether it has been deducted."
Scope: each Due now row gets a second line naming the item's card (the
`cards` name for its `card_id`), with the late badge on the same line,
for example "UOB a/c …XXXX (GIRO) · 2 days late". No card set: the line
shows the badge alone. Display only, one screen, no new maths; names go
in as textContent. Preview at phone width (Due now open, ticks on and
off, Edit and Skip open) before his OK to push. Recommended tier:
Sonnet-class is enough (one screen, display only, scope fully written);
Shawn picks. Start it in a fresh session (the 12 Dec session hit its
size warning). Same day, no app change: recurring names now carry
policy endings, and GIRO items move to two new bills-only cards for the
UOB accounts they really come out of (the evidence and SQL are in the
vault, not here; whether that SQL has run is in the vault note).

**LOCKED 2026-12-12, same session, replacing the design above:** the
first build (card name, then the badge, on one grey line) wrapped badly
at phone width with real-length names: about 30 characters fit, a GIRO
account line runs past that, and the badge broke off onto its own line.
Shawn's redesign: "make the main item or name very clear, but then in
terms of which account is being used, just put it in small brackets
(like UOB or DBS)", and for the policy ending "don't put '...', just
put it right next to the key item". Mocked up: bold name, small grey
label in brackets after it, the late badge alone underneath. Decided
by Shawn: no account numbers in the label ("I don't need ... the number
behind UOB"); bank accounts read like "(UOB GIRO)", so a card charge
isn't mistaken for a bank debit; cards get a short nickname, because
"we won't remember the exact number. So, like UOB Visa Signature, it
should be UOBVS, then UOB Ladies, so on and so forth." That makes the
label free text per card, in its own field on `cards` (a schema change;
a card without one shows its full name). Draft labels from a live read
the same day are in the vault note, with the SQL. Shawn: "the naming
convention looks good". Then, on four questions, "1A 2A 3A 4A": drop
the "..." from all nine recurring names that have it, Claire's
Manulife included; leave that Manulife item on PayNow for now (it is
really UOB GIRO, account unknown); labels set by SQL only, no box in
the card sheet; real digits in this board swapped for "…XXXX". The
drafted SQL and its undo are in the vault, not here. Opus-class build
(schema and live data). Shawn locked it with "Ok". Labels come with the
Recurring items (`cards(name, short_label)`), not the ledger's card
list, so a missing column can't take down the first screen.
**Shipped and live 2026-12-12, v1.31.0** (JOURNEY entry), after the
migration and the nine renames ran on his "Ok". Watch: whether the
labels read right on both phones.

**LOCKED 2026-12-04: bank alerts into a pile to confirm.** Shawn:
"Okay, let's lock it in." Opus for all four releases (he didn't pick
another). **Release 1 shipped and live 2026-12-04** (JOURNEY entry):
the UOB reader fills `pending_charges`; the app is unchanged and
hand-logging carries on. **The five-day check passed 2026-12-09**, and
**the security review's three fixes went live 2026-12-10** (both in
JOURNEY). **Release 2 shipped and live 2026-12-10, v1.30.0** (JOURNEY):
UOB hand-logging stopped that evening. **2026-12-11, on Shawn's "Ok":**
the reader now waits out Google's passing "server error" for 30
minutes before emailing him (JOURNEY); no app change. **Next: release 3, pop-ups on
both phones, in a fresh session.** The reversal and hold rule is now
his word ("Drop it for me", below); its edge cases are the first thing
to settle in that session. For release 2:
the rows from before it goes live are check rows, already logged by
hand, so the pile must not show them as new; the card map (last four →
card row, with the split-card defaults) has to live in the database,
not the repo; cancelled charges and holds are dropped quietly (below); shop
names and the bank's line come straight from email, so the app must show
them as plain text, never as HTML; and one 28 Nov row is `unread` from the
under-a-dollar bug fixed 2026-12-05.
Planning began
2026-12-03. Shawn reopened zero-touch capture (declined
2026-09-19, item 3 below): "why not just read the transactions for
every SMS that comes in?", starting with UOB, then "have a phone
notification pop up for me to approve and confirm". Found on the way,
read-only:

- The Mini cannot read Messages today; macOS refuses the session (it
  would need Full Disk Access). UOB already emails the same alert to
  Shawn's Gmail for every card charge: amount, last four digits, date,
  merchant. Reversals, refunds, PayNow and GIRO debits come too. DBS
  emails card alerts as well.
- Against the 11 Nov backup, 2–10 Nov: every UOB-card entry in the Nest
  had an alert, and about two in five UOB alerts had no Nest entry
  (mostly transit and small charges, plus a real GrabFood order and a
  clinic bill logged at a placeholder amount). UOB cards were about a
  third of logged entries in that window; PayNow and DBS are most of
  the rest.
- Cancelled charges: UOB sends "Your transaction has been reversed"
  with card, amount, merchant and time. Seen: EV-charger holds reversed
  the same day, and a wrong charge reversed within a minute and charged
  again at the right amount. No Grab reversal in four months, and a
  Grab alert carries the booking code printed on the Grab e-receipt.
- Every other card bank emails alerts too, each in its own fixed
  format with card, amount and merchant: DBS, OCBC, HSBC and Citi.
  HSBC alerts from S$1 since Shawn set that on 7 Nov; OCBC sent one
  alert since October, so it alerted only above a threshold, until
  Shawn lowered it to the minimum on 4 Dec. DBS
  also emails PayNow payments from Shawn's POSB account, with the
  payee: in 1–10 Nov, 4 of his 7 PayNow entries had one (one entry was
  two payments added together). None of Claire's PayNow entries did.
- Card map: Shawn named nine cards across four banks on 2026-12-03.
  The last-four list is kept in the vault, not here. The one unnamed
  UOB card is the old Lady's Solitaire, retired: "i dont use that card
  anymore", used by accident in late November. Two cards are split in
  two on the Nest (Visa Signature
  local/overseas, PPV mobile tap/online), so the alert alone can't pick
  between the halves.

Decided by Shawn so far:

- **Who logged it doesn't matter:** "It doesn't matter whether I log it
  in or Claire logs it in." Working rule: paid by = whoever confirms,
  and either of them can clear the pile. Paid by only drives the
  Ledger's Who filter and the "paid by" line, no totals.
- **Category is a best guess from the merchant, held for approval:**
  "Put it as pending approval so we can go in, change the category or
  keep it, and add in some notes."
- **Raised by Shawn:** a hold that is later released (a Grab booked and
  not taken) must not end up counted as spending.
- **Paying for others stays by hand:** "This idea is actually very
  sound." For a group meal or paying for someone, he logs only their
  share: "log the exact amount, like if we go out for a group dinner,
  the exact amount that is charged to Claire and myself." So the pile
  must let a charge be confirmed at a smaller amount than the alert.

Answered by Shawn 2026-12-04 (locked the same day):

- **Source: Gmail alerts**, not SMS on the Mini.
- **The reader runs in Shawn's Google account**, not on the Mini.
- **UOB goes first:** "UOB, but take note and remind me to see if the
  rest works so i can ignore manual logging for majority of things".
  Citi joins "with other banks". Next step once UOB is live: check
  DBS, HSBC, OCBC and Citi alerts against the Nest, then remind Shawn
  so he can stop hand-logging most things.
- **Bus/MRT goes in.**
- **Split-card defaults agreed:** Visa Signature in SGD to Tap/Petrol,
  foreign currency to Overseas; PPV to Mobile tap. Switchable when
  confirming.
- **A one-cent entry means claimed back:** the clinic entry "was a
  claim back". The pile needs a way to confirm a charge as claimed
  back.
- The unexplained EV-charger hold (14 Nov, no reversal email): "it
  should have. might have been missed out, or i used another card one
  of those days." Unverified; check it against the Citi statement when
  Citi joins.

- **Hand-logging stops for a bank once it is in the pile** ("4 agree
  with you"), with a warning in the app if no alert has arrived for
  two days. In November every UOB entry in the Nest had an alert, and
  the alerts caught about twenty UOB charges nobody logged.
- **Nothing is ever logged automatically, not even for a familiar
  merchant:** "it shouldnt auto log, because if i go to 7-eleven its
  coffee, but at times its something else that the category needs to
  be confirmed. it should sit in a review pile for us to approve/edit
  or delete."

- **The pile stays on the Money tab, no separate tab:** "Actually, now
  that I think about it, we don't need a separate tab." The habit he
  wants: "pay for something, it gets logged into Nest, and then we go
  in, look at the details, and approve to clear it." It folds to one
  line like Due now, so ten in a day doesn't push the log form down.
- **Approve with ticks:** "I agree we should have individual ticks to
  approve." Proposed: rows start unticked, so each approval is a
  deliberate tick (Due now starts ticked; this differs on purpose).

Proposed for Edit on a pending row (mockup shown 2026-12-04): it fills
the Log-an-expense form with the alert's details under a "Review a
charge" title, with the bank's own line on top, and glides down to it
with the hand-rolled glide (iOS ignores smooth scrollIntoView, which
the ledger's own Edit uses). Every field stays editable, the note
included, prefilled with the shop's name. Approve saves it and glides
back to the pile.

- **What he actually wants is a pop-up from the app, not an email:**
  "in an ideal world, I want the app to pop up a notification on the
  phone to say: 'This has been logged, pending your approval.'" The
  email was a stand-in: without a nudge, after tapping the card "I
  would need to go inside a ledger to check whether it's correct or
  not." Decided: "Yes, pop-ups on both phones from Nest instead of
  emails." Web Push from the Nest (the Ship 2 notifications platform
  planned in July, item below); tapping it opens the pile. Telegram
  stays declined. The Nest won't appear in iPhone Settings >
  Notifications until the app asks for permission (Shawn looked on
  2026-12-04 and it isn't there yet, as expected).

Release split, locked 2026-12-04 (Opus-class: new table, new Edge
Function, live data). Timing told to Shawn: the reader checks about
five days of real charges, so UOB hand-logging ends about a week after
release 1 goes live:
1. **The reader, no app change:** a pending-charges table, an Edge
   Function that only adds to it, and a Google Apps Script in Shawn's
   account that reads UOB alerts (reversals included). It runs quietly
   for a few days and is checked against his Gmail; hand-logging goes
   on meanwhile. Needs Shawn for the Google sign-in and the Supabase
   dashboard steps (or Chrome connected).
2. **The review pile in the app:** the mockup's screens. UOB
   hand-logging stops from here.

   Reminders Shawn asked for ("you'll remind me when i should stop
   logging"): at the end of release 1, set a dated reminder to his
   phone for when the five-day check is due. Release 2's session ends
   by telling him, in so many words, to stop logging UOB cards from
   that day and to tell Claire. Never remind by date alone: stopping
   before the pile is live would lose charges.
3. **Pop-ups on both phones:** a "Turn on notifications" button; after
   that the Nest shows in iPhone Settings.
4. **The other banks, one at a time, DBS first,** with the reminder
   Shawn asked for: check that they work, so he can stop hand-logging
   most things.

Later polish for the To review pile, not scoped (2026-12-11, from a
UI-tips reel Shawn shared): Approve big and in thumb reach, a short
pulse on approve, nothing else animated, because it is tapped daily.
Check against the live screen first; it may already do this. Not part
of release 3, whose pop-ups are drawn by iOS, not the Nest.

**Release 3, working scope, not locked (planning began 2026-12-12).**
Shawn's answers to the five questions:
1. **One pop-up per charge, as it comes** ("pop up as they come").
2. **No quiet hours: buzz whenever it comes in.** (The iPhone's own
   Sleep or Focus mode still applies, as for any app.)
3. **Hold-prone charges pop up later**, when they show in the list after
   their day's wait.
4. **Both phones get every charge**: "most of the cards are tied to me".
5. **A pop-up only when there is something to do:** "if nothing for me
   to do, then stay silent." A cancellation cleared quietly ("Drop it for
   me") stays silent; one that shows in the list to dismiss, and a
   refund, pop up.
Build after four or five days of release 2 use (from about 14 Dec), not
during Supabase maintenance on 15 Dec, 22:15-23:15 SGT.

**Security review of release 1, 2026-12-05.** A read-only review in its
own session covered commits `cd49a16`..`f111f87`. It left out `d28de2a`,
which only records v1.29.0. Nothing blocks release 2. The live checks
were also read-only, run with Shawn's OK, and all came back clean:
- Sign-ups are off, and so are anonymous sign-ins.
- `pending_charges` has the rules the migration sets: the household
  reads, the function only adds, and everyone else gets nothing.
- The function's JWT check is off on purpose, because its secret does
  that job.
- The deployed function matches `main`.
- The Gmail reader script is private to Shawn.

Decided by Shawn: "no changes during the five-day check; after 9 Dec
and before release 2, ship the review's three fixes as one small
update." **Done 2026-12-10** (`4eb61f8`, JOURNEY): the library is
pinned rather than replaced. The three fixes:
1. **Pin the function's library** (low). `bank-alerts/index.ts` imports
   `npm:@supabase/supabase-js@2`, which can move to a newer version on
   every redeploy, and the function holds the full-rights key.
   - Pin an exact version, or replace the library with two plain `fetch`
     calls. Which one is open until that session.
   - `send-reminders/index.ts` has the same import, so fix it there too.
   - Reword the migration's claim to "the alerts secret can only add
     rows".
2. **One bad alert jams the reader** (low). The insert is all-or-nothing,
   so a row the database refuses blocks every later alert.
   - Cut merchant and bank-line text by whole characters. Today an emoji
     at the cut can be split in half.
   - When a batch fails, retry row by row and report only the bad rows.
3. **Rejected alerts make no noise** (info). `gmail-reader.gs` logs a
   reject and moves on, so a change in UOB's format would leave the pile
   empty without anyone knowing.
   - After saving progress, fail the run when anything was rejected, so
     Google emails Shawn.

The review also set three rules for release 2:
- Show alert text as plain text, never HTML. This is already noted above.
- Treat an alert's amount as its own currency, so a foreign charge is
  never logged as S$.
- Keep the function add-only, with no update or delete rights for
  `service_role`.

November check, read-only, all alerts against the Nest (2026-12-03):
about four in five card and PayNow alerts had a Nest entry. The gaps
were a dozen small local charges, Claire's bus/MRT rides, and the
Shanghai tail already waiting for its second load. Eight entries sat
on the wrong card; the alert's card was the right one. Nest entries
with no alert: Claire's own PayNow, standing bank debits, OCBC charges
under its alert floor, and DBS subscriptions DBS never emailed (cause
unknown). Recurring entries sit a few days off the real charge, so
matching needs a wider window for them. A one-cent entry is a charge
claimed back (Shawn confirmed 2026-12-04). No figures here; the repo
is public.

**Decided by Shawn 2026-12-10: "Drop it for me."** Asked whether a
charge UOB cancels, or a temporary hold (EV charging, hotels, petrol),
should be dropped quietly or flagged for him. So a reversal email
clears its pending charge with no flag and nothing for him to do. The
function stays add-only, so the app hides the pair; no row is deleted.
Working detail, not yet his word: hold-prone merchants wait a day
before showing, so a same-day reversal can clear them first. Still to
settle in the release 2 session: a reversal that arrives after he has
already approved the charge (remove the entry quietly too?); a
reversal for a different amount; a hold that is never reversed (the
14 Nov EV charge); and whether tiny card checks and identical charges
minutes apart are dropped or flagged (a double charge is a real
charge).

**Release 2 LOCKED 2026-12-10: "Ok let's go"; shipped the same day** (Opus, as locked for all
four releases). Shawn's answers
to the edge cases ("1A 2A 3A 4A 5B"):
1. **Reversal after approval: the app removes that ledger entry
   quietly.** His pick over the one-tap row offered as the safer route.
2. **Only exact matches clear quietly** (same card, amount, shop). A
   reversal with no exact partner shows in the pile as "UOB cancelled
   $X at shop" to dismiss.
3. **Hold-prone merchants (EV chargers, hotels, petrol) wait a day**
   before showing; a hold never reversed then shows like any charge, to
   approve or delete.
4. **No special rule for tiny checks or near-identical charges.** They
   show as normal charges; a check usually reverses and clears itself.
5. **A refund reduces the original entry** when a match is found;
   otherwise it is logged as money in.

Answered the same day ("6A 7A 8A 9A 10A 11A"):
6. **Rows from before go-live are marked already logged** and never
   shown, the 28 Nov `unread` row included.
7. **A foreign charge's S$ amount starts blank**; Approve stays off
   until it's filled. The foreign amount goes in the note, the card
   defaults to Overseas.
8. **A Claimed back button**: one cent, full charge kept on the card.
9. **Category guess = the last approval for the same shop**, blank for
   a new shop. Shawn's caveat: one shop can mean different categories
   (Grab is food or a ride; a gift or blessing at a usual shop). So the
   guess is only a default: each row shows it before the tick, and
   Edit changes it. Before building, check in real alerts whether
   UOB's shop name tells GrabFood from a Grab ride.
10. **The two-day no-alert warning ships in release 2.**
11. **Both database changes**: review state in the database (the
   function stays add-only) and the card map with the split-card
   defaults. SQL and undo shown before anything runs.

Card map, settled 2026-12-10 at the preview: every UOB card maps to its
existing Nest card. PPV goes to Mobile tap (Shawn: its 4 mpd runs on
two tracks, mobile tap and online), PRVI and KrisFlyer to their own
cards ("usually more PRVI"); the retired Solitaire maps to none. The
digits are in the vault note, not here.

Group bills: the alert amount is the card charge, and the amount field
takes the share (explained to Shawn the same day). The tick approves
the row as it stands, so a group bill goes through Edit first.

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
3. **Zero-touch capture** — reopened by Shawn 2026-12-03; see the
   planning entry at the top of the board. Shawn, 2026-09-19: "I'm still not convinced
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
