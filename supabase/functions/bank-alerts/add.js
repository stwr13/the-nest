// The Nest: bank-alerts. Adding the parsed rows to pending_charges.
//
// Plain JavaScript with no imports, so node's test runner can check it
// (tests/bank-alerts.test.mjs). index.ts passes in the database insert.
//
// The insert is all-or-nothing, so one row the database refuses would
// hold back every alert after it, run after run. When a batch is
// refused, each row is tried on its own: the good ones go in and only
// the bad ones are reported.

// Postgres error classes that belong to one row, not to the database:
// 22 is bad data (text too long, a broken character), 23 is a broken
// rule (a check, a missing field, a duplicate).
const rowFault = (error) => /^2[23]/.test(String(error?.code ?? ""));
const DUPLICATE = "23505";

// rows: the new rows. insert(list) resolves to { error }.
// → { added: [rows], refused: [{ gmail_id, code }] }
// Throws when the fault isn't a row's (the database down, a bad key):
// the reader keeps its place and tries again on its next run.
export async function addRows(rows, insert) {
  if (rows.length === 0) return { added: [], refused: [] };
  const { error } = await insert(rows);
  if (!error) return { added: rows, refused: [] };
  if (!rowFault(error)) throw new Error(error.message || "insert failed");

  const added = [];
  const refused = [];
  for (const row of rows) {
    const { error: e } = await insert([row]);
    if (!e) added.push(row);
    // added a moment ago by an overlapping run: already in, nothing lost
    else if (e.code === DUPLICATE) continue;
    else if (rowFault(e)) refused.push({ gmail_id: row.gmail_id, code: e.code });
    else throw new Error(e.message || "insert failed");
  }
  return { added, refused };
}
