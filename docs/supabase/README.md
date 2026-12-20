# 科大光影部署入口

请先阅读 [新版验收报告](../COMMUNITY-ACCEPTANCE.md)。新版必须同时启动社区 API。start.ps1 只运行开发前端，默认代理到本地 8787。以下内容记录 01–03 版本的环境，04 迁移后旧版直连方式停止工作。

# 科大光影本地联调

安装项目依赖后在新的 PowerShell 窗口运行 `.\docs\supabase\start.ps1`。若 5175 已有测试服务，请先使用现有页面。访问 http://localhost:5175/#/account 。只允许使用公开 publishable key。GitHub Pages 仍然强制预览。默认未启用 supabase 时沿用原有后端。

## 新项目初始化

当前项目已配置，不要重跑。新 Supabase 项目按顺序执行 01、02，创建私有 cv-photos 桶，限制 15 MB，允许 image/jpeg、image/png、image/webp，再执行 03。确认团队账号邮箱并在控制台核实 UID。由数据库管理员在 SQL Editor 执行下列语句，替换占位值。

```sql
insert into public.cv_reviewers(user_id)
select id from auth.users where id='<UID>' and email_confirmed_at is not null;
```

撤销审核角色只需从 cv_reviewers 移除相应行。cv_admins 未用于审核。个人中心可查看自己的作品，审核员另有照片审核入口。只有 approved 作品对游客可读。已下载文件无法收回。

## 切换服务

先备份 PostgreSQL、Auth 身份和私有桶文件，核对用户 UUID、对象路径及 owner_id。新建用户时如 UUID 变化，需一并迁移外键、审核名单、路径和文件归属。新增地标后同步 cv_landmarks。迁移至兼容 Supabase 的服务后在启动前同时设置 VITE_SUPABASE_URL 和 VITE_SUPABASE_ANON_KEY，重新配置 Auth 回调。普通 PostgreSQL 需要适配认证、存储和权限函数。原 Node 服务不会自动同步这些数据。

本版本仅限受控测试。公开前需增加服务端图片解码校验、上传限流、失败后孤立文件清理及公共注册邮件服务。浏览器重编码只对经页面上传的图片有效。
