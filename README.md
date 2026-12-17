# CampusVerse

湖南科技大学 3D 校园地图 v0.3。启动、地图精度、编辑与测试见 [地图开发说明](MAP.md)。当前包含首页、导航、邮箱登录入口，以及从 Supabase 读取照片和猫咪条目的页面。

## 本地运行

1. 安装 Node.js 并在此目录运行 `npm install`。
2. 复制 `.env.example` 为 `.env.local`，填写 Supabase 项目的 URL 与公开的 anon key。
3. 在 Supabase SQL 编辑器中执行 `CampusVerse-GitHub-Upload/supabase/migrations/202612020001_initial.sql`。
4. 在 Supabase Authentication 中启用邮箱登录，并将本地地址及部署地址加入允许的重定向地址。
5. 运行 `npm run dev`。

不配置 Supabase 时，页面会显示连接提示。照片上传需要完成下方的 Supabase 配置；猫咪数据管理、审核等社区功能尚需实现。

## 配置照片上传

1. 在 Supabase 创建项目，在 Authentication 的 Providers 中启用 Email，并将本地站点地址（开发时通常为 `http://localhost:5173`）加入 URL Configuration 的允许重定向地址。
2. 在 Supabase SQL Editor 中依次执行 `CampusVerse-GitHub-Upload/supabase/migrations/202612020001_initial.sql` 和 `CampusVerse-GitHub-Upload/supabase/migrations/202612080001_photo_upload.sql`。第二个迁移会创建公开读取的 `campus-photos` 图片桶；只有登录用户能上传，每个用户只能写入自己的存储目录。
3. 在 Supabase 项目设置中复制 Project URL 和 anon/publishable key，在项目根目录新建 `.env.local`，填写：

   ```env
   VITE_SUPABASE_URL=你的项目URL
   VITE_SUPABASE_ANON_KEY=你的公开anon密钥
   ```

   公开 anon key 用于前端连接，不能填写 service role 密钥。`.env.local` 已被 Git 忽略，不要提交密钥。

4. 重启开发服务器。在“个人中心”输入邮箱并打开登录邮件中的链接，再进入“校园相册”选择照片、填写标题并发布。支持 JPG、PNG、WebP、GIF，单张最大 8 MB。相册图片对访客公开可见。

如需其他人从已部署网站登录，还要把部署后的站点域名加入 Supabase 的允许重定向地址，并在部署平台设置同名环境变量。照片上传与读取依赖 Supabase 服务可从访问者网络正常连接。

## 发布到 GitHub Pages

项目已配置为由 GitHub Actions 自动构建和发布。先在 GitHub 新建一个名为 `CampusVerse` 的仓库，将本项目源码上传到 `main` 分支（不要上传 `node_modules`、`dist` 或 `.env.local`）。然后在仓库的 Settings → Pages → Build and deployment 中将 Source 设为 GitHub Actions。此后每次向 `main` 分支提交代码，Actions 会自动构建并发布；首次发布完成后，可在 Pages 设置页打开网站地址。Vite 使用相对资源路径，React Router 使用哈希网址（例如 `/#/map`），因此支持 GitHub Pages 的仓库子路径。

如果要启用线上照片上传，在 GitHub 仓库 Settings → Secrets and variables → Actions 中添加 `VITE_SUPABASE_URL` 与 `VITE_SUPABASE_ANON_KEY` 两个 Repository secrets；再将发布网址加入 Supabase Authentication 的允许重定向地址。公开仓库中不要保存 service role key、密码或 `.env.local`。

## 0.1 历史记录

下文为原版本记录。0.3 的数量、坐标依据、已知限制和验收方法以 MAP.md 为准。

地图页面已扩展到全校主要片区，包含97个可定位地点、66处建筑及校门模型、90栋校内宿舍与住宅楼实例，以及63栋周边建筑实例。支持全校、北部校园、月湖周边、南部校园四种视角、地点搜索、旋转、缩放、平移、标签、光照、画质和全屏。

2026年12月6日通过 Microsoft Edge 查阅湖南科技大学官网楼群图册、建筑素材库与校园风光素材，结合用户提供的2017年9月校园平面索引图及2026年新生交通示意图扩展相对布局。

