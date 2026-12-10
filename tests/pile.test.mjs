import test from "node:test";
import assert from "node:assert/strict";
import {
  pileView,
  merchantKey,
  isHoldProne,
  categoryGuess,
  categoryGuesses,
  tickNeeds,
  afterRefund,
  cardGuess,
  reviewStart,
  canTick,
  readerQuiet,
} from "../js/pile.js";

// sample cards, shops and amounts only — the repo is public
let nextId = 1;
const row = (over = {}) => ({
  id: nextId++,
  bank: "UOB",
  kind: "charge",
  card_last4: "1234",
  currency: "SGD",
  amount: "12.30",
  merchant: "SAMPLE GROCER",
  txn_date: "2026-12-11",
  emailed_at: "2026-12-11T02:00:00+00:00",
  ...over,
});
const NOW = Date.parse("2026-12-11T12:00:00+00:00");
const types = (view) => view.rows.map((r) => `${r.type}:${r.charge.id}`);

test("a new charge shows; a reviewed one doesn't", () => {
  const a = row();
  const b = row({ emailed_at: "2026-12-11T03:00:00+00:00" });
  const view = pileView([a, b], [{ charge_id: a.id, outcome: "approved", expense_id: 9 }], NOW);
  assert.deepEqual(types(view), [`charge:${b.id}`]);
});

test("rows marked logged_before at go-live never show", () => {
  const a = row({ kind: "unread", card_last4: null, amount: null, merchant: null });
  const view = pileView([a], [{ charge_id: a.id, outcome: "logged_before" }], NOW);
  assert.equal(view.rows.length, 0);
});

test("newest first", () => {
  const a = row({ emailed_at: "2026-12-11T01:00:00+00:00" });
  const b = row({ emailed_at: "2026-12-11T05:00:00+00:00" });
  assert.deepEqual(types(pileView([a, b], [], NOW)), [`charge:${b.id}`, `charge:${a.id}`]);
});

test("an exact cancellation clears both quietly", () => {
  const c = row();
  const r = row({ kind: "reversal", emailed_at: "2026-12-11T02:01:00+00:00" });
  const view = pileView([c, r], [], NOW);
  assert.equal(view.rows.length, 0);
  assert.deepEqual(view.settle.map((s) => [s.reversal.id, s.charge.id, s.outcome]), [[r.id, c.id, "cleared"]]);
});

test("shop names match without regard to case or spaces", () => {
  const c = row({ merchant: "Sample Clinic " });
  const r = row({ kind: "reversal", merchant: "SAMPLE CLINIC", emailed_at: "2026-12-11T02:01:00+00:00" });
  assert.equal(pileView([c, r], [], NOW).settle.length, 1);
});

test("a cancellation of an approved charge removes its entry (1A)", () => {
  const c = row();
  const r = row({ kind: "reversal", emailed_at: "2026-12-11T09:00:00+00:00" });
  const view = pileView([c, r], [{ charge_id: c.id, outcome: "approved", expense_id: 7 }], NOW);
  assert.equal(view.settle[0].outcome, "removed");
  assert.equal(view.rows.length, 0);
});

test("a cancellation of a charge deleted from the pile just clears", () => {
  const c = row();
  const r = row({ kind: "reversal", emailed_at: "2026-12-11T09:00:00+00:00" });
  const view = pileView([c, r], [{ charge_id: c.id, outcome: "deleted" }], NOW);
  assert.equal(view.settle[0].outcome, "cleared");
});

test("a cancellation for another amount shows to dismiss (2A)", () => {
  const c = row({ amount: "50.00" });
  const r = row({ kind: "reversal", amount: "20.00", emailed_at: "2026-12-11T09:00:00+00:00" });
  const view = pileView([c, r], [], NOW);
  assert.equal(view.settle.length, 0);
  assert.deepEqual(types(view), [`reversal:${r.id}`, `charge:${c.id}`]);
});

test("a cancellation on another card, currency or shop doesn't pair", () => {
  const c = row();
  for (const over of [{ card_last4: "9999" }, { currency: "USD" }, { merchant: "OTHER SHOP" }]) {
    const r = row({ kind: "reversal", emailed_at: "2026-12-11T09:00:00+00:00", ...over });
    assert.equal(pileView([c, r], [], NOW).settle.length, 0, JSON.stringify(over));
  }
});

