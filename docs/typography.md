# CampusVerse 中文排版

## 使用与维护

src/typography.css 集中定义字体、字号、字距、行高和四季墨色。桌面地名 17px、手机 16px，字重 400，行高 1.4，字距 0.025em。地标正文沿用对应字号，行高 1.85。导航统一系统黑体，桌面 15px，较窄屏幕 14px。固定控件限制最大字号以避免在放大时遮住地图。聊天和昵称采用系统黑体。日期和排名优先等宽数字。

| 本地字体 | 来源 | 用途 | WOFF2 字节 | 字符数 |
|---|---|---|---:|---:|
| 马善政 | [Google Fonts](https://github.com/google/fonts/tree/main/ofl/mashanzheng) | 校名及季节题签 |11740|25|
| 站酷小薇 | [Google Fonts](https://github.com/google/fonts/tree/main/ofl/zcoolxiaowei) | 模块、地名及作品标题 |152304|718|
| 站酷快乐 | [Google Fonts](https://github.com/google/fonts/tree/main/ofl/zcoolkuaile) | 校园猫咪及小狗标题 |1428|6|
| 霞鹜文楷 | [v1.530](https://github.com/lxgw/LxgwWenKai/releases/tag/v1.530) | 地标简介、手账及菜品 |255684|1189|

均按 SIL OFL 1.1 分发，许可证在 public/fonts 下。原 31572 字节，现 421156 字节。字体按页面使用情况加载，实际传输量视缓存而定。系统黑体优先苹方、微软雅黑、Noto Sans CJK SC，未单独分发思源黑体。

安装 fonttools 和 brotli 后在项目根目录运行 `python scripts/fonts.py`。新增地名、简介或固定标题后可执行 `python scripts/fonts.py 原始字体目录` 重新生成，目录内的 TTF 文件须与 src 下 WOFF2 同名。脚本同时生成 src/gallery/titleFace.ts，作品标题包含未收录字符时整行改用系统衬线。设备自身的生僻字及表情覆盖仍取决于本机字体。

## 修改范围

- src/typography.css、src/journal.css、src/App.tsx、src/scene/MapPage.tsx
- src/gallery/Gallery.tsx、src/gallery/GuestGallery.tsx、src/gallery/titleFace.ts
- src/MaShanZheng.woff2、src/ZCOOLXiaoWei.woff2、src/ZCOOLKuaiLe.woff2、src/LXGWWenKai.woff2
- public/fonts/LXGWWenKai-OFL.txt、scripts/fonts.py、scripts/standalone.mjs、docs/typography.md

## 本地检查

99 个地名和 99 篇简介的字体字符表均覆盖。原小薇子集中有 88 个地名无法完整显示。类型检查、项目测试和游客隔离测试通过。Windows 下 Vite 在启动子进程时报 EPERM，浏览器使用 esbuild 预览包，未验证生产及单文件构建。

检查了地图 320、375、390、768、844、1024、1366、1920 像素宽度的主要控件、地名及导航。模拟根字号 200% 后修复校名、导航、播放器的重叠。四季昼夜切换及首页、游客中心、相册、论坛、猫咪、探索、美食、音乐列表、漫游入口与登录窗口做了页面检查。未做真机、注册与后台流程、所有子面板逐项回归或弱网字体加载位移测量。
