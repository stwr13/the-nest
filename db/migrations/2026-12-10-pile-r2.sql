-- The Nest: bank-alert pile, release 2. Reviews and the card map.
-- Run once in the Supabase SQL Editor, just before the app push.
-- Additive: no existing table, row or right changes. pending_charges
-- stays as release 1 left it, and the bank-alerts function (service_role)
-- gets nothing new: it still can only add alerts.
--
-- What it adds:
--   - alert_cards: last four digits of each card in an alert → its Nest
--     card, with a second card for foreign currency (the split Visa
--     Signature). Household reads it; rows are added in the SQL Editor.
--     The digits never go in this repo: the rows are in a vault note.
--   - pending_reviews: one row per alert once someone has dealt with it.
--     Household reads and adds; no one edits or deletes a review.
--   - four functions the app calls, each in one transaction:
--       approve_pending_charge  — the entry and its review together, so
--                                 two phones can't log one charge twice
--       settle_reversal         — "Drop it for me": a cancellation that
--                                 matches a charge clears both, and takes
--                                 the entry out if it was approved
--       apply_refund            — a refund takes its S$ off its entry
--       refund_as_money_in      — a refund with no entry is money in
--     settle_reversal and apply_refund run with the owner's rights, because
--     the ledger lets each person change only their own entries, and a
--     cancellation can land on the entry the other person approved. Each
--     checks the alert pair itself before touching an entry, and touches
--     only the entry linked to that charge's review.
--   - every alert already in the table is marked logged_before: those
--     charges were logged by hand during release 1.
--
-- Undo (drops the reviews, the map and the functions; the alerts stay.
-- Entries approved through the pile stay in the ledger as ordinary
-- entries; an entry removed or reduced by a cancellation or refund is
-- not restored):
--   drop function public.approve_pending_charge(bigint, numeric, numeric, bigint, bigint, text, date, text);
--   drop function public.settle_reversal(bigint, bigint);
--   drop function public.apply_refund(bigint, bigint, numeric);
--   drop function public.refund_as_money_in(bigint, numeric, date, text, text);
--   drop table public.pending_reviews;
--   drop table public.alert_cards;

begin;

-- ── the card map ────────────────────────────────────────────────────

create table public.alert_cards (
  bank            text not null check (bank in ('UOB')),
  card_last4      text not null check (card_last4 ~ '^[0-9]{4}$'),
  -- null: no Nest card yet, so the review asks
  card_id         bigint references public.cards (id) on delete set null,
  -- for anything not in SGD; null = the same card
  foreign_card_id bigint references public.cards (id) on delete set null,
  primary key (bank, card_last4)
);

revoke all on public.alert_cards from public, anon, authenticated, service_role;
grant select on public.alert_cards to authenticated;
alter table public.alert_cards enable row level security;
create policy "household reads the card map"
  on public.alert_cards for select to authenticated using (true);

-- ── reviews ─────────────────────────────────────────────────────────

create table public.pending_reviews (
  charge_id   bigint primary key references public.pending_charges (id),
  outcome     text not null check (outcome in (
    'logged_before', -- in the table before the pile went live
    'approved',      -- logged as an entry (expense_id)
    'deleted',       -- taken off the pile by hand
    'dismissed',     -- an unread alert, or a cancellation with no charge
    'cleared',       -- a charge and its cancellation, dropped quietly
    'removed',       -- a cancellation or refund that took an entry out
    'reduced',       -- a refund that took its amount off an entry
    'money_in'       -- a refund logged as money in (inflow_id)
  )),
  expense_id  bigint references public.expenses (id) on delete set null,
  inflow_id   bigint references public.inflows (id) on delete set null,
  -- the alert this one was paired with (a charge and its cancellation)
  partner_id  bigint references public.pending_charges (id),
  -- null only for the logged_before rows this migration writes
  reviewed_by uuid default auth.uid() references auth.users (id),
  reviewed_at timestamptz not null default now()
);

revoke all on public.pending_reviews from public, anon, authenticated, service_role;
grant select, insert on public.pending_reviews to authenticated;
alter table public.pending_reviews enable row level security;
create policy "household reads reviews"
  on public.pending_reviews for select to authenticated using (true);
-- direct adds are only the ones that touch no entry
create policy "household marks alerts dealt with"
  on public.pending_reviews for insert to authenticated
  with check (
    reviewed_by = auth.uid()
    and outcome in ('deleted', 'dismissed')
    and expense_id is null and inflow_id is null and partner_id is null
  );

-- ── approve ─────────────────────────────────────────────────────────

