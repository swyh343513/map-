begin;
-- Keep older, unnamed submissions in the general gallery only.
alter table public.cv_photos add column if not exists cat_name text
  check (cat_name is null or length(trim(cat_name)) between 1 and 20);
set local search_path=cv_private,public;
create or replace view cards as select p.id,p.user_id uid,p.landmark_id place,p.title,p.description,p.created_at time,p.published_at published,p.featured,p.status,p.revision,p.reason,
coalesce(to_char(p.taken_on,'YYYY-MM-DD'),'') taken,array_to_string(p.tags,' ') tags,
coalesce(substr('冬冬春春春夏夏夏秋秋秋冬',extract(month from p.taken_on)::int,1),substring(array_to_string(p.tags,' ') from '([春夏秋冬])日'),'') season,
u.nickname name,u.avatar,(select count(*)::int from public.cv_photo_likes where photo_id=p.id and user_id<>p.user_id) likes,
(select count(*)::int from notes where photo=p.id) comments,p.cat_name as "catName"
from public.cv_photos p join public.cv_profiles u on u.id=p.user_id;
commit;
