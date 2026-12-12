-- The Nest v1.31 — a short label on each card, for Due now rows
-- Run once in the Supabase SQL Editor, BEFORE v1.31 goes live: the new
-- app reads this column on every load. Additive only, safe to re-run.
--
-- Due now shows each item's bold name, then where it's paid from in
-- small brackets: "(UOB GIRO)", a card's nickname. Shawn: "we won't
-- remember the exact number", so labels are short names, never account
-- numbers. A card without a label shows its full name instead.
--
-- Filling the labels is a separate update, run with this and kept in
-- the vault, not here: which cards the household holds is not repo
-- material. New cards start without one; there is no box for it in the
-- app (set by SQL, Shawn's call on 2026-12-12).
--
-- Older app versions never ask for the column, so they carry on
-- unchanged while both phones catch up.
--
-- Undo (put the app back on v1.30 first, because v1.31 asks for the
-- column on every load):
--   alter table public.cards drop column if exists short_label;

begin;

alter table public.cards
  add column if not exists short_label text
  check (short_label is null or char_length(short_label) between 1 and 20);

commit;

-- Check afterwards (run ad hoc):
--   select id, name, short_label from public.cards order by sort_order;
