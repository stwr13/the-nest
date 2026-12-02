import test from "node:test";
import assert from "node:assert/strict";
import { ledgerView, dayTotal, recentDayTotals, capGroups, listedTotal } from "../js/ledger-view.js";
import { summarize, categoryLabel } from "../js/dashboard-math.js";

const e = (id, date, paid_by, category_id = 1) => ({ id, date, paid_by, category_id });
const expenses = [
  e(5, "2026-07-29", "Shawn", 2),
  e(4, "2026-07-29", "Claire", 1),
  e(3, "2026-07-28", "Shawn", 1),
  e(2, "2026-07-26", "Claire", 2),
  e(1, "2026-07-26", "Shawn", 1),
];

test("groups by day, preserving newest-first order", () => {
  const groups = ledgerView(expenses);
  assert.deepEqual(
    groups.map((g) => [g.date, g.items.map((i) => i.id)]),
    [
      ["2026-07-29", [5, 4]],
      ["2026-07-28", [3]],
      ["2026-07-26", [2, 1]],
    ],
  );
});

test("person filter drops the other person's entries and empty days", () => {
  const groups = ledgerView(expenses, "Claire");
  assert.deepEqual(
    groups.map((g) => [g.date, g.items.map((i) => i.id)]),
    [
      ["2026-07-29", [4]],
      ["2026-07-26", [2]],
    ],
  );
});

test("category filter works alone and combined with person", () => {
  // select values arrive as strings — Number() coercion is the contract
  assert.deepEqual(
    ledgerView(expenses, "all", "2").map((g) => [g.date, g.items.map((i) => i.id)]),
    [
      ["2026-07-29", [5]],
      ["2026-07-26", [2]],
    ],
  );
  assert.deepEqual(
    ledgerView(expenses, "Shawn", "1").map((g) => [g.date, g.items.map((i) => i.id)]),
    [
      ["2026-07-28", [3]],
      ["2026-07-26", [1]],
    ],
  );
});

// v1.29: a Money category tap scopes the ledger to one category and one
// month. Sample data only — the repo is public.
const food = { name: "Food", icon: "🍜", excluded_from_totals: false };
const transport = { name: "Transport", icon: "🚌", excluded_from_totals: false };
const insure = { name: "Investment & Insurance", icon: "🛡️", excluded_from_totals: true };
const x = (id, date, paid_by, category_id, amount, categories) => ({
  id, date, paid_by, category_id, amount, categories,
});
const months = [
  x(9, "2026-11-30", "Claire", 1, "84.20", food),
  x(8, "2026-11-30", "Shawn", 2, "3.10", transport),
  x(7, "2026-11-12", "Shawn", 1, "9.90", food),
  x(6, "2026-11-03", "Shawn", 3, "120.00", insure),
  x(5, "2026-11-01", "Claire", 1, "0.10", food),
  x(4, "2026-10-31", "Shawn", 1, "40.00", food),
  x(3, "2026-10-02", "Claire", 3, "120.00", insure),
  x(2, "2026-12-01", "Claire", 1, "15.00", food),
];

test("month scope keeps only that month's entries of the category", () => {
  assert.deepEqual(
    ledgerView(months, "all", "1", "2026-11").map((g) => [g.date, g.items.map((i) => i.id)]),
    [
      ["2026-11-30", [9]],
      ["2026-11-12", [7]],
      ["2026-11-01", [5]],
    ],
    "the month's edges hold: 31 Oct and 1 Dec stay out",
  );
  // no month means the whole ledger, as before v1.29
  assert.equal(ledgerView(months, "all", "1").flatMap((g) => g.items).length, 5);
  // a person still narrows inside the scope
  assert.deepEqual(
    ledgerView(months, "Claire", "1", "2026-11").flatMap((g) => g.items.map((i) => i.id)),
    [9, 5],
  );
});

