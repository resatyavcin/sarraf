create table public.baby_entries (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  occurred_at timestamptz not null,
  left_minutes numeric(5,1) check (left_minutes between 0 and 1440),
  right_minutes numeric(5,1) check (right_minutes between 0 and 1440),
  supplement_grams numeric(6,1) check (supplement_grams between 0 and 10000),
  pee text check (pee in ('none','little','normal','much')),
  poop text check (poop in ('none','little','normal','much')),
  note text not null default '' check (length(note) <= 1000),
  revision integer not null default 1 check (revision > 0),
  updated_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (left_minutes is not null or right_minutes is not null or supplement_grams is not null or pee is not null or poop is not null)
);
create index baby_entries_owner_date on public.baby_entries(user_id, occurred_at desc, id);
alter table public.baby_entries enable row level security;
create policy "baby read own or shared" on public.baby_entries for select to authenticated
using ((select auth.uid()) = user_id or exists (
 select 1 from public.viewers v where v.host_id = baby_entries.user_id
 and v.viewer_email = lower(coalesce((select auth.jwt())->>'email',''))
));
create policy "baby insert own or shared" on public.baby_entries for insert to authenticated
with check (updated_by = (select auth.uid()) and ((select auth.uid()) = user_id or exists (
 select 1 from public.viewers v where v.host_id = baby_entries.user_id
 and v.viewer_email = lower(coalesce((select auth.jwt())->>'email',''))
)));
create policy "baby update own or shared" on public.baby_entries for update to authenticated
using ((select auth.uid()) = user_id or exists (
 select 1 from public.viewers v where v.host_id = baby_entries.user_id
 and v.viewer_email = lower(coalesce((select auth.jwt())->>'email',''))
))
with check (updated_by = (select auth.uid()) and ((select auth.uid()) = user_id or exists (
 select 1 from public.viewers v where v.host_id = baby_entries.user_id
 and v.viewer_email = lower(coalesce((select auth.jwt())->>'email',''))
)));
revoke all on public.baby_entries from anon, authenticated;
grant select, insert on public.baby_entries to authenticated;
grant update (occurred_at,left_minutes,right_minutes,supplement_grams,pee,poop,note,revision,updated_by,updated_at) on public.baby_entries to authenticated;
