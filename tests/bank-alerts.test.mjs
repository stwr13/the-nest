import test from "node:test";
import assert from "node:assert/strict";
import {
  parseAlert, readUob, senderAddress, htmlToText, bankLine, toAmount, toDate, toTime, cut,
} from "../supabase/functions/bank-alerts/parse.js";
import { addRows } from "../supabase/functions/bank-alerts/add.js";

// UOB's real phrasing, made-up values (public repo: no real cards,
// amounts or shops).
const FOOTER = "\n\nUOB EMAIL DISCLAIMER: Any person receiving this email shall treat this email as confidential.";
const CHARGE = "A transaction of SGD 12.30 was made with your UOB Card ending 1234 on 03/12/26 at SAMPLE GROCER-EAST V. If unauthorised, call 24/7 Fraud Hotline now            " + FOOTER;
const FIRST = "The 1st transaction of SGD 6.80 was made with your UOB Card ending 5678 on 03/11/26 at SAMPLE BURGER'S (FC2). If unauthorised, call 24/7 Fraud Hotline now" + FOOTER;
const FOREIGN = "A transaction of CNY 1,267.80 was made with your UOB Card ending 1234 on 27/11/26 at ALP*sampleshop. If unauthorised, call 24/7 Fraud Hotline now" + FOOTER;
const TRANSIT = "Your accumulated transit transactions of SGD 8.40 has been billed to your UOB card ending 1234 on 21/07/26." + FOOTER;
const REVERSAL = "A transaction of 40.00 SGD made with your UOB card ending 1234 on 30 Nov 26, 6:45PM at SAMPLE CLINIC has been reversed." + FOOTER;
const REFUND = "A refund of CNY20.00 from Alipay*SAMPLE TAXI has been made to your UOB card ending 9012 on 28 Nov 2026. The refund will be posted in your next statement." + FOOTER;
const GIRO = "A transaction of SGD100.00 was debited from your a/c XXXXXX0000 at 09:32PM 19-Nov-2026, SGT. Ref: Inward DR - GIRO, SAMPLE PAYEE. If unauthorised, call UOB Customer Service." + FOOTER;

const EMAILED = Date.UTC(2026, 11, 3, 14, 53, 55);
const alert = (text, extra = {}) => ({
  id: "1a23c65d88a96198", emailedAt: String(EMAILED),
  from: "unialerts@uobgroup.com", subject: "UOB - Transaction Alert", text, ...extra,
});

test("a card charge becomes a pending charge row", () => {
  const { row } = parseAlert(alert(CHARGE));
  assert.deepEqual(row, {
    gmail_id: "1a23c65d88a96198", bank: "UOB", emailed_at: "2026-12-03T14:53:55.000Z",
    bank_line: "A transaction of SGD 12.30 was made with your UOB Card ending 1234 on 03/12/26 at SAMPLE GROCER-EAST V. If unauthorised, call 24/7 Fraud Hotline now",
    kind: "charge", currency: "SGD", amount: 12.3, card_last4: "1234",
    txn_date: "2026-12-03", txn_time: null, merchant: "SAMPLE GROCER-EAST V",
  });
});

test("first charge on a new card, foreign currency with a thousands comma", () => {
  const first = readUob(bankLine(FIRST));
  assert.equal(first.kind, "charge");
  assert.equal(first.merchant, "SAMPLE BURGER'S (FC2)");
  assert.equal(first.card_last4, "5678");
  assert.equal(first.txn_date, "2026-11-03");

  const fx = readUob(bankLine(FOREIGN));
  assert.equal(fx.currency, "CNY");
  assert.equal(fx.amount, 1267.8);
  assert.equal(fx.merchant, "ALP*sampleshop");
});

test("bus/MRT fares billed as one charge, with no shop named", () => {
  const t = readUob(bankLine(TRANSIT));
  assert.deepEqual(
    { kind: t.kind, amount: t.amount, merchant: t.merchant, txn_date: t.txn_date },
    { kind: "charge", amount: 8.4, merchant: "Bus/MRT", txn_date: "2026-07-21" },
  );
});

