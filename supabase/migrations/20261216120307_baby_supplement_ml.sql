-- Keep historical gram amounts intact; volume is recorded independently.
alter table public.baby_entries
  add column supplement_ml numeric(6,1) check (supplement_ml between 0 and 10000);
alter table public.baby_entries drop constraint baby_entries_check;
alter table public.baby_entries add constraint baby_entries_has_measurement
  check (left_minutes is not null or right_minutes is not null or supplement_ml is not null or supplement_grams is not null or pee is not null or poop is not null);
grant update (supplement_ml) on public.baby_entries to authenticated;
comment on column public.baby_entries.supplement_ml is 'Supplement volume in millilitres. Historical grams are not converted.';