test("a cancellation never pairs with a later charge", () => {
  const r = row({ kind: "reversal", emailed_at: "2026-12-11T01:00:00+00:00" });
  const c = row({ emailed_at: "2026-12-11T02:00:00+00:00" });
  const view = pileView([r, c], [], NOW);
  assert.equal(view.settle.length, 0);
});

test("a wrong charge cancelled and charged again: one pair clears, the real one stays", () => {
  const wrong = row({ amount: "30.00", emailed_at: "2026-12-11T02:00:00+00:00" });
  const r = row({ kind: "reversal", amount: "30.00", emailed_at: "2026-12-11T02:01:00+00:00" });
  const right = row({ amount: "3.00", emailed_at: "2026-12-11T02:02:00+00:00" });
  const view = pileView([wrong, r, right], [], NOW);
  assert.deepEqual(view.settle.map((s) => s.charge.id), [wrong.id]);
  assert.deepEqual(types(view), [`charge:${right.id}`]);
});

test("two identical charges and one cancellation: one stays (4A)", () => {
  const a = row({ emailed_at: "2026-12-11T02:00:00+00:00" });
  const b = row({ emailed_at: "2026-12-11T02:03:00+00:00" });
  const r = row({ kind: "reversal", emailed_at: "2026-12-11T02:05:00+00:00" });
  const view = pileView([a, b, r], [], NOW);
  assert.deepEqual(view.settle.map((s) => s.charge.id), [b.id]);
  assert.deepEqual(types(view), [`charge:${a.id}`]);
});

test("a charge already paired can't pair with a second cancellation", () => {
  const c = row();
  const r1 = row({ kind: "reversal", emailed_at: "2026-12-11T02:01:00+00:00" });
  const r2 = row({ kind: "reversal", emailed_at: "2026-12-11T02:02:00+00:00" });
  const reviews = [
    { charge_id: c.id, outcome: "cleared", partner_id: r1.id },
    { charge_id: r1.id, outcome: "cleared", partner_id: c.id },
  ];
  const view = pileView([c, r1, r2], reviews, NOW);
  assert.equal(view.settle.length, 0);
  assert.deepEqual(types(view), [`reversal:${r2.id}`]);
});

test("a cancellation of a charge from before go-live shows (its entry was logged by hand)", () => {
  const c = row();
  const r = row({ kind: "reversal", emailed_at: "2026-12-11T09:00:00+00:00" });
  const view = pileView([c, r], [{ charge_id: c.id, outcome: "logged_before" }], NOW);
  assert.equal(view.settle.length, 0);
  assert.deepEqual(types(view), [`reversal:${r.id}`]);
});

test("tiny checks get no special rule (4A)", () => {
  const c = row({ amount: "1.00", currency: "USD", merchant: "SAMPLE LOUNGE" });
  assert.deepEqual(types(pileView([c], [], NOW)), [`charge:${c.id}`]);
});

test("a hold-prone charge waits a day, then shows (3A)", () => {
  const c = row({ merchant: "SAMPLE EV CHARGING", emailed_at: "2026-12-11T02:00:00+00:00" });
  const early = pileView([c], [], NOW);
  assert.equal(early.rows.length, 0);
  assert.deepEqual(early.later.map((l) => l.id), [c.id]);
  const nextDay = Date.parse("2026-12-12T02:00:01+00:00");
  assert.deepEqual(types(pileView([c], [], nextDay)), [`charge:${c.id}`]);
});

test("a hold released inside the day never shows", () => {
  const c = row({ merchant: "SAMPLE HOTEL", emailed_at: "2026-12-11T02:00:00+00:00" });
  const r = row({ kind: "reversal", merchant: "SAMPLE HOTEL", emailed_at: "2026-12-11T08:00:00+00:00" });
  const view = pileView([c, r], [], NOW);
  assert.equal(view.rows.length + view.later.length, 0);
  assert.equal(view.settle.length, 1);
});

test("hold-prone shops", () => {
  for (const m of ["SAMPLE EV PTE", "SAMPLE CHARGE SG", "ESSO 123", "Shell Sample", "SAMPLE HOTEL"]) {
    assert.ok(isHoldProne(m), m);
  }
  for (const m of ["SAMPLE GROCER", "SEVEN SHELLS CAFE", "SURCHARGE TOWN", null]) {
    assert.ok(!isHoldProne(m), String(m));
  }
});

