create table public.photos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  created_at timestamptz not null default now()
);

create table public.cats (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  created_at timestamptz not null default now()
);

alter table public.photos enable row level security;
alter table public.cats enable row level security;
create policy "Anyone can read photos" on public.photos for select to anon, authenticated using (true);
create policy "Anyone can read cats" on public.cats for select to anon, authenticated using (true);
