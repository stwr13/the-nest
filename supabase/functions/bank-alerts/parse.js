// The Nest: bank-alert parser (release 1 of the bank-alert pile).
//
// Turns one alert email, as the Gmail reader sends it, into one row for
// pending_charges. Pure functions, no network: the bank-alerts Edge
// Function imports this, and tests/bank-alerts.test.mjs runs it in Node.
//
// Three outcomes for each email:
//   { row }    : add it to the pile. kind is charge, reversal, refund,
//                or unread (from the bank, but the wording wasn't one we
//                know: kept so a format change shows up, not lost).
//   { skip }   : from the bank, but not a card charge (e.g. a GIRO debit
//                from a bank account). Not added.
//   { reject } : not a well-formed alert from a bank we read. Not added.
//
// The phrasings below are UOB's own alert wording (seen 2026-05 to 2026-12).
// Example values in comments and tests are made up; the repo is public.

// Sender address → bank. Only these senders are read. UOB's domain
// publishes DMARC p=reject, so Gmail refuses mail that fakes it.
export const SENDERS = {
  "unialerts@uobgroup.com": "UOB",
};

const MAX_TEXT = 20000;
const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };

// "Name <a@b.c>" or "a@b.c" → "a@b.c", lower-cased
export function senderAddress(from) {
  const s = String(from ?? "").trim();
  const m = s.match(/<([^<>\s]+@[^<>\s]+)>\s*$/);
  return (m ? m[1] : s).toLowerCase();
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

// Only used when an email has no plain-text part.
export function htmlToText(html) {
  return String(html ?? "")
    .replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<br\s*\/?>|<\/(p|div|tr|li|h[1-6])\s*>/gi, "\n")
    .replace(/<[^>]*>/g, " ")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code) => {
      if (code[0] === "#") {
        const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
        return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : " ";
      }
      return ENTITIES[code.toLowerCase()] ?? whole;
    });
}

// The alert's own words: everything before the bank's legal footer,
// whitespace collapsed. This is what gets read and what gets stored.
// Read in full; only the stored copy is cut to 400 characters.
export function bankLine(text) {
  const body = String(text ?? "").split(/UOB EMAIL DISCLAIMER/i)[0];
  return body.replace(/\s+/g, " ").trim();
}

// The first n characters, counted the way the database counts them. A
// plain slice counts halves of an emoji, can cut one in two, and the
// database refuses the broken half. A half already there (an HTML
// entity like &#xD83D; decodes to one) becomes a plain replacement mark.
export function cut(s, n) {
  return Array.from(String(s ?? "").toWellFormed()).slice(0, n).join("");
}

// "1,234.50" → 1234.5; null unless a positive amount that fits numeric(10,2)
export function toAmount(s) {
  const n = Number(String(s).replace(/,/g, ""));
  return Number.isFinite(n) && n > 0 && n < 1e8 ? Math.round(n * 100) / 100 : null;
}