test("a refund points at its approved charge (5B)", () => {
  const c = row({ amount: "45.00", currency: "CNY", merchant: "WALLET*SAMPLE TEA" });
  const f = row({ kind: "refund", amount: "20.00", currency: "CNY", merchant: "WALLET*SAMPLE TEA", emailed_at: "2026-12-12T02:00:00+00:00" });
  const view = pileView([c, f], [{ charge_id: c.id, outcome: "approved", expense_id: 3 }], NOW);
  assert.deepEqual(types(view), [`refund:${f.id}`]);
  assert.equal(view.rows[0].target.id, c.id);
  assert.equal(view.rows[0].waiting, null);
});

test("a refund whose charge is still in the pile waits for it", () => {
  const c = row({ amount: "45.00" });
  const f = row({ kind: "refund", amount: "20.00", emailed_at: "2026-12-12T02:00:00+00:00" });
  const view = pileView([c, f], [], NOW);
  const refund = view.rows.find((r) => r.type === "refund");
  assert.equal(refund.target, null);
  assert.equal(refund.waiting.id, c.id);
});

test("a refund with no charge to match is money in", () => {
  const f = row({ kind: "refund", amount: "20.00" });
  const view = pileView([f], [], NOW);
  assert.equal(view.rows[0].target, null);
  assert.equal(view.rows[0].waiting, null);
});

test("a refund larger than the charge doesn't match it", () => {
  const c = row({ amount: "10.00" });
  const f = row({ kind: "refund", amount: "20.00", emailed_at: "2026-12-12T02:00:00+00:00" });
  const view = pileView([c, f], [{ charge_id: c.id, outcome: "approved", expense_id: 3 }], NOW);
  assert.equal(view.rows[0].target, null);
});

test("an unread alert shows", () => {
  const u = row({ kind: "unread", card_last4: null, currency: null, amount: null, merchant: null });
  assert.deepEqual(types(pileView([u], [], NOW)), [`unread:${u.id}`]);
});

test("the shop key drops booking and QR codes, keeps real names", () => {
  assert.equal(merchantKey("Grab* A-A2T6HM3G2UT9AV"), merchantKey("Grab* A-B9X8Y7Z6W5"));
  assert.equal(merchantKey("Grab* A-A2T6HM3G2UT9AV"), "GRAB*");
  assert.equal(merchantKey("Alipay*QRCode4035"), "ALIPAY*");
  assert.equal(merchantKey("7-ELEVEN"), "7-ELEVEN");
  assert.equal(merchantKey("SAMPLE GROCER 0123"), "SAMPLE GROCER");
  assert.equal(merchantKey("  sample grocer "), "SAMPLE GROCER");
  assert.equal(merchantKey(null), "");
});

test("category guess: the latest approval for the same shop (9A)", () => {
  const history = [
    { merchant: "Grab* A-AAAA1111", category_id: 1, reviewed_at: "2026-12-11T01:00:00Z" },
    { merchant: "Grab* A-BBBB2222", category_id: 2, reviewed_at: "2026-12-11T05:00:00Z" },
    { merchant: "SAMPLE GROCER", category_id: 3, reviewed_at: "2026-12-11T09:00:00Z" },
  ];
  const guesses = categoryGuesses(history);
  assert.equal(categoryGuess("Grab* A-CCCC3333", guesses), 2);
  assert.equal(categoryGuess("SAMPLE GROCER", guesses), 3);
  assert.equal(categoryGuess("NEW SHOP", guesses), null);
  assert.equal(categoryGuess(null, guesses), null);
});

test("card guess: the map, with the foreign card for other currencies", () => {
  const map = [
    { bank: "UOB", card_last4: "1234", card_id: 13, foreign_card_id: 14 },
    { bank: "UOB", card_last4: "5678", card_id: 12, foreign_card_id: null },
  ];
  assert.equal(cardGuess(row(), map), 13);
  assert.equal(cardGuess(row({ currency: "CNY" }), map), 14);
  assert.equal(cardGuess(row({ card_last4: "5678", currency: "USD" }), map), 12);
  assert.equal(cardGuess(row({ card_last4: "0000" }), map), null);
});

