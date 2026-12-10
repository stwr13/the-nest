// The bank-alert pile (release 2): which alert rows to show, which pairs
// to settle quietly, and what a review starts from. Pure, so the rules
// Shawn set are tested in Node, not on the phones.
//
// Rules (Shawn, 2026-12-10):
// - "Drop it for me": a cancellation that matches a charge exactly (card,
//   currency, amount, shop) clears both quietly. If the charge was already
//   approved, its ledger entry goes too (1A). Anything else shows (2A).
// - Hold-prone shops wait a day before showing, so a same-day release
//   clears first (3A). Tiny checks and repeats get no special rule (4A).
// - A refund takes its amount off the entry it belongs to; with no entry,
//   it is logged as money in (5B).
// - Nothing is logged without a tick or an Approve.

const DAY_MS = 24 * 60 * 60 * 1000;
export const HOLD_WAIT_MS = DAY_MS;
export const QUIET_WARN_MS = 2 * DAY_MS;

// Shops that take a deposit first and release it later. Matched on the
// bank's shop name, so the words are the ones card terminals print.
const HOLD_PRONE = /\b(ev|charg\w*|hotel|resort|inn|esso|shell|caltex|spc|sinopec|petrol)\b/i;

export function isHoldProne(merchant) {
  return HOLD_PRONE.test(merchant ?? "");
}

// Trims spaces only, as Postgres btrim does in settle_reversal and
// apply_refund: the two must agree, or the database refuses a pair the
// app matched.
const shopText = (s) => (s ?? "").replace(/^ +| +$/g, "").toUpperCase();
const sameText = (a, b) => shopText(a) === shopText(b);

// Grab prints a booking code after the name ("Grab* A-…") and wallets a
// QR code, so the exact name never repeats. The key drops tokens that
// look like codes: digits mixed with letters (two digits or more, so
// "7-ELEVEN" survives) and long numbers.
export function merchantKey(merchant) {
  return (merchant ?? "")
    .toUpperCase()
    .split(/\s+/)
    .map((token) => {
      const digits = (token.match(/\d/g) ?? []).length;
      const letters = /[A-Z]/.test(token);
      if (!letters && digits >= 3) return "";
      if (letters && digits >= 2) return token.replace(/[A-Z0-9-]*\d[A-Z0-9-]*$/, "");
      return token;
    })
    .filter(Boolean)
    .join(" ")
    .trim();
}

// A reversal's partner: the latest earlier charge on the same card, same
// currency, amount and shop, not already paired with something else.
function exactPartner(reversal, charges, claimed) {
  let best = null;
  for (const c of charges) {
    if (c.kind !== "charge" || claimed.has(c.id)) continue;
    if (c.bank !== reversal.bank || c.card_last4 !== reversal.card_last4) continue;
    if (c.currency !== reversal.currency || Number(c.amount) !== Number(reversal.amount)) continue;
    if (!sameText(c.merchant, reversal.merchant)) continue;
    if (c.emailed_at > reversal.emailed_at) continue;
    if (!best || c.emailed_at > best.emailed_at) best = c;
  }
  return best;
}

// A refund's entry: the latest earlier charge on the same card and shop,
// in the same currency, at least as large as the refund.
function refundTarget(refund, charges, reviews, settled) {
  let approved = null;
  let waiting = null;
  for (const c of charges) {
    if (c.kind !== "charge") continue;
    if (c.bank !== refund.bank || c.card_last4 !== refund.card_last4) continue;
    if (c.currency !== refund.currency || Number(c.amount) < Number(refund.amount)) continue;
    if (!sameText(c.merchant, refund.merchant) || c.emailed_at > refund.emailed_at) continue;
    const review = reviews.get(c.id);
    if (review?.outcome === "approved" && review.expense_id != null) {
      if (!approved || c.emailed_at > approved.emailed_at) approved = c;
    } else if (!review && !settled.has(c.id)) {
      if (!waiting || c.emailed_at > waiting.emailed_at) waiting = c;
    }
  }
  return { approved, waiting };
}

