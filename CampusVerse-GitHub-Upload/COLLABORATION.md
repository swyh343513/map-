# CampusVerse 协作说明

## 当前项目

- 前端使用 React、TypeScript、Vite、React Three Fiber、Three.js、Drei 和 React Router。
- 校园地图和3D模型代码位于 `src/scene/`。
- 地点与参考资料索引位于 `src/scene/campus.ts`。
- 校园边界、道路、水面及住宅布局位于 `src/scene/campusLayout.ts`。
- 建筑模型位于 `src/scene/CampusBuildings.tsx` 和 `src/scene/SatelliteStation.tsx`。
- 景观与住宅模型位于 `src/scene/CampusLandscapes.tsx` 和 `src/scene/CampusDistricts.tsx`。
- 地图交互位于 `src/scene/MapPage.tsx` 和 `src/scene/CampusScene.tsx`。
- 当前包含97个可定位地点、66处建筑及校门模型、90栋校内住宅实例、63栋示意周边建筑实例。
- 当前生产构建和地图布局检查通过。逐栋建筑资料、周边楼群身份和卫星站精确坐标仍需核对。
- Supabase配置尚未连接。上传、评论、猫咪档案管理、投票、打卡和后台等功能还没有完成。

## 建立远程协作仓库

本项目目录 `outputs/campusverse` 已初始化为本地 Git 仓库，默认分支是 `main`。在 GitHub 新建一个空仓库，不要初始化 README、许可证或 `.gitignore`。回到此目录后运行以下命令，并将仓库地址替换为团队实际地址。如果 Git 提示尚未设置提交者身份，先按提示设置你自己的姓名和邮箱。

```powershell
git add .
git commit -m "Initial CampusVerse campus map"
git remote add origin <GitHub repository URL>
git push -u origin main
```

然后在 GitHub 仓库的设置中邀请协作者。每位协作者克隆仓库后，在项目目录运行 `npm install` 安装依赖。

## 日常协作流程

每项工作单独创建分支。分支名使用 `feature/功能名`、`fix/问题名` 或 `data/区域名`。

```powershell
git switch main
git pull
git switch -c feature/example
```

完成修改后执行生产构建，再提交并推送分支。

```powershell
npm run build
git add .
git commit -m "Describe the change"
git push -u origin feature/example
```

在 GitHub 上创建 Pull Request，说明修改内容、验证结果和需要复核的地图资料。团队成员检查后合并到 `main`。合并后删除已完成的功能分支，并从最新 `main` 开始下一项工作。

## 建议分工

- 地图资料组维护地点名称、参考来源和待核实状态，主要修改 `campus.ts` 与 `campusLayout.ts`。
- 3D模型组维护建筑、卫星和景观组件，主要修改 `CampusBuildings.tsx`、`SatelliteStation.tsx`、`CampusLandscapes.tsx` 与 `CampusDistricts.tsx`。
- 交互组维护地图导航、搜索、详情和全景入口，主要修改 `MapPage.tsx`、`CampusScene.tsx` 与 `map.css`。
- 产品功能组认领照片社区、点评、猫咪、投票和个人中心，先确认Supabase数据结构与账号策略，再分功能开发。

一次只让一位成员编辑同一地图区域的坐标数据，合并前由地图资料负责人复核参考图和地点归属。建筑外观可以并行开发，统一从共享地点数据读取坐标和说明。

## 本地运行与交付检查

```powershell
npm install
npm run dev
```

当前开发容器内的 Vite 依赖扫描遇到上层目录访问权限错误。正常本机若复现，可先完成生产构建，再启动预览服务器。

```powershell
npm run build
npm run preview -- --host 0.0.0.0
```

提交前至少确认 `npm run build` 成功，并在浏览器检查所修改的页面或地图地点。`dist/`、`node_modules/` 和本地 `.env` 文件已排除在 Git 之外。密钥只放在本地 `.env.local` 或部署平台的密钥配置中，不要提交到仓库。

想让团队成员直接浏览网站，需要把仓库连接到团队的预览部署平台。代码仓库共享本身不会让 `localhost` 地址对外开放。