test("review start: SGD fills the amount; foreign leaves it blank with the amount in the note (7A)", () => {
  const sgd = reviewStart(row({ amount: "12.30", merchant: " SAMPLE GROCER " }), { categoryId: 3, cardId: 13 });
  assert.deepEqual(sgd, { amount: 12.3, cardCharged: 12.3, categoryId: 3, cardId: 13, date: "2026-12-11", note: "SAMPLE GROCER" });
  assert.ok(canTick(sgd));
  const cny = reviewStart(row({ currency: "CNY", amount: "45" }), { categoryId: 3, cardId: 14 });
  assert.equal(cny.amount, null);
  assert.equal(cny.note, "SAMPLE GROCER · CNY 45.00");
  assert.ok(!canTick(cny));
  assert.ok(!canTick(reviewStart(row(), { categoryId: null, cardId: 13 })));
  assert.ok(!canTick(reviewStart(row(), { categoryId: 3, cardId: null })));
  assert.equal(tickNeeds(cny), "Edit to add the S$ amount");
  assert.equal(tickNeeds(reviewStart(row(), { categoryId: null, cardId: 13 })), "Edit to pick a category");
  assert.equal(tickNeeds(reviewStart(row(), { categoryId: 3, cardId: null })), "Edit to pick a card");
  assert.equal(tickNeeds(sgd), null);
});

test("the reader is quiet after two days with no alert (10A)", () => {
  const charges = [row({ emailed_at: "2026-12-09T11:00:00+00:00" }), row({ emailed_at: "2026-12-08T11:00:00+00:00" })];
  assert.ok(readerQuiet(charges, Date.parse("2026-12-11T11:00:01+00:00")));
  assert.ok(!readerQuiet(charges, Date.parse("2026-12-11T10:59:59+00:00")));
  assert.ok(!readerQuiet([], NOW));
});

test("a pair the database refused to settle shows, charge and cancellation both", () => {
  const c = row();
  const r = row({ kind: "reversal", emailed_at: "2026-12-11T02:01:00+00:00" });
  const view = pileView([c, r], [], NOW, new Set([r.id]));
  assert.equal(view.settle.length, 0);
  assert.deepEqual(types(view), [`reversal:${r.id}`, `charge:${c.id}`]);
});

test("shop names pair the way Postgres btrim does: spaces only", () => {
  const c = row({ merchant: "SAMPLE CLINIC\u00a0" });
  const r = row({ kind: "reversal", merchant: "SAMPLE CLINIC", emailed_at: "2026-12-11T02:01:00+00:00" });
  assert.equal(pileView([c, r], [], NOW).settle.length, 0);
});

test("a refund whose charge is in its hold wait says so", () => {
  const c = row({ merchant: "SAMPLE HOTEL", amount: "200.00", emailed_at: "2026-12-11T02:00:00+00:00" });
  const f = row({ kind: "refund", merchant: "SAMPLE HOTEL", amount: "50.00", emailed_at: "2026-12-11T03:00:00+00:00" });
  const refund = pileView([c, f], [], NOW).rows.find((r) => r.type === "refund");
  assert.equal(refund.waiting.id, c.id);
  assert.equal(refund.waitingHeld, true);
});

test("a refund never waits on a charge being cleared by its cancellation", () => {
  const c = row({ amount: "40.00" });
  const r = row({ kind: "reversal", amount: "40.00", emailed_at: "2026-12-11T02:01:00+00:00" });
  const f = row({ kind: "refund", amount: "10.00", emailed_at: "2026-12-11T02:02:00+00:00" });
  const refund = pileView([c, r, f], [], NOW).rows.find((x) => x.type === "refund");
  assert.equal(refund.waiting, null);
});

test("a refund off a plain entry comes off the amount", () => {
  assert.deepEqual(afterRefund({ amount: "45.00", card_charged: null }, 20), { amount: 25, card_charged: null });
});

test("a refund off a group bill shrinks the share in proportion", () => {
  // card 100, share 25; 20 back → card 80, share 20
  assert.deepEqual(afterRefund({ amount: "25.00", card_charged: "100.00" }, 20), { amount: 20, card_charged: 80 });
});

test("a refund of the whole charge takes the entry out", () => {
  assert.equal(afterRefund({ amount: "25.00", card_charged: "100.00" }, 100), null);
  assert.equal(afterRefund({ amount: "12.00", card_charged: null }, 12), null);
});

test("a refund never leaves less than a cent", () => {
  assert.deepEqual(afterRefund({ amount: "0.01", card_charged: "50.00" }, 49), { amount: 0.01, card_charged: 1 });
});