create or replace function public.approve_pending_charge(
  p_charge_id bigint, p_amount numeric, p_card_charged numeric,
  p_category_id bigint, p_card_id bigint, p_paid_by text, p_date date, p_note text
) returns bigint
language plpgsql security invoker set search_path = '' as $$
declare
  c public.pending_charges%rowtype;
  new_expense_id bigint;
begin
  select * into c from public.pending_charges where id = p_charge_id;
  if not found or c.kind <> 'charge' then
    raise exception 'alert % is not a charge', p_charge_id;
  end if;
  if exists (select 1 from public.pending_reviews where charge_id = p_charge_id) then
    raise exception 'already dealt with on the other phone' using errcode = 'unique_violation';
  end if;

  -- expenses' own rules apply: created_by is the caller
  insert into public.expenses (amount, card_charged, category_id, card_id, paid_by, date, note)
  values (p_amount, p_card_charged, p_category_id, p_card_id, p_paid_by, p_date, p_note)
  returning id into new_expense_id;

  -- the primary key stops a second approval racing this one
  insert into public.pending_reviews (charge_id, outcome, expense_id)
  values (p_charge_id, 'approved', new_expense_id);
  return new_expense_id;
end;
$$;

-- ── cancellations ───────────────────────────────────────────────────

-- Returns 'cleared' or 'removed'.
create or replace function public.settle_reversal(p_reversal_id bigint, p_charge_id bigint)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  who uuid := auth.uid();
  r public.pending_charges%rowtype;
  c public.pending_charges%rowtype;
  cr public.pending_reviews%rowtype;
begin
  if who is null then raise exception 'sign in first'; end if;
  select * into r from public.pending_charges where id = p_reversal_id;
  select * into c from public.pending_charges where id = p_charge_id;
  if r.id is null or c.id is null or r.kind <> 'reversal' or c.kind <> 'charge'
     or r.bank <> c.bank or r.card_last4 <> c.card_last4 or r.currency <> c.currency
     or r.amount <> c.amount or upper(btrim(r.merchant)) <> upper(btrim(c.merchant))
     or c.emailed_at > r.emailed_at then
    raise exception 'alerts % and % are not a charge and its cancellation', p_charge_id, p_reversal_id;
  end if;
  if exists (select 1 from public.pending_reviews where charge_id = p_reversal_id)
     or exists (select 1 from public.pending_reviews where partner_id = p_charge_id) then
    raise exception 'already dealt with on the other phone' using errcode = 'unique_violation';
  end if;

  select * into cr from public.pending_reviews where charge_id = p_charge_id for update;
  if cr.charge_id is null then
    insert into public.pending_reviews (charge_id, outcome, partner_id, reviewed_by)
    values (p_charge_id, 'cleared', p_reversal_id, who);
  elsif cr.outcome = 'approved' and cr.expense_id is not null then
    delete from public.expenses where id = cr.expense_id;
    insert into public.pending_reviews (charge_id, outcome, partner_id, reviewed_by)
    values (p_reversal_id, 'removed', p_charge_id, who);
    return 'removed';
  elsif cr.outcome not in ('approved', 'deleted') then
    -- logged_before: its entry was logged by hand and isn't linked
    raise exception 'alert % can''t be settled automatically', p_charge_id;
  end if;

  insert into public.pending_reviews (charge_id, outcome, partner_id, reviewed_by)
  values (p_reversal_id, 'cleared', p_charge_id, who);
  return 'cleared';
end;
$$;

-- ── refunds ─────────────────────────────────────────────────────────

-- p_sgd: the refund in S$ (typed for a foreign refund). A refund as large
-- as the card charge takes the entry out. A smaller one comes off the card
-- charge, and the household's share shrinks in proportion (a group bill's
-- share stays the same fraction of what's left), never below one cent.
-- js/pile.js afterRefund does the same sums and is tested.
-- Returns 'removed' or 'reduced'.
create or replace function public.apply_refund(p_refund_id bigint, p_charge_id bigint, p_sgd numeric)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  who uuid := auth.uid();
  f public.pending_charges%rowtype;
  c public.pending_charges%rowtype;
  cr public.pending_reviews%rowtype;
  e public.expenses%rowtype;
  charged numeric;
  new_amount numeric;
  new_charged numeric;
