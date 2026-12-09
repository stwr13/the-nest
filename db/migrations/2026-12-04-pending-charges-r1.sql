-- The Nest: bank-alert pile, release 1. The pending_charges table.
-- Run once in the Supabase SQL Editor. Additive: no existing table or
-- row changes.
--
-- The bank-alerts Edge Function adds one row per UOB card alert found in
-- Shawn's Gmail (charges, reversals, refunds). Nothing in the app reads
-- it yet: release 2 shows these rows as the pile to confirm.
--
-- Who can do what, on purpose:
--   - signed-in household users: read only (release 2 opens edits)
--   - the Edge Function (service_role): add and read, never change or
--     delete, so whoever holds the alerts secret can only add rows to
--     the pile, and nothing reaches the ledger without a tick in the app
--   - logged-out callers (anon): nothing
--
-- Undo (drops the table and every alert row in it):
--   drop table public.pending_charges;

begin;

create table public.pending_charges (
  id          bigint generated always as identity primary key,
  -- Gmail's message id: one row per email, so re-sending is harmless
  gmail_id    text not null unique check (gmail_id ~ '^[0-9a-f]{8,32}$'),
  bank        text not null check (bank in ('UOB')),
  -- 'unread': an alert from the bank that the reader couldn't make out.
  -- Kept rather than dropped, so a change in the bank's wording shows up
  -- instead of charges going missing.
  kind        text not null check (kind in ('charge', 'reversal', 'refund', 'unread')),
  card_last4  text check (card_last4 ~ '^[0-9]{4}$'),
  currency    text check (currency ~ '^[A-Z]{3}$'),
  amount      numeric(10,2) check (amount > 0),
  merchant    text check (char_length(merchant) between 1 and 120),
  -- the day the bank's line gives; only reversals give a time
  txn_date    date,
  txn_time    time,
  -- the bank's own sentence, shown on top when reviewing a charge
  bank_line   text not null check (char_length(bank_line) between 1 and 400),
  emailed_at  timestamptz not null,
  created_at  timestamptz not null default now(),
  constraint pending_charges_read_fields check (
    kind = 'unread'
    or (card_last4 is not null and currency is not null and amount is not null
        and merchant is not null and txn_date is not null)
  )
);

create index pending_charges_emailed_idx on public.pending_charges (emailed_at desc);

-- Layer 1: table privileges. Start from nothing, whatever the project's
-- defaults, then open exactly what each role needs.
revoke all on public.pending_charges from public, anon, authenticated, service_role;
grant select on public.pending_charges to authenticated;
grant select, insert on public.pending_charges to service_role;
grant usage, select on sequence public.pending_charges_id_seq to service_role;

-- Layer 2: Row Level Security, deny-by-default. One door: household reads.
alter table public.pending_charges enable row level security;

create policy "household reads pending charges"
  on public.pending_charges for select to authenticated
  using (true);

commit;

-- Useful afterwards (run ad hoc, not part of the migration):
--   select kind, count(*) from public.pending_charges group by kind;
--   select emailed_at, kind, card_last4, currency, amount, merchant
--     from public.pending_charges order by emailed_at desc limit 20;
