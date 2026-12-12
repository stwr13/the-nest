# CLAUDE.md — The Nest: Build Standards

> Read this every session. These are standing rules for every feature built in this repo. They are not suggestions.

## Stack (non-negotiable)

- Vanilla HTML/CSS/JS only. No frameworks, no build tools, no npm dependencies in the shipped app.
- Supabase for auth and database (Postgres).
- GitHub Pages for hosting (public repo).

## Security standards — apply to every feature

- Row Level Security (RLS) on every table, deny-by-default. No table ships without a policy.
- Every new database function revokes execute from `public, anon`, grants it to `authenticated` only, and sets `search_path`. Postgres opens new functions to everyone by default (found 2026-11-10).
- Signups disabled in Supabase after the two household accounts exist.
- No secrets in client code, ever. The Supabase anon key is the only key that ships in the browser — it is designed to be public and is safe only because of RLS.
- No personal identifiers in the repo or client code — no email addresses, phone numbers, or real ledger data. The repo is public and GitHub Pages serves every client file to anyone; RLS protects rows, not facts printed in source. Personal data lives only in Supabase (auth metadata or RLS-protected tables). First names are the accepted exception.
- **The rule above binds the narrative docs too** (SPEC.md, JOURNEY.md, IDEAS.md — added 2026-08-02 after the security audit found real amounts in all three). Describe entries without their figures: "the tithe", "the largest single entry" — never the S$ amount. Git history is not scrubbed retroactively; the discipline is forward-looking.
- Any future AI feature calls a Supabase Edge Function; the browser never talks to an AI API directly and never holds an AI key.

## Interface standards

- Mobile-first. iPhone is the reference device (Shawn uses Chrome, which is WebKit on iOS — Safari rules apply identically); desktop is secondary.
- Installable PWA (manifest + service worker). Install path is the share-sheet → Add to Home Screen, from Safari or Chrome.
- Palette: green × pastel-pink blend — one household aesthetic for two people with different taste.
- Fail gracefully: when offline or a request fails, show a visible message ("No connection — entry not saved"). Never fail silently.
- Confirm success, don't just state it: a saved entry gives a brief pulse on the row it landed in. The other half of "fail gracefully".
- Motion follows frequency: the more often something is used, the less it animates. Logging an expense stays instant; movement is for rare moments only.
- Three choices or fewer per step. The main action is big and within thumb reach. Every tap responds in under 400 ms.
- One focus at a time: when a sheet, pop-up or review card is open, dim the rest of the screen.
- Respect iOS Reduce Motion: with it on, a pulse becomes a plain colour change.

## Process standards

- Ship small; verify each feature on the phone before starting the next.
- Every session ends with working, deployed code. No half-built states on `main`.
- The spec (`SPEC.md`) is the scope contract. Anything not in it waits for the next version — usage, not imagination, earns the next decision.
- Every shipped step gets a dated JOURNEY.md entry (what shipped, what was decided, why) and, where practical, a snapshot in `docs/snapshots/`. Snapshots use sample data only — never real ledger amounts; the repo is public.