begin
  if who is null then raise exception 'sign in first'; end if;
  if p_sgd is null or p_sgd <= 0 then raise exception 'the refund needs an amount'; end if;
  select * into f from public.pending_charges where id = p_refund_id;
  select * into c from public.pending_charges where id = p_charge_id;
  if f.id is null or c.id is null or f.kind <> 'refund' or c.kind <> 'charge'
     or f.bank <> c.bank or f.card_last4 <> c.card_last4 or f.currency <> c.currency
     or f.amount > c.amount or upper(btrim(f.merchant)) <> upper(btrim(c.merchant)) then
    raise exception 'alert % is not a refund of %', p_refund_id, p_charge_id;
  end if;
  if exists (select 1 from public.pending_reviews where charge_id = p_refund_id) then
    raise exception 'already dealt with on the other phone' using errcode = 'unique_violation';
  end if;
  select * into cr from public.pending_reviews where charge_id = p_charge_id;
  if cr.outcome is distinct from 'approved' or cr.expense_id is null then
    raise exception 'the charge for this refund has no entry';
  end if;

  select * into e from public.expenses where id = cr.expense_id for update;
  charged := coalesce(e.card_charged, e.amount);
  if p_sgd >= charged then
    delete from public.expenses where id = e.id;
    insert into public.pending_reviews (charge_id, outcome, partner_id, reviewed_by)
    values (p_refund_id, 'removed', p_charge_id, who);
    return 'removed';
  end if;

  new_amount := greatest(round(e.amount * (charged - p_sgd) / charged, 2), 0.01);
  new_charged := case when e.card_charged is null then null else charged - p_sgd end;
  if new_charged = new_amount then new_charged := null; end if;
  update public.expenses set amount = new_amount, card_charged = new_charged where id = e.id;
  insert into public.pending_reviews (charge_id, outcome, expense_id, partner_id, reviewed_by)
  values (p_refund_id, 'reduced', e.id, p_charge_id, who);
  return 'reduced';
end;
$$;

create or replace function public.refund_as_money_in(
  p_refund_id bigint, p_amount numeric, p_date date, p_whose text, p_note text
) returns bigint
language plpgsql security invoker set search_path = '' as $$
declare
  f public.pending_charges%rowtype;
  new_inflow_id bigint;
begin
  select * into f from public.pending_charges where id = p_refund_id;
  if not found or f.kind <> 'refund' then
    raise exception 'alert % is not a refund', p_refund_id;
  end if;
  if exists (select 1 from public.pending_reviews where charge_id = p_refund_id) then
    raise exception 'already dealt with on the other phone' using errcode = 'unique_violation';
  end if;
  -- inflows' own rules apply: created_by is the caller
  insert into public.inflows (amount, date, whose, kind, note)
  values (p_amount, p_date, p_whose, 'other', p_note)
  returning id into new_inflow_id;
  insert into public.pending_reviews (charge_id, outcome, inflow_id)
  values (p_refund_id, 'money_in', new_inflow_id);
  return new_inflow_id;
end;
$$;

-- The invoker functions insert reviews the insert policy above refuses
-- (approved, money_in), so they need their own door: a review that
-- names an entry the caller just made.
create policy "household approves through the pile"
  on public.pending_reviews for insert to authenticated
  with check (
    reviewed_by = auth.uid()
    and partner_id is null
    and (
      (outcome = 'approved' and inflow_id is null and expense_id is not null
        and exists (select 1 from public.expenses x
                    where x.id = expense_id and x.created_by = auth.uid()))
      or (outcome = 'money_in' and expense_id is null and inflow_id is not null
        and exists (select 1 from public.inflows i
                    where i.id = inflow_id and i.created_by = auth.uid()))
    )
  );

revoke all on function public.approve_pending_charge(bigint, numeric, numeric, bigint, bigint, text, date, text) from public, anon;
revoke all on function public.settle_reversal(bigint, bigint) from public, anon;
revoke all on function public.apply_refund(bigint, bigint, numeric) from public, anon;
revoke all on function public.refund_as_money_in(bigint, numeric, date, text, text) from public, anon;
grant execute on function public.approve_pending_charge(bigint, numeric, numeric, bigint, bigint, text, date, text) to authenticated;
grant execute on function public.settle_reversal(bigint, bigint) to authenticated;
grant execute on function public.apply_refund(bigint, bigint, numeric) to authenticated;
grant execute on function public.refund_as_money_in(bigint, numeric, date, text, text) to authenticated;

-- ── go-live: everything already here was logged by hand ─────────────

insert into public.pending_reviews (charge_id, outcome, reviewed_by)
select id, 'logged_before', null from public.pending_charges;

commit;

-- Useful afterwards (run ad hoc, not part of the migration):
--   select outcome, count(*) from public.pending_reviews group by 1;
--   select count(*) from public.pending_charges c
--    where not exists (select 1 from public.pending_reviews r where r.charge_id = c.id);
