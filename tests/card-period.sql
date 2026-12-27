-- Run against an isolated, migrated test database with a seeded auth user.
-- No changes persist. The temporary table exercises the production trigger.
begin;
create temporary table sample_purchases(
  user_id uuid, card_id uuid, payment_type text default 'card',
  spent_on date, month date, card_period date, deferred boolean default false
);
create trigger test_period before insert or update on sample_purchases
for each row execute function public.set_card_period();
do $$
declare
  owner_id uuid := (select id from auth.users limit 1);
  card uuid;
  example record;
  actual date;
begin
  if owner_id is null then raise exception 'Seed a test user first'; end if;
  insert into public.budget_cards(user_id,name,closing_day) values(owner_id,'Test',24) returning id into card;
  for example in select * from (values
    (24,date '2026-12-24',date '2026-12-01'),
    (24,date '2026-12-25',date '2027-01-01'),
    (31,date '2027-02-28',date '2027-02-01'),
    (31,date '2028-02-29',date '2028-02-01'),
    (1,date '2027-01-02',date '2027-02-01')
  ) as cases(cutoff,purchase,expected) loop
    update public.budget_cards set closing_day=example.cutoff where id=card;
    insert into sample_purchases(user_id,card_id,spent_on)
    values(owner_id,card,example.purchase) returning card_period into actual;
    if actual is distinct from example.expected then raise exception 'Incorrect period for %',example.purchase; end if;
  end loop;
  update public.budget_cards set active=false where id=card;
  update sample_purchases set deferred=true;
  update sample_purchases set deferred=false;
  if not exists(select 1 from sample_purchases where spent_on='2026-12-24' and card_period='2026-12-01')
    then raise exception 'Original period lost'; end if;
end $$;
rollback;
