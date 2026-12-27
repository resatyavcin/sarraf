begin;
create table public.budget_cards (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 name text not null check (length(btrim(name)) between 1 and 60),
 closing_day smallint not null check (closing_day between 1 and 31),
 active boolean not null default true,
 unique(user_id,id)
);
alter table public.budget_cards enable row level security;
revoke all on public.budget_cards from anon, authenticated;
grant select, insert, update(name,closing_day,active) on public.budget_cards to authenticated;
create policy "budget members" on public.budget_cards for all to authenticated
 using (user_id = (select auth.uid()) or exists (
 select 1 from public.viewers v where v.host_id = budget_cards.user_id
 and v.viewer_email = lower(coalesce((select auth.jwt())->>'email',''))));

alter table public.budget_entries
 add column card_id uuid,
 add column payment_type text,
 add column card_period date,
 add column deferred boolean not null default false,
 add constraint budget_card_owner foreign key(user_id,card_id) references public.budget_cards(user_id,id),
 add constraint valid_payment check (
 (payment_type is not distinct from 'card' and card_id is not null and card_period is not null)
 or ((payment_type is null or payment_type in ('cash','transfer')) and card_id is null and card_period is null and not deferred));
create index budget_entry_cards on public.budget_entries(user_id,card_id) where card_id is not null;

-- Keep the original closing month for undo, even after a change of bank terms.
create function public.set_card_period() returns trigger language plpgsql set search_path = '' as $$
declare cutoff integer;
begin
 -- Earlier clients omit payment_type on insert. Never clear an assigned payment by accident.
 if tg_op='UPDATE' and new.payment_type is null and old.payment_type is not null then
   raise exception 'Payment type required';
 end if;
 if new.card_id is null then
   new.card_period := null;
 elsif tg_op = 'UPDATE' and new.card_id = old.card_id and new.spent_on is not distinct from old.spent_on then
   new.card_period := old.card_period;
 else
   select closing_day into cutoff from public.budget_cards where id=new.card_id and user_id=new.user_id
    and (active or (tg_op='UPDATE' and old.card_id=new.card_id));
   if cutoff is null then raise exception 'Invalid card'; end if;
   if new.spent_on is null then
     -- Undated statements store the preceding opening month.
     if tg_op <> 'UPDATE' or old.spent_on is not null or new.month <> old.month then
       raise exception 'Missing purchase date';
     end if;
     new.card_period := new.month + interval '1 month';
     return new;
   end if;
   new.card_period := date_trunc('month',new.spent_on::timestamp)::date;
   -- A valid date can never exceed the last day of a shorter month.
   if extract(day from new.spent_on)>cutoff then new.card_period := new.card_period + interval '1 month'; end if;
 end if;
 return new;
end $$;
create trigger set_card_period before insert or update on public.budget_entries
 for each row execute function public.set_card_period();
commit;