test("the scope line's total matches the Money row that was tapped", () => {
  const november = new Date(2026, 10, 1);
  const { byCategory, excluded } = summarize(months, november);

  // a counted row: the bar's figure, to the cent (84.20 + 9.90 + 0.10
  // drifts as floats; cents don't)
  const foodTotal = listedTotal(ledgerView(months, "all", "1", "2026-11"));
  assert.equal(foodTotal.cents, byCategory.get(categoryLabel(food)));
  assert.equal(foodTotal.cents, 9420);
  assert.equal(foodTotal.count, 3);

  // the not-counted row lists and sums its entries the same way
  const insureTotal = listedTotal(ledgerView(months, "all", "3", "2026-11"));
  assert.equal(insureTotal.cents, excluded.get(categoryLabel(insure)));
  assert.equal(insureTotal.count, 1);
});

test("listedTotal is zero for an empty list", () => {
  assert.deepEqual(listedTotal([]), { cents: 0, count: 0 });
  assert.deepEqual(listedTotal(ledgerView(months, "Nobody", "1", "2026-11")), { cents: 0, count: 0 });
});

test("empty input yields no groups", () => {
  assert.deepEqual(ledgerView([], "all"), []);
  assert.deepEqual(ledgerView(expenses, "Nobody"), []);
  assert.deepEqual(ledgerView(expenses, "all", "99"), []);
});

test("dayTotal sums counted spending, skips excluded categories", () => {
  const items = [
    { amount: "8.20", categories: { excluded_from_totals: false } },
    { amount: 10, categories: { excluded_from_totals: true } },
    { amount: 1.8, categories: null },
  ];
  assert.equal(dayTotal(items), 10);
});

test("dayTotal is null when nothing counts — header omits the figure", () => {
  assert.equal(dayTotal([]), null);
  assert.equal(dayTotal([{ amount: 50, categories: { excluded_from_totals: true } }]), null);
});

test("recentDayTotals walks calendar days back from the anchor, zero-filling gaps", () => {
  const groups = [
    { date: "2026-08-17", items: [{ amount: 50, categories: null }] },
    { date: "2026-08-15", items: [{ amount: 87.1, categories: null }] },
  ];
  // 08-16 has no group — a quiet day shows as 0, not skipped
  assert.deepEqual(recentDayTotals(groups, "2026-08-17"), [
    { date: "2026-08-16", total: 0 },
    { date: "2026-08-15", total: 87.1 },
  ]);
});

test("recentDayTotals crosses month boundaries and treats excluded-only days as 0", () => {
  const groups = [
    { date: "2026-07-31", items: [{ amount: 20, categories: { excluded_from_totals: true } }] },
  ];
  assert.deepEqual(recentDayTotals(groups, "2026-08-01"), [
    { date: "2026-07-31", total: 0 },
    { date: "2026-07-30", total: 0 },
  ]);
});

test("capGroups caps the ledger by whole days", () => {
  const mk = (date, n) =>
    Array.from({ length: n }, (_, i) => ({
      date, paid_by: "Shawn", category_id: 1, amount: "1.00", id: `${date}-${i}`,
    }));
  const groups = ledgerView([...mk("2026-09-18", 10), ...mk("2026-09-17", 10), ...mk("2026-09-16", 10)]);

  const capped = capGroups(groups, 25);
  assert.equal(capped.shown.length, 2, "two whole days fit under 25; the third would exceed it");
  assert.equal(capped.hiddenEntries, 10);
  assert.equal(capped.hiddenDays, 1);

  const expanded = capGroups(groups, null);
  assert.equal(expanded.shown.length, 3, "null limit means expanded");
  assert.equal(expanded.hiddenEntries, 0);

  // a single day bigger than the cap still renders — today is never
  // the thing hidden by its own size
  const huge = ledgerView(mk("2026-09-18", 40));
  const cappedHuge = capGroups(huge, 25);
  assert.equal(cappedHuge.shown.length, 1);
  assert.equal(cappedHuge.hiddenEntries, 0);

  // days are never split: no part-day totals
  const uneven = ledgerView([...mk("2026-09-18", 20), ...mk("2026-09-17", 20)]);
  const cappedUneven = capGroups(uneven, 25);
  assert.equal(cappedUneven.shown[0].items.length, 20, "whole days only");
  assert.equal(cappedUneven.shown.length, 1);
});
