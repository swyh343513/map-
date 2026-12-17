# CampusVerse 0.3 · 湖南科技大学主校区地图协作说明

## 查看与开发

- 双击 `CampusVerse-v0.3.html` 直接进入地图。桌面拖动旋转，右键平移，滚轮缩放。手机可单指旋转，双指缩放和平移。用工具栏第一项切换正俯视。全景链接需要联网。
- `CampusVerse-v0.3-web.zip` 解压后把内容放在静态网站目录，访问 `/#/map`。网页包通过 HTTP 服务加载资源。源码包保留 React、TypeScript、Vite、Three.js、React Three Fiber、Drei、HashRouter 和 Supabase，未迁移数据库。
- 本次构建没有配置 Supabase。账号、上传、远程社区数据需在团队环境配置并验证。原项目中的两首音频也包含在体验版中，正式发布前请核实授权。

在源码根目录使用 Node.js 22.18+ 或本次验证的 26.14 运行以下命令。

```sh
npm ci
npm test
npm run build
npm run preview
# 本地修改可用 npm run dev
# 生成 standalone/CampusVerse.html
npm run standalone
```

## 地图依据与精度

[学校地图页](https://www.hnust.edu.cn/zjkd/xydt/index.htm) · [平面索引图](https://nic.hnust.edu.cn/ztlj/wzqfw/images/2021-06/1e7975c97e5d4b1abe924f7e60511e65.jpg) · [地图附件](https://www.hnust.edu.cn/docs/2025-06/8d3248f3c8ea4299947caee7aff1adfa.zip) · [鸟瞰图](https://www.hnust.edu.cn/images/2026-01/829fe6375a9b4050965305a50d504930.jpg) · [南门照片](https://nic.hnust.edu.cn/ztlj/wzqfw/images/2021-06/f6963ca9ce9d43a387f7082e00e3f8ec.png)

附件内平面图与索引图的 SHA-256 一致。底图为 5906 × 7382，标注 **2015 年 12 月**。手工读取归一化至 1408 × 1760 的图面坐标，图面向右为 X 正方向，向下为 Z 正方向。`mapPoint(u,v)` 返回 `[(u-720)/5,(v-930)/5]`。单位是场景单位。北门在两片校园交接处。北门、东门、南门、月湖的参考点分别是 (640,911)、(1188,865)、(978,1623)、(928,925)。

98 个检索地点中包含区域和景观。125 栋住宅与街区模型包含 98 栋校内及 27 栋外围示意楼。地图使用多处复用的程序化建筑。主楼高度、侧背面、部分楼栋和绿化位置均有估算。林地起伏为装饰，缺少实测高程。旧图之后新建、改建或更名的楼栋需逐一复核。请勿以该场景作为测绘、无障碍通行或应急导航依据。

## 地标模型

立德楼与涵虚阁采用独立 GLB 文件。使用学校官网的[立德楼照片](https://www.hnust.edu.cn/images/content/2018-06/af27f8b1d7054718be545c05077e1441.jpg)及[涵虚阁湖岸照片](https://nic.hnust.edu.cn/ztlj/wzqfw/images/2021-03/1c41891fb5ba4543ad92290326a00b07.jpg)判断正面特征。两者均为原创几何模型，位置和尺寸待实测。原照片未打包。

- 在 scripts/landmarks.mjs 修改几何和材质，执行 npm run models 并一起提交 public/models 里的产物。Blender 可直接导入查看。若手工替换 GLB，请同步更新生成脚本或停用对应导出逻辑，避免被覆盖。
- 以地面为 Y=0，Y 向上，入口朝 +Z。立德楼沿用 19 × 9 基准占地，门前步道沿 +Z 延伸到 9.03。涵虚阁沿用 pavilion 编辑 ID，实例在场景中单独旋转。切换编译后先用搜索框核对两个地标，再检查离线版。
- 协作分支为 feature/campus-map-v03。提交合并请求前运行 npm test 和 npm run build。仓库原来的 Pages 工作流在 main 更新时触发，请在团队确认后合并。

## 分工和提交

- 位置与名称维护 `src/scene/campus.ts`。边界、35 条道路路径、步道、9 个水体及住宅组团维护 `campusLayout.ts`。同一区域变更保留地点 ID。组团中的 `hall-片区-序号` 和树木序号依赖排列顺序，修改数组顺序或种植算法前先备份已发布的布局。
- 地标外观维护 `CampusBuildings.tsx`，住宅球场维护 `CampusDistricts.tsx`，园林维护 `CampusLandscapes.tsx` 和 `planting.ts`。相机、光照、湖岸和林地起伏在 `CampusScene.tsx`。下一轮建议先实测月湖桥两端、立德楼四角与南门中轴，再核实图书馆与各区楼栋。后续引入 GLB 时先约定地面中心为原点、Y 轴向上，并记录现场照片日期、方向和尺度依据。
- 编辑后可导出 `campus-layout.json`，按对象 ID 合并到 `public/campus-layout.json`，不要直接覆盖他人的编辑。网页优先使用本地非空布局。用新浏览器配置检查发布效果。离线版需重新构建。预览比例不会写入布局。旧版坐标不兼容，本版使用 `campusverse-map-layout-plan-v2`，旧文件请备份后逐项重新校准。导入会检查格式，不能识别每个旧坐标。
- `npm test` 对默认地图做 203 个平面范围的相交、中心越界、道路采样和水面抽样检查，并检查编辑 ID、树距和长椅落点。检测范围未覆盖所有屋檐、步道、立体碰撞或手工编辑后的位置。浏览器验收使用 Chrome 的 1500 × 940 和 390 × 844 视口。真实手机帧率和触控体验仍需测试。场景分包约 1 MB，优先评估低端机加载与阴影开销。

## 将补丁合入已有仓库

补丁基于提供的 `map--main.zip`，SHA-256 为 `03F02861372979CFBA2AD030AEC9D716F6B35020214CE248A27F2AFE4D9DBA6D`。使用已更新的源码包时无需应用补丁。已有仓库建议先在独立分支检查差异。以下假定补丁位于仓库上一级目录。

```sh
git apply --check ../CampusVerse-v0.3.patch
git apply ../CampusVerse-v0.3.patch
npm ci
npm test
npm run build
```

若检查提示冲突，保留团队修改，逐文件对照源码包合并。提交前对照正俯视、月湖、南门和手机截图。项目原有工作流在 main 分支推送后可能部署到 Pages。
