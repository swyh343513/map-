-- Apply after 04-community. Browser clients never access this table directly.
begin;
create table if not exists cv_private.personal_records (
  uid uuid primary key references public.cv_profiles(id) on delete cascade,
  version integer not null check (version > 0),
  updated timestamptz not null default now(),
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object')
);
revoke all on cv_private.personal_records from public, anon, authenticated;
commit;