test("a reversal keeps its time; a refund names the shop before the card", () => {
  const r = readUob(bankLine(REVERSAL));
  assert.deepEqual(
    { kind: r.kind, currency: r.currency, amount: r.amount, txn_date: r.txn_date, txn_time: r.txn_time, merchant: r.merchant },
    { kind: "reversal", currency: "SGD", amount: 40, txn_date: "2026-11-30", txn_time: "18:45", merchant: "SAMPLE CLINIC" },
  );
  const f = readUob(bankLine(REFUND));
  assert.deepEqual(
    { kind: f.kind, currency: f.currency, amount: f.amount, card: f.card_last4, txn_date: f.txn_date, merchant: f.merchant },
    { kind: "refund", currency: "CNY", amount: 20, card: "9012", txn_date: "2026-11-28", merchant: "Alipay*SAMPLE TAXI" },
  );
});

test("amounts under 1 dollar have no leading 0 in UOB's wording", () => {
  // found live 2026-12-05: "SGD .80" landed as unread
  const c = readUob(bankLine(CHARGE.replace("SGD 12.30", "SGD .80")));
  assert.equal(c.kind, "charge");
  assert.equal(c.amount, 0.8);
  const r = readUob(bankLine(REVERSAL.replace("40.00 SGD", ".50 SGD")));
  assert.equal(r.kind, "reversal");
  assert.equal(r.amount, 0.5);
  assert.equal(readUob(bankLine(CHARGE.replace("SGD 12.30", "SGD .00"))), null); // zero is still unread
});

test("a GIRO debit from a bank account is skipped, not piled", () => {
  assert.deepEqual(parseAlert(alert(GIRO, { subject: "UOB Transaction Alert" })), { skip: "bank-account debit, not a card" });
});

test("wording the reader doesn't know is kept as unread, never dropped", () => {
  const { row } = parseAlert(alert("Your card was used for something new at SAMPLE PLACE." + FOOTER));
  assert.equal(row.kind, "unread");
  assert.equal(row.bank_line, "Your card was used for something new at SAMPLE PLACE.");
  assert.equal(row.amount, null);
  assert.equal(row.card_last4, null);
});

test("pieces that don't add up make it unread: no such day, zero amount", () => {
  assert.equal(readUob(bankLine(CHARGE.replace("03/12/26", "31/02/26"))), null);
  assert.equal(readUob(bankLine(CHARGE.replace("12.30", "0.00"))), null);
  assert.equal(parseAlert(alert(CHARGE.replace("03/12/26", "31/02/26"))).row.kind, "unread");
});

test("a long preamble doesn't stop the sentence being read; the stored line is capped", () => {
  const { row } = parseAlert(alert("Dear customer, ".repeat(40) + CHARGE));
  assert.equal(row.kind, "charge");
  assert.equal(row.merchant, "SAMPLE GROCER-EAST V");
  assert.equal(row.bank_line.length, 400);
});

test("an email with only an HTML part is read the same way", () => {
  const html = "<html><head><style>p{color:red}</style></head><body><p>A transaction of SGD 12.30 was made with your UOB Card ending 1234 on 03/12/26 at SAMPLE BURGER&#39;S &amp; CO. If unauthorised, call 24/7 Fraud Hotline now</p><p>UOB EMAIL DISCLAIMER: blah</p></body></html>";
  const { row } = parseAlert(alert("", { html }));
  assert.equal(row.kind, "charge");
  assert.equal(row.merchant, "SAMPLE BURGER'S & CO");
});

test("only the bank's own sender is read; malformed input is rejected", () => {
  assert.equal(parseAlert(alert(CHARGE, { from: "UOB <unialerts@uobgroup.com.evil.example>" })).reject, "not a bank we read");
  assert.equal(parseAlert(alert(CHARGE, { from: "someone@example.com" })).reject, "not a bank we read");
  assert.ok(parseAlert(alert(CHARGE, { from: "UOB Alerts <UniAlerts@UOBgroup.com>" })).row);
  assert.equal(parseAlert(alert(CHARGE, { id: "x'; drop table" })).reject, "bad id");
  assert.equal(parseAlert(alert(CHARGE, { emailedAt: "soon" })).reject, "bad emailedAt");
  assert.equal(parseAlert(alert(CHARGE, { emailedAt: String(Date.now() + 3 * 86400000) })).reject, "bad emailedAt");
  assert.equal(parseAlert(alert(CHARGE, { text: 42 })).reject, "bad field");
  assert.equal(parseAlert(alert("x".repeat(20001))).reject, "too long");
  assert.equal(parseAlert(null).reject, "not an object");
});