- 保留立德楼、立功楼、立言楼、第八教学楼与南区图书馆，补充北区图书馆、第九教学楼、第三教学楼、化学楼、化工楼、迟越君美术楼及体育馆的实景外观特征。
- 北门采用高低双塔和弧形跨门构件。东门补充立体HNUST字母，U采用红色。南门补充景墙和入口广场。
- 连接南北主路、教学街区与八个生活区，补充三处田径场、足球标线、球门、阶梯看台和篮球场。
- 月湖补充涵虚阁长廊、石拱桥、环湖步道与坐凳。北部补充明湖、樱花园与生物园林地，南部补充地图中的小水面。
- 从学校首页“云游科大”进入官方720全景校园，核对139个公开场景。地图提供完整目录，支持场景名称搜索、六类筛选、官方全景直达，以及63个场景与地图地点的关联定位。场景目录包含室内实验室和同一地点的多个视角。
- 参考立志楼、海牛楼、八珍楼和黎锦晖音乐厅全景，分别补充弧形红砖雨棚、研究厂房卷帘门与高窗、弧形餐厅入口及音乐厅悬挑楼翼。游泳池补充真实几何体水面、泳道线、看台与遮阳棚。
- 补充七处食堂、数学楼、生物楼、材料学院教学区、机械楼、土木楼、工程训练中心、风工程实验中心、协同创新中心和南苑住宅。食堂与住宅之间预留间距，重复住宅中与建筑占地冲突的实例自动避让。
- 补充太阳湖、冠亭与木栈道、梅花园、杜鹃园、石榴园及周边步道。结合官网校园地图页的主校区鸟瞰图核对整体连续性。
- 参考学校新闻中的13米口径天线照片，补充遥感卫星地面站的凹面反射碟、分瓣接缝、背部桁架、馈源撑杆、圆柱基座和休憩场地。全校视角优先显示卫星标签，搜索“卫星”可定位近景。站点依据“梅花园旁”的公开文字线索相对放置，实际方位、场地边界与尺度待校准。
- 复核2017年索引图G6—G7的梅花园条目，将梅花园及卫星站的示意落点调整到月湖南侧附近，并检查与水面、教学楼占地和附近道路的间距。
- 依据用户地图条目补充两处医院、培训楼、招待所、教工与学生活动中心、学术交流中心、幼儿园、法学楼、测绘楼及生活服务建筑。南北医院名称按地图原文保留，幼儿园名称与位置对应关系待核实。
- 补充西苑、西南和南侧教工住宅组群，以及西、东、北侧外围道路与周边建筑。周边楼群使用带窗格、楼层腰线、阳台和入口的重复组件，街区落点、栋数、楼层与外观包含设计推定。
- 体育文化休闲广场采用开放铺地、坐凳、花池与遮荫廊架。静态几何体合并保留原组件的投影与接收阴影设置，避免卫星凹面受到过强的自身阴影干扰。
- 场景标签按屏幕位置避让。静止时暂停持续重绘，重复住宅细节使用实例化绘制，教学建筑按材质合并静态几何体。

`src/scene/campus.ts` 保存地点、模型类别、参考照片与待核实项。`campusLayout.ts` 保存示意边界、路网、水面与住宅布局。建筑外观组件在 `CampusBuildings.tsx`，卫星天线在 `SatelliteStation.tsx`，住宅与球场在 `CampusDistricts.tsx`，亭子、栈道与花园在 `CampusLandscapes.tsx`。`officialTour.ts` 保存已核对的公开场景目录、场景ID及地点关联。地图坐标经过人工读取和示意换算，密集区域的模型尺寸与位置作了适度调整以维持间距。

官网照片参考来自以下页面，原图链接保留在各地点详情中。

- `https://www.hnust.edu.cn/zjkd/xyfg/lq/index.htm`
- `https://nic.hnust.edu.cn/ztlj/wzqfw/wzsc/xyjz/index.htm`
- `https://nic.hnust.edu.cn/ztlj/wzqfw/wzsc/xyfg/index.htm`
- `https://www.hnust.edu.cn/zjkd/xydt/index.htm`
- `https://x3r6hmbayv.720yun.com/vr/9c5jOptury9`
- `https://news.hnust.edu.cn/mtkd/2f76efbb10734c1c8fe2af9d24bd4a16.htm`

照片与全景用于人工观察外观，场景使用独立生成的3D几何体。全景在官方页面的新标签页中打开，使用已验证的 `?s=场景ID` 定位。官网全景提供球面图像、场景名称和跳转关系，当前研究资料未包含可直接导入的全校建筑网格及逐栋测绘坐标。照片路径年份表示官网目录年份，拍摄时间和当前状态仍需核实。南区图书馆按官网历史条目标注，其现状、用途和精确定位仍需核实。

全校主要片区已有连续场景覆盖，逐栋完整性仍待核验。尚需逐栋校准建筑编号、高度、进深、侧背面、道路尺度与地形边界。周边63栋建筑用于补充环境体量，具体楼栋身份与实际数量仍待资料确认。材料学院教学区与黎锦晖音乐厅的落点继续核对，室内全景所对应的独栋建筑、真冰馆位置与精确校区边界仍待确认。仅有地图依据的建筑和景观已在详情中注明示意状态。六和堂全景仅用于确认室内，六和堂及其他部分食堂的外观使用示意组件。宿舍的单栋立面、层数及植物配置包含推定。北门校名竖碑保留构件，铭文待补充。南门景墙暂用HNUST字样。用户照片上传、审核和模型校准工作流待实现。

生产构建使用 `npm run build`。工作区 `work/check-campus-layout.mjs` 检查建筑间距、地形范围与水面冲突，`work/verify-campus-expansion.mjs` 通过Edge检查分区、搜索、定位、控件、手机布局及浏览器错误。3D分包仍存在超过500KB的构建提示，真实手机的拖动帧率需要在设备上进一步验证。

2026年12月6日的当前环境中，开发服务启动后，依赖预构建遇到上层目录读取权限错误，提示 `Cannot read directory ../../../../../.. Access is denied`。该问题仍待解决。已验证可在项目目录执行 `npm run build`，再执行 `npm run preview -- --host 127.0.0.1 --port 5173`，访问 `http://127.0.0.1:5173/map`。本轮生产构建、布局检查、桌面与手机交互检查均通过，浏览器异常与错误日志为空。

点评、照片上传、猫咪档案管理、AI生成、投票、打卡和后台均需继续实现。首页的装饰图形是界面插画。

多人协作、分支流程、本地运行与仓库发布步骤见 `CampusVerse-GitHub-Upload/COLLABORATION.md`。
