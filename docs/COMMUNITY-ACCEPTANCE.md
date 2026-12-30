# 科大光影开发与验收报告

## 结论

隔离站点完成两名学生、一个独立审核会话的浏览器联调，使用持久化 PGlite 数据库、私有本机目录和测试邮箱。审核员与学生 A 在同一浏览器站点使用不同的会话 Cookie，学生 B 使用另一个主机名。没有用真实学生数据，没有修改在线 Supabase、GitHub Pages、建筑模型或手工校准布局。

## 入口和操作

- 本机测试站点为 http://127.0.0.1:8792/#/account 。测试模式只接受以 @example.test 结尾的虚拟邮箱，使用独立测试密码，无真实邮件。该模式禁止用作公网服务。
- 地图头像打开登录或个人中心。注册需昵称、邮箱、两次一致密码和协议确认。线上模式密码 10–128 位，含字母与数字。登录可使用密码，忘记密码通过邮箱验证码重置。登录失效时重新验证。资料支持头像表情、昵称与签名。
- 地标详情和校园相册共用上传表单。单批最多 9 张，浏览器逐张提交，一个 HTTP 请求只允许一张。失败可重试剩余图片。状态在“我的作品”中查看，打开退回照片可查看意见、修改标题和描述重提或删除。替换文件需重新上传。
- 后台独立入口为 /#/review/login，工作台为 /#/review/dashboard。社区 Node 服务也接受 /review/login 与 /review/dashboard。业务站点不显示后台链接。审核员按状态、地点、上传日期筛选，点图查看大图，选择通过、退回或下架，后两项须填意见。退回可选快捷原因。已通过作品可设置精选。审核日志记录操作者、作品、前后状态、时间及原因。举报可忽略、隐藏、删除评论或升级。列表不返回举报者 ID。评论删除采取遮蔽，原评论被删除后回复不再公开。
- 普通用户看自己的未发布内容，审核权限只在独立会话中有效。管理员可停用或恢复社区账号、增减审核员、查看全部审核日志、修改热度权重及成就阈值。管理动作会清理目标账号会话。每次服务端操作重新核实角色。工作台每 15 秒刷新，前台返回焦点或约 30 秒刷新。未启用 WebSocket 推送。

## 配置和迁移

1. 保留并备份原数据库、私有存储与 Auth。新项目依次执行 docs/supabase 下 01、02，创建私有 cv-photos 桶并执行 03。已经执行 01–03 的项目不要重跑。桶上限 15 MB，允许 image/jpeg、image/png、image/webp。新增地标需同步 cv_landmarks。
2. 先在独立测试项目验证 04-community.sql。它新增 cv_private 架构和帖子版本、审核原因、角色状态等字段，保留原表及文件，撤销旧浏览器直写、直读和旧审核 RPC，关闭存储直传策略。旧客户端会停止工作，必须配套升级前后端。cv_private 不向 Data API 暴露。数据库连接使用能在服务端读写 cv_private 和 cv_ 表并有必要 RLS 权限的受控数据库角色。文件由服务端访问私有桶，经过路由鉴权后传回。不能把数据库连接串、存储服务密钥放到 VITE_ 变量。
   执行完 04 后，依次运行 `docs/supabase/05-cat-names.sql` 和 `docs/supabase/06-dog-names.sql` 再部署相册服务。已完成 05 的项目只需补做 06。旧作品仍保留在普通相册。
   配套个人记录同步的版本还需执行 `docs/supabase/07-personal.sql`，为服务端数据库角色配置 `cv_private.personal_records` 的 SELECT、INSERT、UPDATE 权限。不要授予浏览器角色。只允许学生本人读写，冲突返回 409；不迁移旧浏览器记录、不自动上传游客数据。
3. 在 Supabase Auth 启用邮箱密码、邮箱确认和 TOTP，配置可向校外团队成员以外邮箱投递的 SMTP。注册确认和找回模板需显示 {{ .Token }} 数字验证码。默认发信只适合团队内测试。开启真实邮件服务后测试重复注册、验证码过期、重置和 MFA。登录后在账户设置扫描验证器二维码、输入动态码完成绑定。正式审核账号强制验证 TOTP。
4. 参考 docs/supabase/community.env.example 管理环境变量。CV_DATABASE_URL 使用支持证书验证的 PostgreSQL URL，必要时配置受信任的 CA。CV_STORAGE_KEY 仅在服务进程配置。构建环境只需 VITE_GALLERY_BACKEND=community、VITE_GALLERY_PREVIEW=0。使用 Node 22.18+，npm ci，npm run build，npm run start:community。服务默认 127.0.0.1:8787，通过 HTTPS 反向代理同源提供页面与 /api，代理需允许超过 15 MB 的 multipart 请求并重写来源 IP。不要部署 CV_TEST。GitHub Pages 继续纯预览，无法独立运行 Node 服务。旧 npm start 仍启动 SQLite 服务。
5. 在受信任的数据库控制台核对已完成个人资料创建的账号 UID。首个管理员由项目所有者执行下列第一条，首个审核员可由管理员在后台授权或由项目所有者执行第二条。仅替换对应占位值，不要给普通用户管理员权限。已有 cv_reviewers 授权保留。本次未授予任何线上管理员权限。