test("helpers", () => {
  assert.equal(senderAddress("UOB <A@B.COM>"), "a@b.com");
  assert.equal(senderAddress(" a@b.com "), "a@b.com");
  assert.equal(toAmount("1,234.50"), 1234.5);
  assert.equal(toAmount("0.00"), null);
  assert.equal(toAmount("100000000.00"), null);
  assert.equal(toDate(26, 2, 29), null);
  assert.equal(toDate(2028, 2, 29), "2028-02-29");
  assert.equal(toTime(12, 5, "AM"), "00:05");
  assert.equal(toTime(12, 30, "PM"), "12:30");
  assert.equal(toTime(13, 0, "PM"), null);
  assert.equal(htmlToText("a&nbsp;b&#x41;<br>c&bogus;"), "a bA\nc&bogus;");
});

test("stored text is cut by whole characters, never through an emoji", () => {
  assert.equal(cut("ab😀cd", 3), "ab😀");
  assert.equal(cut("abc", 10), "abc");
  assert.equal(cut(null, 3), "");
  // a shop name whose 120th character is an emoji: a plain slice would
  // keep half of it, and the database refuses the broken half
  const shop = "S".repeat(119) + "😀" + "TAIL";
  const { row } = parseAlert(alert(CHARGE.replace("SAMPLE GROCER-EAST V", shop)));
  assert.equal(row.merchant, "S".repeat(119) + "😀");
  assert.equal(Array.from(row.merchant).length, 120);
  assert.ok(row.merchant.isWellFormed()); // no half-emoji left behind
  assert.ok(!("S".repeat(119) + "😀").slice(0, 120).isWellFormed()); // what a plain slice did
  assert.ok(Array.from(row.bank_line).length <= 400);
  const long = parseAlert(alert("😀".repeat(500) + FOOTER)).row;
  assert.equal(long.kind, "unread");
  assert.equal(long.bank_line, "😀".repeat(400));
});

// a stand-in for the database insert: refuses rows by gmail_id
const fakeInsert = (refuse = {}, calls = []) => async (list) => {
  calls.push(list.map((r) => r.gmail_id));
  const bad = list.find((r) => refuse[r.gmail_id]);
  return bad ? { error: { code: refuse[bad.gmail_id], message: "refused" } } : { error: null };
};
const rowsFor = (...ids) => ids.map((gmail_id) => ({ gmail_id, kind: "charge" }));

test("a clean batch goes in with one insert", async () => {
  const calls = [];
  const r = await addRows(rowsFor("a1", "a2"), fakeInsert({}, calls));
  assert.deepEqual(r.added.map((x) => x.gmail_id), ["a1", "a2"]);
  assert.deepEqual(r.refused, []);
  assert.equal(calls.length, 1);
  assert.deepEqual(await addRows([], fakeInsert()), { added: [], refused: [] });
});

test("one refused row no longer holds back the rest", async () => {
  const r = await addRows(rowsFor("a1", "bad", "a3"), fakeInsert({ bad: "23514" }));
  assert.deepEqual(r.added.map((x) => x.gmail_id), ["a1", "a3"]);
  assert.deepEqual(r.refused, [{ gmail_id: "bad", code: "23514" }]);
  const broken = await addRows(rowsFor("a1", "bad"), fakeInsert({ bad: "22P05" }));
  assert.deepEqual(broken.refused, [{ gmail_id: "bad", code: "22P05" }]);
});

test("a row added a moment ago counts as already in, not refused", async () => {
  const r = await addRows(rowsFor("a1", "dup"), fakeInsert({ dup: "23505" }));
  assert.deepEqual(r.added.map((x) => x.gmail_id), ["a1"]);
  assert.deepEqual(r.refused, []);
});

test("a fault that isn't a row's throws, so the reader retries later", async () => {
  await assert.rejects(addRows(rowsFor("a1"), async () => ({ error: { code: "", message: "fetch failed" } })), /fetch failed/);
  await assert.rejects(addRows(rowsFor("a1"), async () => ({ error: { code: "42501", message: "permission denied" } })), /permission denied/);
  // the database goes down partway through the row-by-row retry
  let n = 0;
  const flaky = async () => (++n === 1 ? { error: { code: "23514", message: "check" } } : { error: { code: "08006", message: "connection lost" } });
  await assert.rejects(addRows(rowsFor("a1", "a2"), flaky), /connection lost/);
});
