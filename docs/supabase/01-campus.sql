-- 科大光影 01 · 首次初始化。仅新增 cv_ 表与地标，不修改 photos、cats 或 Storage。
begin;
create table public.cv_landmarks(
 id text primary key, name text not null, category text not null
);
create table public.cv_profiles(
 id uuid primary key, nickname text not null check(length(trim(nickname)) between 1 and 30),
 avatar text not null default '🌱', bio text not null default '' check(length(bio)<=160),
 created_at timestamptz not null default now()
);
create table public.cv_admins(
 user_id uuid primary key references public.cv_profiles(id) on delete cascade
);
create table public.cv_photos(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.cv_profiles(id),
 landmark_id text not null references public.cv_landmarks(id),
 title text not null check(length(trim(title)) between 1 and 60),
 description text not null default '' check(length(description)<=500),
 image_path text not null unique, thumb_path text not null unique,
 taken_on date, tags text[] not null default '{}',
 status text not null default 'pending' check(status in ('pending','approved','hidden','rejected')),
 featured boolean not null default false, created_at timestamptz not null default now(),
 published_at timestamptz,
 check(status <> 'approved' or published_at is not null)
);
create table public.cv_photo_likes(
 photo_id uuid references public.cv_photos(id) on delete cascade,
 user_id uuid references public.cv_profiles(id) on delete cascade,
 created_at timestamptz not null default now(), primary key(photo_id,user_id)
);
-- 评论和地标点评共用一张表，每条记录只关联一个目标。
create table public.cv_comments(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.cv_profiles(id),
 photo_id uuid references public.cv_photos(id) on delete cascade,
 landmark_id text references public.cv_landmarks(id),
 parent_id uuid references public.cv_comments(id) on delete cascade,
 body text not null check(length(trim(body)) between 1 and 300),
 hidden boolean not null default false, created_at timestamptz not null default now(),
 check(num_nonnulls(photo_id,landmark_id)=1),check(parent_id<>id)
);
create table public.cv_comment_likes(
 comment_id uuid references public.cv_comments(id) on delete cascade,
 user_id uuid references public.cv_profiles(id) on delete cascade,
 created_at timestamptz not null default now(),primary key(comment_id,user_id)
);
create table public.cv_reports(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.cv_profiles(id),
 photo_id uuid references public.cv_photos(id) on delete cascade,
 comment_id uuid references public.cv_comments(id) on delete cascade,
 reason text not null check(length(trim(reason)) between 1 and 200),
 created_at timestamptz not null default now(), resolved_at timestamptz,
 check(num_nonnulls(photo_id,comment_id)=1)
);
create index cv_photo_place on public.cv_photos(landmark_id,status,created_at desc);
create index cv_photo_owner on public.cv_photos(user_id,status);
create index cv_note_place on public.cv_comments(landmark_id,created_at desc);
create index cv_note_photo on public.cv_comments(photo_id,created_at desc);
create index cv_replies on public.cv_comments(parent_id);
create index cv_like_time on public.cv_photo_likes(created_at);
-- 初始化期间仅开放地标读取。登录及审核规则将在后续独立配置。
alter table public.cv_landmarks enable row level security;
revoke all privileges on public.cv_landmarks from public, anon, authenticated;
alter table public.cv_profiles enable row level security;
revoke all privileges on public.cv_profiles from public, anon, authenticated;
alter table public.cv_admins enable row level security;
revoke all privileges on public.cv_admins from public, anon, authenticated;
alter table public.cv_photos enable row level security;
revoke all privileges on public.cv_photos from public, anon, authenticated;
alter table public.cv_photo_likes enable row level security;
revoke all privileges on public.cv_photo_likes from public, anon, authenticated;
alter table public.cv_comments enable row level security;
revoke all privileges on public.cv_comments from public, anon, authenticated;
alter table public.cv_comment_likes enable row level security;
revoke all privileges on public.cv_comment_likes from public, anon, authenticated;
alter table public.cv_reports enable row level security;
revoke all privileges on public.cv_reports from public, anon, authenticated;
grant select on public.cv_landmarks to anon,authenticated;
create policy cv_landmark_read on public.cv_landmarks for select to anon,authenticated using(true);
insert into public.cv_landmarks(id,name,category) values
  ('lake', '月湖', '湖畔风景'),
  ('pavilion', '涵虚阁', '明湖景观'),
  ('lide', '立德楼', '照片参考建模'),
  ('ligong', '立功楼', '照片参考建模'),
  ('liyan', '立言楼', '照片参考建模'),
  ('teaching8', '第八教学楼', '照片参考建模'),
  ('library', '南区图书馆', '历史照片参考'),
  ('east', '东门', '照片参考建模'),
  ('garden', '月湖松树林', '湖畔风景'),
  ('north-library', '北区图书馆', '照片参考建模'),
  ('teaching9', '第九教学楼', '照片参考建模'),
  ('teaching10', '第十教学楼', '地图参考建模'),
  ('zhixing', '知行楼', '地图参考建模'),
  ('minxing', '敏行楼', '地图参考建模'),
  ('chemistry', '化学楼', '照片参考建模'),
  ('chemical', '化工楼', '照片参考建模'),
  ('art-north', '迟越君美术楼', '照片参考建模'),
  ('minghu', '明湖', '地图参考景观'),
  ('biology', '生物园', '地图参考景观'),
  ('cherry', '樱花园', '照片参考景观'),
  ('north-field', '第一田径场', '照片参考运动场'),
  ('west-field', '第二田径场', '地图参考运动场'),
  ('north-gym', '第一体育馆', '照片参考建模'),
  ('north', '北门', '照片参考建模'),
  ('dorm7', '七区生活区', '宿舍组群'),
  ('dorm8', '八区生活区', '宿舍组群'),
  ('dorm6', '六区生活区', '照片参考组群'),
  ('dorm5', '五区生活区', '地图参考组群'),
  ('teaching5', '第五教学楼', '地图参考建模'),
  ('teaching4', '第四教学楼', '地图参考建模'),
  ('teaching3', '第三教学楼', '照片参考建模'),
  ('teaching2', '第二教学楼', '地图参考建模'),
  ('teaching1', '第一教学楼', '地图参考建模'),
  ('south-field', '第三田径场', '地图参考运动场'),
  ('gym3', '第三体育馆', '照片参考建模'),
  ('gym2', '第二体育馆', '地图参考建模'),
  ('music', '黎锦晖音乐厅', '全景参考建模'),
  ('information', '信息楼', '地图参考建模'),
  ('dorm4', '四区生活区', '照片参考组群'),
  ('dorm3', '三区生活区', '地图参考组群'),
  ('dorm2', '二区生活区', '地图参考组群'),
  ('dorm1', '一区生活区', '地图参考组群'),
  ('south', '南门', '照片参考建模'),
  ('faculty', '教工住宅区', '地图参考组群'),
  ('foreign', '外语楼', '地图参考建模'),
  ('physics', '物理楼', '地图参考建模'),
  ('lizhi', '立志楼', '全景参考建模'),
  ('hainiu', '海牛楼', '全景参考建模'),
  ('mechanical', '雕塑楼（旧图）', '地图参考建模'),
  ('civil', '土木楼', '地图参考建模'),
  ('engineering', '工程训练中心', '地图参考建模'),
  ('wind', '风工程实验中心', '地图参考建模'),
  ('collaborative', '协同创新中心', '地图参考建模'),
  ('math', '数学楼', '地图参考建模'),
  ('biology-building', '生物楼', '地图参考建模'),
  ('materials', '材料学院教学区', '全景地点参考'),
  ('dining7', '七星阁 · 七区食堂', '生活服务'),
  ('dining6', '六和堂 · 六区食堂', '生活服务'),
  ('dining5', '五味苑 · 五区食堂', '生活服务'),
  ('dining8', '八珍楼 · 八区食堂', '全景参考建模'),
  ('dining2', '二至坊 · 二区食堂', '生活服务'),
  ('dining3', '三白馆 · 三区食堂', '生活服务'),
  ('dining1', '一粟轩 · 一区食堂', '生活服务'),
  ('pool', '游泳池', '全景参考运动场'),
  ('sunlake', '太阳湖', '全景参考景观'),
  ('crown', '冠亭', '全景参考景观'),
  ('moon-bridge', '月湖桥', '湖畔步行'),
  ('plum', '梅花园', '全景参考园林'),
  ('azalea', '杜鹃园', '地图参考园林'),
  ('pomegranate', '石榴园', '全景参考园林'),
  ('faculty-south', '南苑教工住宅区', '地图参考组群'),
  ('hospital-north', '北医院', '校园医疗'),
  ('hospital-south', '南医院', '校园医疗'),
  ('training', '培训楼', '教学服务'),
  ('guesthouse', '招待所', '校园接待'),
  ('campus-restaurant', '北校区教工餐厅', '生活服务'),
  ('staff-activity', '教工活动中心', '校园活动'),
  ('kindergarten-north', '北幼儿园', '校园配套'),
  ('dance', '舞蹈馆', '文体场馆'),
  ('exchange', '学术交流中心', '学术交流'),
  ('club', '俱乐部', '校园活动'),
  ('student-activity', '学生活动中心', '校园活动'),
  ('kindergarten-south', '南幼儿园', '校园配套'),
  ('sports-culture', '体育文化休闲广场', '文体活动'),
  ('innovation', '创新创业中心', '创新创业'),
  ('keda-restaurant', '科大食府', '生活服务'),
  ('law', '法学楼', '地图参考建模'),
  ('surveying', '测绘楼', '地图参考建模'),
  ('faculty-west', '西侧教工住宅区', '地图参考组群'),
  ('faculty-southwest', '西南教工住宅组群', '地图参考组群'),
  ('faculty-south-edge', '南侧教工住宅', '地图参考组群'),
  ('lake-crossing', '月湖北侧步桥', '湖畔步行'),
  ('office2', '第二办公楼', '行政办公'),
  ('office1', '第一办公楼', '行政办公'),
  ('west', '西门', '出入口'),
  ('small-north', '小北门', '出入口'),
  ('satellite', '遥感卫星地面站', '科研设施'),
  ('chem-shops', '锦熙楼', '商业服务'),
  ('peach-garden', '桃花园', '校园花木');
commit;

select count(*) as landmarks,
 (select count(*) from pg_class where relnamespace='public'::regnamespace
 and relkind='r' and relname like 'cv!_%' escape '!' and relrowsecurity) as rls_tables
from public.cv_landmarks;