```sql
insert into public.cv_admins(user_id) select id from public.cv_profiles where id='<ADMIN_UID>' on conflict do nothing;
insert into public.cv_reviewers(user_id) select id from public.cv_profiles where id='<REVIEWER_UID>' on conflict do nothing;
```

## 参数和统计口径

- server/community.mjs 的 limits 控制每账号 10 张/分钟、30 张/小时、100 张/滚动 24 小时，并发 2，网络来源每分钟 300 次。限流按请求尝试计数，数据库事务和锁跨实例共享。重复图按重编码后内容摘要拦截 2 分钟。账号登录按邮箱每分钟 15 次，评论 20 次，点赞 90 次。Sharp 校验 MIME、真实解码、单帧、最长边 16000 和 5000 万像素上限，按方向旋转，生成最长边 2400 和 480 的 WebP，不保留 EXIF。失败文件进入清理队列，清理任务每分钟执行。
- 排行榜按北京时间日、周一开始的周、自然月或累计统计。照片与达人按有效新增赞，取消、本人点赞、非公开作品不计。地标按期内公开数量、有效赞、去重互动人数加权，初始权重均为 1。同分按编号升序，最多 50 名。榜单缓存 3 秒，本服务写入时失效。
- 足迹按当前公开作品去重，保留最早发布日期。初识科大为首次通过，记录者、探索家、旅行家为 5、15、30 处，摄影师、人气摄影师、光影大师为 100、500、1000 赞，夜色收藏家为 10 张夜景，四季见证者需四季齐全，漫游科大需当前全部地标。拍摄月份优先，没有日期则读取季节标签。cv_private.config 保存规则，badges 以用户和徽章名唯一。下架后当前进度下降，已经获得的徽章保留。

## 测试结果

|范围|结果与边界|
|---|---|
|双账号与审核|浏览器使用两个独立测试邮箱注册。A 上传无人物合成示意图到明湖，A 看到待审，B 不可见。重启服务后保留照片。C 在独立后台通过并退出。B 刷新后看到作品并点赞留言，A 收到审核、成就、获赞和评论 4 条通知并回复，B 收到回复。浏览器榜单显示 1 赞和 2 条留言，A 点亮明湖，探索进度 1%，获得初识科大。|
|自动化接口|npm run test:flow 通过。覆盖普通用户权限、非本人修改、未公开图隔离、审核冲突、重复点赞、取消点赞、评论赞、回复、消息已读、三类榜单四个周期、精选、驳回重提、举报下架、撤权、历史徽章、管理员授予和停用、退出再登录、文件损坏及 MIME 不符、第 11 次上传被限流。|
|移动视口|浏览器模拟 390×844、412×915 和 844×390，检查注册、上传、审核、公开列表、消息、足迹和榜单。记录到的 390 与 844 宽页面未见横向溢出。没有真机验证 iOS Safari、Android Chrome、微信、摄像头、软键盘及双指缩放。|
|构建和回归|TypeScript 无错误，使用项目的 esbuild 完成本地打包。原布局、建筑、灯光和旧社区测试通过，99 个地标、185 个轮廓、344 盏灯。未实测地图帧率。|
|尚待验证|Windows 限制子进程管道，独立 Playwright 测试脚本无法启动 Chrome，浏览器主流程由内置浏览器分步完成。Vite 常规构建需在部署环境重验。新 Supabase 迁移、真实邮件、TOTP、跨物理设备同步、长周期和多实例并发限流、生产存储清理仍需预发布环境验证。管理员界面与退回流程主要通过接口验证。|

## 本次文件

- 前端修改 src/App.tsx、src/db.ts、src/scene/MapPage.tsx、src/gallery/Gallery.tsx、src/gallery/PhotoLayer.tsx、src/gallery/mode.ts。新增 src/gallery/Access.tsx、Review.tsx、community.css。原 CloudGallery 和 cloud 模块保留作旧版参考，当前入口不再加载。
- 后端新增 server/community.mjs、server/community-db.mjs。更新 package.json 与 package-lock.json。
- 数据和说明位于 docs/supabase/04-community.sql、community.env.example、README.md、start.ps1 和本报告。
- 新增 tests/flow.mjs、tests/community-browser.mjs。隔离测试可使用 npm run test:flow。使用社区模式完成前端构建后，可在允许拉起 Chrome 的环境运行 npm run test:browser。

