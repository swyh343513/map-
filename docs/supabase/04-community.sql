begin;
-- Deploy together with the same-origin API. Preserve all existing rows.
create schema cv_private;
revoke all on schema cv_private from public,anon,authenticated;
alter table cv_profiles add column suspended boolean not null default false;
alter table cv_photos add column reason text not null default '', add column revision int not null default 0;
alter table cv_reports add column escalation boolean not null default false;
alter table cv_comments add column reply_to uuid references cv_comments(id) on delete set null;
revoke all on cv_photos,cv_profiles,cv_reviewers from public,anon,authenticated;
revoke select(id,nickname,avatar,bio,created_at),insert(nickname,avatar,bio),update(nickname,avatar,bio) on cv_profiles from authenticated;
revoke insert(landmark_id,title,description,image_path,thumb_path,taken_on,tags) on cv_photos from authenticated;
revoke execute on function cv_review_photo(uuid,text),cv_my_object(text) from public,anon,authenticated;
drop policy cv_store on storage.objects;
drop policy cv_own_files on storage.objects;
drop policy cv_visible_files on storage.objects;
set local search_path=cv_private,public;
create table sessions(token text primary key,uid uuid references public.cv_profiles,staff boolean,expires timestamptz);
create table messages(id bigint generated always as identity primary key,uid uuid references public.cv_profiles,body text,photo uuid,seen boolean default false,created timestamptz default now());
create index inbox on messages(uid,id desc);
create table audit(id bigint generated always as identity primary key,actor uuid,target uuid,before_state text,action text,reason text,created timestamptz default now());
create table badges(uid uuid references public.cv_profiles,name text,earned timestamptz default now(),primary key(uid,name));
create table limits(scope text,at_time timestamptz default clock_timestamp());
create index rate_lookup on limits(scope,at_time);
create table jobs(id uuid primary key,uid uuid,hash text,started timestamptz default now(),done boolean default false);
create index job_lookup on jobs(uid,started);
create table cleanup(path text primary key);
create table config(id int primary key,weights jsonb,rules jsonb);
insert into config values(1,'[1,1,1]','[["初识科大","photos",1],["校园记录者","places",5],["校园探索家","places",15],["校园旅行家","places",30],["校园摄影师","likes",100],["人气摄影师","likes",500],["科大光影大师","likes",1000],["夜色收藏家","night",10],["四季见证者","seasons",4],["漫游科大","places",0]]');
create view members as select p.*,case when a.user_id is not null then 'admin' when r.user_id is not null then 'reviewer' else 'user' end as role from public.cv_profiles p left join public.cv_admins a on a.user_id=p.id left join public.cv_reviewers r on r.user_id=p.id;
create view notes as select n.id,n.user_id uid,n.photo_id photo,n.landmark_id place,n.parent_id parent,n.body,n.reply_to,n.created_at time from public.cv_comments n
where not n.hidden and (n.parent_id is null or exists(select 1 from public.cv_comments c where c.id=n.parent_id and not c.hidden))
and (n.photo_id is null or exists(select 1 from public.cv_photos p where p.id=n.photo_id and status='approved'));
create view cards as select p.id,p.user_id uid,p.landmark_id place,p.title,p.description,p.created_at time,p.published_at published,p.featured,p.status,p.revision,p.reason,
coalesce(to_char(p.taken_on,'YYYY-MM-DD'),'') taken,array_to_string(p.tags,' ') tags,
coalesce(substr('冬冬春春春夏夏夏秋秋秋冬',extract(month from p.taken_on)::int,1),substring(array_to_string(p.tags,' ') from '([春夏秋冬])日'),'') season,
u.nickname name,u.avatar,(select count(*)::int from public.cv_photo_likes where photo_id=p.id and user_id<>p.user_id) likes,
(select count(*)::int from notes where photo=p.id) comments
from public.cv_photos p join public.cv_profiles u on u.id=p.user_id;
commit;
