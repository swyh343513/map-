begin;
create table public.cv_reviewers(user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.cv_reviewers enable row level security;
revoke all on public.cv_reviewers from public,anon,authenticated;
grant select on public.cv_reviewers to authenticated;
create policy cv_role_self on public.cv_reviewers for select to authenticated using(user_id=(select auth.uid()));
grant select on public.cv_photos to authenticated,anon;
create policy cv_published on public.cv_photos for select to anon,authenticated using(status='approved');
create policy cv_personal on public.cv_photos for select to authenticated using(user_id=(select auth.uid()) or exists(select 1 from public.cv_reviewers));
alter table public.cv_photos alter column user_id set default auth.uid();
grant insert(landmark_id,title,description,image_path,thumb_path,taken_on,tags) on public.cv_photos to authenticated;
create function public.cv_my_object(path text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from storage.objects where bucket_id='cv-photos' and name=path and owner_id=auth.uid()::text)
$$;
revoke all on function public.cv_my_object(text) from public,anon,authenticated;
grant execute on function public.cv_my_object(text) to authenticated;
create policy cv_submit on public.cv_photos for insert to authenticated with check(
 user_id=auth.uid() and status='pending' and not featured and published_at is null
 and image_path ~ ('^'||auth.uid()::text||'/[a-f0-9-]{36}/full[.](jpg|png|webp)$')
 and thumb_path=split_part(image_path,'/',1)||'/'||split_part(image_path,'/',2)||'/thumb.webp'
 and public.cv_my_object(image_path) and public.cv_my_object(thumb_path));
create policy cv_store on storage.objects for insert to authenticated with check(
 bucket_id='cv-photos' and name ~ ('^'||auth.uid()::text||'/[a-f0-9-]{36}/(full[.](jpg|png|webp)|thumb[.]webp)$'));
create policy cv_own_files on storage.objects for select to authenticated using(
 bucket_id='cv-photos' and owner_id=auth.uid()::text);
create policy cv_visible_files on storage.objects for select to anon,authenticated using(
 bucket_id='cv-photos' and exists(select 1 from public.cv_photos p where storage.objects.name in(p.image_path,p.thumb_path)));
create function public.cv_review_photo(photo uuid,decision text) returns text language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from public.cv_reviewers where user_id=auth.uid()) then raise insufficient_privilege; end if;
 if decision is null or decision not in ('approved','rejected','hidden') then raise exception 'invalid decision'; end if;
 update public.cv_photos set status=decision,published_at=case when decision='approved' then coalesce(published_at,now()) else published_at end where id=photo;
 if not found then raise exception 'unknown photo'; end if;
 return decision;
end $$;
revoke all on function public.cv_review_photo(uuid,text) from public,anon,authenticated;
grant execute on function public.cv_review_photo(uuid,text) to authenticated;

commit;
