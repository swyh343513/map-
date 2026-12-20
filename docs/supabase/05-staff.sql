begin;
create function public.cv_staff_role() returns text language sql stable security definer set search_path='' as $$
 select role from cv_private.members where id=auth.uid() and not suspended and role in ('admin','reviewer')
$$;
revoke all on function public.cv_staff_role() from public,anon;
grant execute on function public.cv_staff_role() to authenticated;

create function public.cv_staff_file(object_name text) returns boolean language sql stable security definer set search_path='' as $$
 select (auth.jwt()->>'aal')='aal2' and public.cv_staff_role() is not null
 and exists(select from public.cv_photos where object_name in (image_path,thumb_path))
$$;
revoke all on function public.cv_staff_file(text) from public,anon;
grant execute on function public.cv_staff_file(text) to authenticated;
create policy cv_staff_read on storage.objects for select to authenticated using(bucket_id='cv-photos' and public.cv_staff_file(name));

create function public.cv_staff(op text, args jsonb default '{}') returns jsonb
 language plpgsql security definer set search_path=pg_catalog,cv_private,public as $$
declare
 actor_id uuid:=auth.uid();
 staff_role text:=public.cv_staff_role();
 start_day timestamptz:=date_trunc('day',now(),'Asia/Shanghai');
 page_start int:=greatest(0,(args->>'offset')::int);
 act text:=args->>'action';
 why text:=left(trim(coalesce(args->>'reason','')),240);
 item_id uuid;
 old_photo public.cv_photos%rowtype;
 report public.cv_reports%rowtype;
 previous text;
 cfg cv_private.config%rowtype;
 i int;
begin
 if staff_role is null or (auth.jwt()->>'aal') is distinct from 'aal2' then raise insufficient_privilege; end if;
 if op='desk' then
 return jsonb_build_object('role',staff_role,
 'added',(select count(*) from cv_photos where created_at>=start_day),
 'published',(select count(*) from cv_photos where status='approved'),
 'pending',(select count(*) from cv_photos where status='pending'),
 'approved',(select count(*) from audit where action='approved' and created>=start_day),
 'rejected',(select count(*) from audit where action='rejected' and created>=start_day),
 'reports',(select count(*) from cv_reports where resolved_at is null),
 'users',case when staff_role='admin' then (select count(*) from cv_profiles) end,
 'items',coalesce((select jsonb_agg(t) from (select c.*,p.image_path,p.thumb_path from cards c join cv_photos p on p.id=c.id
 where c.status=coalesce(args->>'status','pending') and (coalesce(args->>'place','')='' or c.place=args->>'place')
 and (coalesce(args->>'date','')='' or to_char(c.time at time zone 'Asia/Shanghai','YYYY-MM-DD')=args->>'date')
 order by c.time desc,c.id limit 16 offset page_start)t),'[]'));
 elsif op='log' then
 return coalesce((select jsonb_agg(t) from (select * from audit where actor=actor_id or staff_role='admin' order by id desc limit 100 offset page_start)t),'[]');
 elsif op='reports' then
 return coalesce((select jsonb_agg(t) from (select r.id,r.reason,r.comment_id,r.photo_id,r.escalation,p.title,p.revision,p.thumb_path,c.body
 from cv_reports r left join cv_photos p on p.id=r.photo_id left join cv_comments c on c.id=r.comment_id
 where r.resolved_at is null and (not r.escalation or staff_role='admin') order by r.created_at limit 100)t),'[]');
 elsif op='admin' then
 if staff_role<>'admin' then raise insufficient_privilege; end if;
 select * into cfg from config where id=1 for update;
 if act is null then
 return jsonb_build_object('weights',cfg.weights,'rules',cfg.rules,'members',coalesce((select jsonb_agg(t) from
 (select id,nickname,role,suspended from members order by created_at desc,id limit 100 offset page_start)t),'[]'));
 elsif act='config' then
 if jsonb_array_length(args->'weights') is distinct from 3 or jsonb_array_length(args->'goals') is distinct from jsonb_array_length(cfg.rules)
 or exists(select from jsonb_array_elements((args->'weights')||(args->'goals')) x where jsonb_typeof(x)<>'number' or x::text!~'^[1-9][0-9]{0,3}$|^10000$')
 then raise exception '参数无效'; end if;
 for i in 0..jsonb_array_length(cfg.rules)-2 loop
 cfg.rules:=jsonb_set(cfg.rules,array[i::text,'2'],args->'goals'->i);
 end loop;
 update config set weights=args->'weights',rules=cfg.rules where id=1;
 item_id:=actor_id;previous:='config';
 else
 item_id:=(args->>'uid')::uuid;
 select role into previous from members where id=item_id;
 if previous is null or previous='admin' then raise insufficient_privilege; end if;
 if act='grant' then insert into cv_reviewers values(item_id) on conflict do nothing;
 elsif act='revoke' then delete from cv_reviewers where user_id=item_id;
 elsif act in ('suspend','restore') then update cv_profiles set suspended=(act='suspend') where id=item_id;
 else raise insufficient_privilege; end if;
 delete from sessions where uid=item_id;
 end if;
 elsif op in ('decision','feature','resolve') then
 if op='resolve' then
 select * into report from cv_reports where id=(args->>'id')::uuid and resolved_at is null for update;
 if not found or (report.escalation and staff_role<>'admin') then raise insufficient_privilege; end if;
 if act='escalate' then update cv_reports set escalation=true where id=report.id;
 elsif act in ('dismiss','hide','delete') then update cv_reports set resolved_at=now() where id=report.id;
 else raise insufficient_privilege;end if;
 item_id:=report.id;previous:='report';
 if act in ('hide','delete') then
 if report.comment_id is not null then
 update cv_comments set hidden=true,body=case when act='delete' then '已删除' else body end where id=report.comment_id;
 else item_id:=report.photo_id;act:='hidden';why:=report.reason;end if;
 end if;
 else item_id:=(args->>'photo')::uuid; end if;
 if op<>'resolve' or act='hidden' then
 select * into old_photo from cv_photos where id=item_id for update;
 if not found or old_photo.revision is distinct from (args->>'revision')::int then raise exception '作品已变更，请刷新'; end if;
 previous:=old_photo.status;
 if op='feature' and previous='approved' then
 update cv_photos set featured=not featured,revision=revision+1 where id=item_id;
 act:=case when old_photo.featured then 'unfeature' else 'feature' end;
 elsif op<>'feature' and act in ('approved','rejected','hidden') and act<>previous and (act='approved' or why<>'') then
 update cv_photos set status=act,reason=why,revision=revision+1,published_at=case when act='approved' then coalesce(published_at,now()) else published_at end where id=item_id;
 insert into messages(uid,body,photo) values(old_photo.user_id,'《'||old_photo.title||'》'||case act when 'approved' then '已通过' when 'hidden' then '已下架' else '未通过' end||' '||why,item_id);
 else raise exception '请选择有效操作并填写处理原因';end if;
 end if;
 else raise insufficient_privilege; end if;
 insert into audit(actor,target,before_state,action,reason) values(actor_id,item_id,previous,act,why);
 return '{"ok":true}';
end $$;
revoke all on function public.cv_staff(text,jsonb) from public,anon;
grant execute on function public.cv_staff(text,jsonb) to authenticated;
commit;