// charges: every pending_charges row. reviews: every pending_reviews row.
// unsettled: ids of cancellations the database refused to settle; they
// and their charges show instead, so nothing vanishes unlogged.
// Returns what to settle quietly and what to show, newest first.
//   settle: [{ reversal, charge, outcome: "cleared" | "removed" }]
//   rows:   [{ type: "charge" | "refund" | "reversal" | "unread", charge,
//              target?, waiting?, waitingHeld? }]
//   later:  hold-prone charges still inside their day's wait
export function pileView(charges, reviewRows, now, unsettled = new Set()) {
  const reviews = new Map(reviewRows.map((r) => [r.charge_id, r]));
  // a charge already paired by an earlier reversal can't pair again
  const claimed = new Set(reviewRows.map((r) => r.partner_id).filter((id) => id != null));
  const ordered = [...charges].sort((a, b) => (a.emailed_at < b.emailed_at ? -1 : 1));
  const settle = [];
  const rows = [];
  const settledCharges = new Set();

  for (const r of ordered) {
    if (r.kind !== "reversal" || reviews.has(r.id)) continue;
    const charge = exactPartner(r, ordered, claimed);
    const review = charge ? reviews.get(charge.id) : null;
    // a charge from before the pile was logged by hand: its entry isn't
    // linked, so the cancellation shows for a person to deal with
    if (!charge || unsettled.has(r.id) || review?.outcome === "logged_before" || review?.outcome === "cleared") {
      rows.push({ type: "reversal", charge: r });
      continue;
    }
    claimed.add(charge.id);
    settledCharges.add(charge.id);
    const removes = review?.outcome === "approved" && review.expense_id != null;
    settle.push({ reversal: r, charge, outcome: removes ? "removed" : "cleared" });
  }

  const later = [];
  for (const c of ordered) {
    if (reviews.has(c.id) || settledCharges.has(c.id)) continue;
    if (c.kind === "charge") {
      if (isHoldProne(c.merchant) && now - Date.parse(c.emailed_at) < HOLD_WAIT_MS) {
        later.push(c);
        continue;
      }
      rows.push({ type: "charge", charge: c });
    } else if (c.kind === "refund") {
      const { approved, waiting } = refundTarget(c, ordered, reviews, settledCharges);
      const pending = approved ? null : waiting;
      rows.push({
        type: "refund",
        charge: c,
        target: approved,
        waiting: pending,
        // its charge is in its day's wait, so not on screen yet
        waitingHeld: pending != null && later.includes(pending),
      });
    } else if (c.kind === "unread") {
      rows.push({ type: "unread", charge: c });
    }
  }
  rows.sort((a, b) => (a.charge.emailed_at < b.charge.emailed_at ? 1 : -1));
  return { settle, rows, later };
}

// The category last approved for each shop, judged by the entry as it
// stands now (an edit after approval counts). history: [{ merchant,
// category_id, reviewed_at }]. Built once a render; categoryGuess reads it.
export function categoryGuesses(history) {
  const latest = new Map();
  for (const h of history) {
    const key = merchantKey(h.merchant);
    if (!key || h.category_id == null) continue;
    const seen = latest.get(key);
    if (!seen || h.reviewed_at > seen.reviewed_at) latest.set(key, h);
  }
  return new Map([...latest].map(([key, h]) => [key, h.category_id]));
}

export function categoryGuess(merchant, guesses) {
  return guesses.get(merchantKey(merchant)) ?? null;
}

// The Nest card for an alert: the map's card, or its foreign-currency
// card for anything not in SGD (the split Visa Signature).
export function cardGuess(charge, alertCards) {
  const entry = alertCards.find((a) => a.bank === charge.bank && a.card_last4 === charge.card_last4);
  if (!entry) return null;
  if (charge.currency !== "SGD" && entry.foreign_card_id != null) return entry.foreign_card_id;
  return entry.card_id ?? null;
}

export const isForeign = (charge) => charge.currency !== "SGD";

// What a review starts from. A foreign charge has no S$ amount until
// someone types one (7A): the bank bills it later at its own rate.
export function reviewStart(charge, { categoryId, cardId }) {
  const foreign = isForeign(charge);
  const amount = foreign ? null : Number(charge.amount);
  const shop = (charge.merchant ?? "").trim();
  return {
    amount,
    cardCharged: amount,
    categoryId,
    cardId,
    date: charge.txn_date,
    note: foreign ? `${shop} · ${charge.currency} ${Number(charge.amount).toFixed(2)}` : shop,
  };
}

// A tick approves the row as it stands, so it needs everything a save
// needs. A foreign charge, a new shop or an unmapped card goes through Edit.
export function canTick(start) {
  return start.amount != null && start.categoryId != null && start.cardId != null;
}

// What a row lacks before it can be ticked, in the order Edit asks for it.
export function tickNeeds(start) {
  if (start.amount == null) return "Edit to add the S$ amount";
  if (start.categoryId == null) return "Edit to pick a category";
  if (start.cardId == null) return "Edit to pick a card";
  return null;
}

// A refund off a group bill comes off the household's share in
// proportion: the share was a fraction of the charge, so it stays that
// fraction of what's left. Mirrors apply_refund. Amounts in dollars;
// returns null when the refund takes the whole charge (the entry goes).
export function afterRefund({ amount, card_charged }, refund) {
  const charged = Number(card_charged ?? amount);
  if (refund >= charged) return null;
  const left = charged - refund;
  const share = Math.max(Math.round((Number(amount) * left) / charged * 100) / 100, 0.01);
  const card = card_charged == null ? null : Math.round(left * 100) / 100;
  return { amount: share, card_charged: card === share ? null : card };
}

// Claimed back (8A): one cent as the household's spend, the full charge
// kept on the card, as with the clinic claims logged by hand.
export const CLAIMED_BACK = 0.01;

// Two days with no UOB alert means the reader may have stopped (10A).
// Measured from the newest alert of any kind.
export function readerQuiet(charges, now) {
  let newest = null;
  for (const c of charges) if (!newest || c.emailed_at > newest) newest = c.emailed_at;
  if (!newest) return false;
  return now - Date.parse(newest) > QUIET_WARN_MS;
}