// y, m, d → "YYYY-MM-DD", or null if no such day (31/02, month 13)
export function toDate(y, m, d) {
  y = Number(y); m = Number(m); d = Number(d);
  if (y < 100) y += 2000;
  const t = new Date(Date.UTC(y, m - 1, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return null;
  return t.toISOString().slice(0, 10);
}

// "6:45", "PM" → "18:45"; 12AM is midnight, 12PM is noon
export function toTime(h, min, ampm) {
  h = Number(h); min = Number(min);
  if (h < 1 || h > 12 || min > 59) return null;
  const pm = String(ampm).toUpperCase() === "PM";
  const hh = (h % 12) + (pm ? 12 : 0);
  return `${String(hh).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

function cleanMerchant(s) {
  const m = cut(String(s).replace(/\s+/g, " ").trim(), 120).trim();
  return m || null;
}

// UOB's card-alert sentences. Each returns the fields, or null if the
// pieces don't add up (bad date, zero amount), which makes it 'unread'.
const UOB = [
  {
    // "A transaction of SGD 12.30 was made with your UOB Card ending 1234
    //  on 03/12/26 at SOME SHOP. If unauthorised, call 24/7 Fraud Hotline now"
    // The first charge on a new card starts "The 1st transaction of".
    re: /(?:A|The 1st) transaction of ([A-Z]{3}) ?([\d,]*\.\d{2}) was made with your UOB Card ending (\d{4}) on (\d{2})\/(\d{2})\/(\d{2}) at (.+?)\.? If unauthorised/i,
    read: (m) => ({
      kind: "charge", currency: m[1], amount: m[2], card_last4: m[3],
      txn_date: toDate(m[6], m[5], m[4]), txn_time: null, merchant: m[7],
    }),
  },
  {
    // "Your accumulated transit transactions of SGD 8.40 has been billed to
    //  your UOB card ending 1234 on 21/07/26." No shop: it's bus/MRT fares.
    re: /Your accumulated transit transactions of ([A-Z]{3}) ?([\d,]*\.\d{2}) has been billed to your UOB card ending (\d{4}) on (\d{2})\/(\d{2})\/(\d{2})/i,
    read: (m) => ({
      kind: "charge", currency: m[1], amount: m[2], card_last4: m[3],
      txn_date: toDate(m[6], m[5], m[4]), txn_time: null, merchant: "Bus/MRT",
    }),
  },
  {
    // "A transaction of 40.00 SGD made with your UOB card ending 1234 on
    //  30 Nov 26, 6:45PM at SOME SHOP has been reversed."
    re: /A transaction of ([\d,]*\.\d{2}) ([A-Z]{3}) made with your UOB card ending (\d{4}) on (\d{1,2}) ([A-Za-z]{3}) (\d{2}), (\d{1,2}):(\d{2}) ?(AM|PM) at (.+?) has been reversed/i,
    read: (m) => ({
      kind: "reversal", currency: m[2], amount: m[1], card_last4: m[3],
      txn_date: toDate(m[6], MONTHS[m[5].toLowerCase()], m[4]),
      txn_time: toTime(m[7], m[8], m[9]), merchant: m[10],
    }),
  },
  {
    // "A refund of CNY20.00 from SOME SHOP has been made to your UOB card
    //  ending 1234 on 23 Nov 2026. The refund will be posted in your next statement."
    re: /A refund of ([A-Z]{3}) ?([\d,]*\.\d{2}) from (.+?) has been made to your UOB card ending (\d{4}) on (\d{1,2}) ([A-Za-z]{3}) (\d{4})/i,
    read: (m) => ({
      kind: "refund", currency: m[1], amount: m[2], card_last4: m[4],
      txn_date: toDate(m[7], MONTHS[m[6].toLowerCase()], m[5]), txn_time: null, merchant: m[3],
    }),
  },
];

// A debit from a UOB bank account, not a card ("... was debited from your
// a/c XXXXXX1234 ..."): GIRO bills, including the card bill itself, which
// would double-count every charge. Left out of the pile.
const UOB_ACCOUNT_DEBIT = /was debited from your a\/c/i;

// line → fields | { skip } | null (unread)
export function readUob(line) {
  if (UOB_ACCOUNT_DEBIT.test(line)) return { skip: "bank-account debit, not a card" };
  for (const p of UOB) {
    const m = line.match(p.re);
    if (!m) continue;
    const f = p.read(m);
    const amount = toAmount(f.amount);
    const merchant = cleanMerchant(f.merchant);
    if (amount === null || !f.txn_date || !merchant || (f.kind === "reversal" && !f.txn_time)) return null;
    return { ...f, currency: f.currency.toUpperCase(), amount, merchant };
  }
  return null;
}

const READERS = { UOB: readUob };

// emailedAt: Gmail's internalDate, milliseconds since 1970, number or string
function toEmailedAt(v) {
  const ms = Number(v);
  if (!Number.isInteger(ms)) return null;
  // not before the Nest existed, not more than a day ahead of now
  if (ms < Date.UTC(2026, 0, 1) || ms > Date.now() + 86400000) return null;
  return new Date(ms).toISOString();
}

// alert = { id, emailedAt, from, subject, text, html }
export function parseAlert(alert) {
  if (!alert || typeof alert !== "object") return { reject: "not an object" };
  const { id, emailedAt, from, subject, text, html } = alert;
  if (typeof id !== "string" || !/^[0-9a-f]{8,32}$/.test(id)) return { reject: "bad id" };
  for (const s of [from, subject, text, html]) {
    if (s !== undefined && s !== null && typeof s !== "string") return { reject: "bad field" };
  }
  if ((text?.length ?? 0) > MAX_TEXT || (html?.length ?? 0) > MAX_TEXT) return { reject: "too long" };
  const bank = SENDERS[senderAddress(from)];
  if (!bank) return { reject: "not a bank we read" };
  const emailed_at = toEmailedAt(emailedAt);
  if (!emailed_at) return { reject: "bad emailedAt" };

  const line = bankLine(text && text.trim() ? text : htmlToText(html))
    || cut(String(subject ?? "").replace(/\s+/g, " ").trim(), 400)
    || "(empty alert)";
  const base = { gmail_id: id, bank, bank_line: cut(line, 400).trim(), emailed_at };
  const read = READERS[bank](line);
  if (read && read.skip) return { skip: read.skip };
  if (!read) {
    return {
      row: { ...base, kind: "unread", card_last4: null, currency: null, amount: null, merchant: null, txn_date: null, txn_time: null },
    };
  }
  return { row: { ...base, ...read } };
}
