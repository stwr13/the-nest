// The Nest: Gmail reader for the bank-alert pile (release 1).
//
// Not part of the Edge Function: this file runs in Shawn's own Google
// account, as a Google Apps Script project ("Nest bank-alert reader"),
// with appsscript.json from this folder as its manifest. It lives here
// so the whole pipe is in one folder.
//
// Every 5 minutes it looks for new UOB card alerts in Gmail and posts
// them to the Nest's bank-alerts function, which adds each one to the
// pending_charges table. It only reads mail: it never marks, labels,
// moves, deletes or sends anything (the manifest asks Google for
// read-only Gmail access, so it couldn't if it tried).
//
// Set-up: docs/bank-alerts.md. In short: paste the manifest and this
// file, add the NEST_ALERTS_SECRET script property, run setup() once,
// and allow access when Google asks.
// To stop it: run stop(). Deleting the project also stops it.

const NEST_URL = 'https://jgenasvgeyyigfnkdvxu.supabase.co/functions/v1/bank-alerts';

// One Gmail search per bank. Release 4 adds the other banks here, one at
// a time, each with its own reader in parse.js.
const SEARCHES = [
  'from:unialerts@uobgroup.com {subject:"Transaction Alert" subject:"First transaction" subject:reversed subject:refunded}',
];

const FIRST_RUN_DAYS = 30;     // the first run reaches back this far
const OVERLAP_SECONDS = 3600;  // each run re-asks the last hour, in case Gmail indexed a message late
const BATCH = 50;              // alerts per post; the function takes up to 100
const SEEN_KEEP = 300;         // ids remembered, so the overlap isn't re-sent
const MAX_PER_RUN = 30;        // emails read per run: Gmail caps how fast a script may read
const READ_PAUSE_MS = 300;     // pause between reads, for the same reason
const MAX_TEXT = 20000;        // the function refuses longer bodies

// The trigger calls this. Safe to run by hand too.
function readAlerts() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return; // the previous run is still going
  try {
    const props = PropertiesService.getScriptProperties();
    const secret = props.getProperty('NEST_ALERTS_SECRET');
    if (!secret) throw new Error('NEST_ALERTS_SECRET is missing: Project Settings → Script Properties.');

    const nowSec = Math.floor(Date.now() / 1000);
    const since = Number(props.getProperty('SINCE')) || nowSec - FIRST_RUN_DAYS * 86400;
    const seenList = JSON.parse(props.getProperty('SEEN') || '[]');
    const seen = new Set(seenList);

    const ids = [];
    SEARCHES.forEach(function (search) {
      const q = search + ' after:' + (since - OVERLAP_SECONDS);
      let pageToken = null;
      do {
        const opts = { q: q, maxResults: 100 };
        if (pageToken) opts.pageToken = pageToken;
        const res = Gmail.Users.Messages.list('me', opts);
        (res.messages || []).forEach(function (m) {
          if (!seen.has(m.id) && ids.indexOf(m.id) < 0) ids.push(m.id);
        });
        pageToken = res.nextPageToken || null;
      } while (pageToken);
    });
    if (ids.length === 0) return;

    // Gmail lists newest first. Read the oldest MAX_PER_RUN; the next run
    // carries on from there (the first run's 30-day catch-up hit Gmail's
    // per-minute limit on 2026-12-04 when it read everything at once).
    // With more than one search (release 4), cap per search instead, or
    // one bank's catch-up could move SINCE past another's unread emails.
    const take = ids.slice(-MAX_PER_RUN).reverse();

    // Any error from here on throws: nothing is marked as sent, the next
    // run tries again, and Google emails Shawn if runs keep failing.
    const alerts = take.map(function (id, i) {
      if (i > 0) Utilities.sleep(READ_PAUSE_MS);
      return readMessage_(id);
    });
    alerts.sort(function (a, b) { return Number(a.emailedAt) - Number(b.emailedAt); });
    let rejected = [];
    for (let i = 0; i < alerts.length; i += BATCH) {
      rejected = rejected.concat(post_(alerts.slice(i, i + BATCH), secret));
    }

    const newest = alerts.reduce(function (s, a) {
      return Math.max(s, Math.floor(Number(a.emailedAt) / 1000));
    }, since);
    props.setProperties({
      SINCE: String(newest),
      SEEN: JSON.stringify(seenList.concat(take).slice(-SEEN_KEEP)),
    });

    // Rejected alerts aren't retried (they'd be rejected again), so the
    // place is saved first and then the run fails: Google emails Shawn,
    // and a change in UOB's emails can't leave the pile quietly empty.
    if (rejected.length) {
      throw new Error('The Nest rejected ' + rejected.length + ' alert(s): ' + rejected.join('; ').slice(0, 500));
    }
  } finally {
    lock.releaseLock();
  }
}

function readMessage_(id) {
  const m = Gmail.Users.Messages.get('me', id, { format: 'full' });
  const headers = {};
  (m.payload.headers || []).forEach(function (h) { headers[h.name.toLowerCase()] = h.value; });
  const text = findPart_(m.payload, 'text/plain');
  return {
    id: m.id,
    emailedAt: m.internalDate,
    from: headers['from'] || '',
    subject: headers['subject'] || '',
    text: text.slice(0, MAX_TEXT),
    // only when there's no plain-text part; the function strips the tags
    html: text ? '' : findPart_(m.payload, 'text/html').slice(0, MAX_TEXT),
  };
}

function findPart_(part, mimeType) {
  if (part.mimeType === mimeType && part.body && part.body.data) {
    return decodeBody_(part.body.data);
  }
  const parts = part.parts || [];
  for (let i = 0; i < parts.length; i++) {
    const found = findPart_(parts[i], mimeType);
    if (found) return found;
  }
  return '';
}

// Apps Script's Gmail service returns body data already decoded, as
// bytes, not as the API's base64url text (found on the first live run,
// 2026-12-04: "Could not decode string"). Accept either.
function decodeBody_(data) {
  if (typeof data !== 'string') return Utilities.newBlob(data).getDataAsString('UTF-8');
  try {
    return Utilities.newBlob(Utilities.base64DecodeWebSafe(data)).getDataAsString('UTF-8');
  } catch (e) {
    return Utilities.newBlob(Utilities.base64Decode(data)).getDataAsString('UTF-8');
  }
}

function post_(alerts, secret) {
  const res = UrlFetchApp.fetch(NEST_URL, {
    method: 'post',
    contentType: 'application/json',
    headers: { 'x-nest-secret': secret },
    payload: JSON.stringify({ alerts: alerts }),
    muteHttpExceptions: true,
  });
  const code = res.getResponseCode();
  const text = res.getContentText();
  const body = text.slice(0, 300);
  if (code !== 200) throw new Error('The Nest answered ' + code + ': ' + body);
  console.log('Nest: ' + body); // e.g. {"received":3,"added":3,...}; see Executions
  // → the rejected alerts' reasons; readAlerts fails the run on any
  let answer;
  try {
    answer = JSON.parse(text);
  } catch (e) {
    throw new Error('The Nest answered something unreadable: ' + body);
  }
  return Array.isArray(answer.rejected) ? answer.rejected : [];
}

// Run once by hand: starts the 5-minute timer and does a first read.
function setup() {
  stop();
  ScriptApp.newTrigger('readAlerts').timeBased().everyMinutes(5).create();
  readAlerts();
}

// Run by hand to switch the reader off. Gmail is untouched either way.
function stop() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'readAlerts') ScriptApp.deleteTrigger(t);
  });
}
