-- 科大光影 02 · 仅为当前登录账号开放个人资料
-- 首次登录由应用插入昵称，用户 ID 由 Supabase 提供。
-- 不修改 auth.users、旧表、照片、存储或管理员表。
begin;

alter table public.cv_profiles enable row level security;
alter table public.cv_profiles alter column id set default auth.uid();

grant select (id,nickname,avatar,bio,created_at)
  on public.cv_profiles to authenticated;
grant insert (nickname,avatar,bio), update (nickname,avatar,bio)
  on public.cv_profiles to authenticated;

create policy cv_self_read on public.cv_profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy cv_self_create on public.cv_profiles
  for insert to authenticated
  with check (id = (select auth.uid()));

create policy cv_self_edit on public.cv_profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

commit;

select
 (select count(*) from pg_policies
  where schemaname='public' and tablename='cv_profiles'
  and policyname in ('cv_self_read','cv_self_create','cv_self_edit')) as profile_policies,
 has_column_privilege('authenticated','public.cv_profiles','nickname','UPDATE') as edit_nickname,
 has_column_privilege('authenticated','public.cv_profiles','id','UPDATE') as edit_id,
 has_column_privilege('authenticated','public.cv_admins','user_id','INSERT') as add_admin;
