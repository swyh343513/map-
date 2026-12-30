# 科大四季 · 校园漫游绘卷

基线为 4dfff66。源码扫描按 JSX 定义计数，循环列表按一项模板计算。动态绑定和条件显示项包含在内。

原有按键 | 原有位置 | 修改后位置 | 是否保留 | 功能是否正常
---|---|---|---|---
品牌、地图、相册、猫咪、探索、美食、登录、个人中心|顶部导航|顶部文字导航，移动端保留原菜单|是|源码对照
四季、跟随月份、昼夜|右上|右上第一行|是|已切换八种主题及自动模式
画质、编辑地图、退出编辑|右上分散|右上常显设置区|是|已进出编辑，未写入布局
人物漫游、观景、官网全景|右上|右上第二行|是|已实测观景和下载，其余源码核对
保存照片、退出观景|观景底栏|原位|是|已实测
账号、照片图层、俯视、放大、缩小、重置、标签、全屏|右侧工具栏|桌面右侧，手机底栏，按原条件显示|是|布局实测，未逐项操作
四分区、地点搜索、99 个地点|左侧|左上目录，手机底部横向地点列表|是|明湖实测，其余源码核对
地点介绍、光影相册、点评、附近美食、资料链接、关闭|详情面板|桌面右侧，手机底部|是|明湖详情和关闭实测
编辑添加、比例、方向、撤销重做、导入导出|编辑面板|原面板|是|入口已检查，未改动已有数据
造型、照片、换装、视角、移动、骑行、休息、表情动作、校园生活、打卡、美食、聊天、好友、私聊、双人合影、集合、退出|漫游界面|原位|是|漫游逻辑测试通过，未逐项联机实测
播放暂停、前后曲、曲目列表、选曲、拖动|悬浮播放器|桌面右下，手机工具栏上方|是|布局实测
游客、照片、论坛、作品管理、点赞评论回复、榜单、审核|各自原页面|原位|是|游客内存测试通过，未连接正式服务
单指平移、双指旋转缩放、快捷键|地图画布|原位|是|相机测试通过，未做真机手势测试

## 检查范围

1920×1080、1366×768、390×844、375×667、768×1024、844×390、1024×768、320×720 均已通过浏览器布局检查。范围为默认地图的导航、题签、分区、搜索、目录、右上操作区、工具栏与播放器外框，不包括展开时全部组合。

## 逐项源码对照

控件或模板 | 原文件 | 类型 | 事件或链接核对
---|---|---|---
1. span className="brand-icon"  Mountain size={22}/  /span  span CampusVer|App.tsx|Link|一致
2. {open ? '关闭菜单' : '打开菜单'}|App.tsx|button|一致
3. {item.label}|App.tsx|NavLink|一致
4. "游客个人中心"|App.tsx|Link|一致
5. 个人中心|App.tsx|Link|一致
6. label htmlFor="email" 邮箱地址 /label  button className="button primary" ty|App.tsx|form|一致
7. "输入你的邮箱"|App.tsx|input|一致
8. 发送登录链接|App.tsx|button|元素保留
9. "按住面板空白处可拖动"|App.tsx|div|一致
10. "上一首"|App.tsx|button|一致
11. {playing?'暂停':'播放'}|App.tsx|button|一致
12. "下一首"|App.tsx|button|一致
13. {open?'收起歌曲列表':'显示歌曲名称和切换列表'}|App.tsx|button|一致
14. {track.title}|App.tsx|button|一致
15. 返回首页|App.tsx|Link|一致
16. 返回个人中心|App.tsx|Link|一致
17. 进入校园|Home.tsx|Link|一致
18. {theme.stop}|Home.tsx|Link|一致
19. {scenery[s].name}|Home.tsx|button|一致
20. 随月份|Home.tsx|button|一致
21. span  0{i + 1}  ArrowUpRight size={17} /|Home.tsx|Link|一致
22. 前往地图|Home.tsx|Link|一致
23. small NO. 0{i + 1} /small  div   Mark size={28} /|Home.tsx|Link|一致
24. "切换校园季节"|Season.tsx|select|一致
25. 跟随月份 · {scenery[campusSeason()].name}季|Season.tsx|option|元素保留
26. {scenery[s].title}|Season.tsx|option|元素保留
27. {`收藏${spot.name}`}|food/FoodPage.tsx|button|一致
28. {item}|food/FoodPage.tsx|button|一致
29. {spot.approximate ? spot.place.name : '地图定位'}|food/FoodPage.tsx|Link|一致
30. {copy==='done'? Check size={14}/ : Copy size={14}/ }复制美团搜索词|food/FoodPage.tsx|button|一致
31. "选择出发地标"|food/FoodPage.tsx|select|一致
32. {p.name}|food/FoodPage.tsx|option|元素保留
33. {chosen && choices.length   1 ? '换一道' : '帮我选'}|food/FoodPage.tsx|button|一致
34. {c}|food/FoodPage.tsx|button|一致
35. 收藏 {favorites.length}|food/FoodPage.tsx|button|一致
36. "搜索美食"|food/FoodPage.tsx|input|一致
37. 看{chosen.approximate?'集合点':'地图'}|food/FoodPage.tsx|Link|一致
38. "关闭推荐"|food/FoodPage.tsx|button|一致
39. 查看全部|food/FoodPage.tsx|button|一致
40. 查看推荐来源|food/FoodPage.tsx|summary|元素保留
41. {label}↗|food/FoodPage.tsx|a|一致
42. strong  Utensils size={14}/ 附近美食 · 查看全部 {list.length} 处 ChevronRight si|food/NearbyFood.tsx|Link|一致
43. h2  {staff ? '审核员登录' : ( {|gallery/Access.tsx|form|一致
44. "name"|gallery/Access.tsx|input|元素保留
45. "email"|gallery/Access.tsx|input|一致
46. "code"|gallery/Access.tsx|input|元素保留
47. { mode === 'login' ? '请输入密码' : '至少 10 位，包含字母和数字'|gallery/Access.tsx|input|元素保留
48. "confirm"|gallery/Access.tsx|input|元素保留
49. 动态验证器|gallery/Access.tsx|summary|元素保留
50. "动态验证码"|gallery/Access.tsx|input|元素保留
51. 用户协议与隐私政策|gallery/Access.tsx|summary|元素保留
52. "agree"|gallery/Access.tsx|input|元素保留
53. {busy ? '提交中…' : reg ? '注册'|gallery/Access.tsx|button|元素保留
54. {v}|gallery/Access.tsx|button|一致
55. 游客登录 · 立即体验|gallery/Access.tsx|button|一致
56. 登录|gallery/Access.tsx|button|一致
57. 关闭|gallery/Access.tsx|button|一致
58. 账户安全 · 绑定动态验证器|gallery/Access.tsx|summary|元素保留
59. {factor && (     img src={factor.qr} width={192} a|gallery/Access.tsx|form|一致
60. "再次确认邮箱"|gallery/Access.tsx|input|元素保留
61. "当前密码"|gallery/Access.tsx|input|元素保留
62. "六位动态码"|gallery/Access.tsx|input|元素保留
63. {factor ? '验证绑定' : '生成二维码'}|gallery/Access.tsx|button|元素保留
64. small  0{i + 1} / {scenery[s].name}季  /small  s|gallery/CampusFilm.tsx|Link|一致
65. 四季取景 · 展开 3D 校园胶片|gallery/Gallery.tsx|summary|元素保留
66. {t}|gallery/Gallery.tsx|button|一致
67. {p.liked ? '♥' : '♡'}{p.likes}|gallery/Gallery.tsx|button|一致
68. 举报|gallery/Gallery.tsx|button|一致
69. 编辑|gallery/Gallery.tsx|button|一致
70. 删除|gallery/Gallery.tsx|button|一致
71. button className="cv-primary" {parent ? '回复' : '发表'} /button|gallery/Gallery.tsx|form|一致
72. "分享你在这里的校园记忆……"|gallery/Gallery.tsx|textarea|元素保留
73. {parent ? '回复' : '发表'}|gallery/Gallery.tsx|button|元素保留
74. 回复|gallery/Gallery.tsx|button|一致
75. 查看原处|gallery/Gallery.tsx|button|一致
76. {expanded === p.id ? '收起' : '回复'}· {p.replies}|gallery/Gallery.tsx|button|一致
77. 上一页|gallery/Gallery.tsx|button|一致
78. 下一页|gallery/Gallery.tsx|button|一致
79. b {p.title} /b|gallery/Gallery.tsx|button|一致
80. {nameOf(p.place)}|gallery/Gallery.tsx|button|一致
81. {p.avatar}{p.name}|gallery/Gallery.tsx|button|一致
82. {p.liked ? '♥' : '♡'}{p.likes}|gallery/Gallery.tsx|button|一致
83. 留言 {p.comments}|gallery/Gallery.tsx|button|一致
84. × 关闭|gallery/Gallery.tsx|button|一致
85. 上一张|gallery/Gallery.tsx|button|一致
86. 下一张|gallery/Gallery.tsx|button|一致
87. {scale === 1 ? '放大' : '还原'}|gallery/Gallery.tsx|button|一致
88. {nameOf(p.place)}↗|gallery/Gallery.tsx|button|一致
89. {p.avatar}{p.name}|gallery/Gallery.tsx|button|一致
90. b {['🥇', '🥈', '🥉'][i]    i + 1} /b {e.cover && (  img wi|gallery/Gallery.tsx|button|一致
91. button 保存资料 /button  button type="button" onClick={|gallery/Gallery.tsx|form|一致
92. "头像表情"|gallery/Gallery.tsx|input|元素保留
93. "昵称"|gallery/Gallery.tsx|input|元素保留
94. "个性签名"|gallery/Gallery.tsx|input|元素保留
95. 保存资料|gallery/Gallery.tsx|button|元素保留
96. 退出登录|gallery/Gallery.tsx|button|一致
97. 全部已读 · {me.unread}|gallery/Gallery.tsx|button|一致
98. 作品|gallery/Gallery.tsx|button|一致
99. {f ? '✦ ' : '○ '}{p.name}{f && new Date(f.first).toLocaleDateString()}|gallery/Gallery.tsx|button|一致
100. 登录或注册|gallery/Gallery.tsx|button|一致
101. 邮箱登录|gallery/Gallery.tsx|Link|一致
102. 登录 / 注册后参与互动|gallery/Gallery.tsx|summary|元素保留
103. button 登录 /button  button id="register" 注册 /button|gallery/Gallery.tsx|form|一致
104. "用户名（至少3个字符）"|gallery/Gallery.tsx|input|元素保留
105. "密码（至少10位）"|gallery/Gallery.tsx|input|元素保留
106. 登录|gallery/Gallery.tsx|button|元素保留
107. 注册|gallery/Gallery.tsx|button|元素保留
108. {account ? '浏览校园相册' : '我的主页与足迹 ↗'}|gallery/Gallery.tsx|Link|一致
109. 全校光影广场 ↗|gallery/Gallery.tsx|Link|一致
110. {upload ? '收起上传' : '📷 上传我的照片'}|gallery/Gallery.tsx|button|一致
111. 查看全部照片|gallery/Gallery.tsx|button|一致
112. "搜索地标"|gallery/Gallery.tsx|input|一致
113. {p.name}|gallery/Gallery.tsx|option|元素保留
114. "排序"|gallery/Gallery.tsx|select|一致
115. { [ '推荐',|gallery/Gallery.tsx|option|元素保留
116. option value="" 全部标签 /option {tags.map((t) =  (|gallery/Gallery.tsx|select|一致
117. 全部标签|gallery/Gallery.tsx|option|元素保留
118. {t}|gallery/Gallery.tsx|option|元素保留
119. "拍摄年份"|gallery/Gallery.tsx|input|一致
120. "最低赞数"|gallery/Gallery.tsx|input|一致
121. × {items[0]?.name}的公开作品|gallery/Gallery.tsx|button|一致
122. label  {post ? '添加图片' : '选择照片'}  input type="|gallery/GuestGallery.tsx|form|一致
123. {post ? '添加图片' : '选择照片'}|gallery/GuestGallery.tsx|input|一致
124. 移除图片|gallery/GuestGallery.tsx|button|一致
125. {post ? '帖子标题' : '照片标题'}|gallery/GuestGallery.tsx|input|元素保留
126. {post ? '帖子正文' : '照片描述'}|gallery/GuestGallery.tsx|textarea|元素保留
127. "place"|gallery/GuestGallery.tsx|select|元素保留
128. {t}|gallery/GuestGallery.tsx|option|元素保留
129. {p.name}|gallery/GuestGallery.tsx|option|元素保留
130. {edit ? '保存修改' : post ? '发布帖子' : '发布照片'}|gallery/GuestGallery.tsx|button|元素保留
131. 取消|gallery/GuestGallery.tsx|button|一致
132. "guest-image"|gallery/GuestGallery.tsx|button|一致
133. button 关闭大图 /button|gallery/GuestGallery.tsx|dialog|一致
134. 关闭大图|gallery/GuestGallery.tsx|button|元素保留
135. {nameOf(i.place)}|gallery/GuestGallery.tsx|Link|一致
136. {i.liked ? '♥' : '♡'}{Number(i.liked)}|gallery/GuestGallery.tsx|button|一致
137. 评论 {i.notes.length}|gallery/GuestGallery.tsx|button|一致
138. 编辑|gallery/GuestGallery.tsx|button|一致
139. 删除|gallery/GuestGallery.tsx|button|一致
140. 回复|gallery/GuestGallery.tsx|button|一致
141. 删除评论|gallery/GuestGallery.tsx|button|一致
142. 回复 {author(target.mine, user)}×|gallery/GuestGallery.tsx|button|一致
143. "分享你在这里的校园记忆……"|gallery/GuestGallery.tsx|textarea|一致
144. {target ? '发送回复' : '发表评论'}|gallery/GuestGallery.tsx|button|一致
145. 修改昵称和头像|gallery/GuestGallery.tsx|summary|元素保留
146. select name="avatar" aria-label="头像" defaultValue={user.avatar}|gallery/GuestGallery.tsx|form|一致
147. "头像"|gallery/GuestGallery.tsx|select|元素保留
148. {a}|gallery/GuestGallery.tsx|option|元素保留
149. "昵称"|gallery/GuestGallery.tsx|input|元素保留
150. 保存资料|gallery/GuestGallery.tsx|button|元素保留
151. {a}|gallery/GuestGallery.tsx|button|一致
152. {t}|gallery/GuestGallery.tsx|button|一致
153. 📍 {nameOf(id)}|gallery/GuestGallery.tsx|Link|一致
154. "写下你的地标点评"|gallery/GuestGallery.tsx|textarea|一致
155. 发表点评|gallery/GuestGallery.tsx|button|一致
156. {post ? '写帖子' : '上传我的照片'}|gallery/GuestGallery.tsx|button|一致
157. 摄影广场与论坛 ↗|gallery/GuestGallery.tsx|Link|一致
158. 个人中心 ↗|gallery/GuestGallery.tsx|Link|一致
159. h2 管理员与审核员登录 /h2 {!factor ? (     label|gallery/PagesStaff.tsx|form|一致
160. "email"|gallery/PagesStaff.tsx|input|元素保留
161. "password"|gallery/PagesStaff.tsx|input|元素保留
162. "code"|gallery/PagesStaff.tsx|input|元素保留
163. 返回登录|gallery/PagesStaff.tsx|button|一致
164. {busy ? '验证中…' : factor ? '验证并进入后台' : '登录'}|gallery/PagesStaff.tsx|button|元素保留
165. "cv-pin"|gallery/PhotoLayer.tsx|button|一致
166. 📷 {p.group.reduce((sum, a) =  sum + a.total, 0)}{p.group.length   1 ? '|gallery/PhotoLayer.tsx|button|一致
167. {places.find((t) =  t.id === s.place)?.name}· {s.total}|gallery/PhotoLayer.tsx|button|一致
168. {t}|gallery/Preview.tsx|button|一致
169. {action}· 登录体验|gallery/Preview.tsx|button|一致
170. 去科大光影看看 ↗|gallery/Preview.tsx|Link|一致
171. 去校园相册 ↗|gallery/Preview.tsx|Link|一致
172. 登录体验科大光影|gallery/Preview.tsx|button|一致
173. "查找校园地标"|gallery/Preview.tsx|input|一致
174. strong {places.find((p) =  p.id === id)?.name} /strong  span {hint} /sp|gallery/Preview.tsx|Link|一致
175. {b}|gallery/Preview.tsx|button|一致
176. {v}|gallery/Review.tsx|button|一致
177. 刷新|gallery/Review.tsx|button|一致
178. 退出|gallery/Review.tsx|button|一致
179. "状态"|gallery/Review.tsx|select|一致
180. {states[k]}|gallery/Review.tsx|option|元素保留
181. "地标"|gallery/Review.tsx|select|一致
182. 所有地标|gallery/Review.tsx|option|元素保留
183. {p.name}|gallery/Review.tsx|option|元素保留
184. "上传日期"|gallery/Review.tsx|input|一致
185. {pages ? (  Suspense   S|gallery/Review.tsx|button|一致
186. {p.featured ? '取消精选' : '设为精选'}|gallery/Review.tsx|button|一致
187. div className="cv-row"  {Object.entries({|gallery/Review.tsx|form|一致
188. "选择原因或填写自定义意见"|gallery/Review.tsx|input|元素保留
189. {v}|gallery/Review.tsx|button|元素保留
190. {x}|gallery/Review.tsx|option|元素保留
191. {v}|gallery/Review.tsx|button|一致
192. {m.role === 'user' ? '授予审核' : '取消审核'}|gallery/Review.tsx|button|一致
193. {m.suspended ? '恢复' : '停用'}|gallery/Review.tsx|button|一致
194. h3 热度权重与徽章门槛 /h3 {[ ...['发布', '点赞', '互动人数'],|gallery/Review.tsx|form|一致
195. {i   3 ? 'weight' : 'goal'}|gallery/Review.tsx|input|元素保留
196. 保存规则|gallery/Review.tsx|button|元素保留
197. 第一页|gallery/Review.tsx|button|一致
198. 下一页|gallery/Review.tsx|button|一致
199. fieldset disabled={busy}  {!place && (|gallery/Upload.tsx|form|一致
200. "搜索并选择地标"|gallery/Upload.tsx|input|元素保留
201. option|gallery/Upload.tsx|option|元素保留
202. 选择或拖入照片 · 最多9张|gallery/Upload.tsx|input|一致
203. 拍照|gallery/Upload.tsx|input|一致
204. 前移|gallery/Upload.tsx|button|一致
205. 移除|gallery/Upload.tsx|button|一致
206. "作品标题"|gallery/Upload.tsx|input|元素保留
207. "说说这张照片的故事"|gallery/Upload.tsx|textarea|元素保留
208. "taken"|gallery/Upload.tsx|input|元素保留
209. "tags"|gallery/Upload.tsx|input|元素保留
210. "rights"|gallery/Upload.tsx|input|元素保留
211. 提交 {files.length}张照片|gallery/Upload.tsx|button|元素保留
212. {stage =1+index%4? Suspense fallback={ Massing w={width} d={depth}/ }|scene/CampusBuildings.tsx|group|一致
213. instancedMesh|scene/CampusDistricts.tsx|instancedMesh|一致
214. group|scene/CampusDistricts.tsx|group|一致
215. group|scene/CampusLandscapes.tsx|group|一致
216. group|scene/CampusLandscapes.tsx|group|一致
217. group|scene/CampusLandscapes.tsx|group|一致
218. {settings?    LakeWater edge={edge} high={settings.high} dusk={se|scene/CampusScene.tsx|group|一致
219. instancedMesh ref={trunks} args={[undefined,undefined,treePositions.len|scene/CampusScene.tsx|group|一致
220. {place.name}|scene/CampusScene.tsx|button|一致
221. group|scene/CampusScene.tsx|group|一致
222. Suspense fallback={null}  Pavilion/  /Suspense|scene/CampusScene.tsx|group|一致
223. group|scene/CampusScene.tsx|group|一致
224. group|scene/CampusScene.tsx|group|一致
225. mesh|scene/CampusScene.tsx|mesh|一致
226. {Array.from({length:cols*rows},(_,j)=  group key={j} position={[(j%cols-|scene/Courts.tsx|group|一致
227. {editMode &&  mesh position={[0, 0.12, 0]}  boxGeometry args={[1, 0.08,|scene/EditableGroup.tsx|group|一致
228. group scale={[legacy?.scaleX??1,1,legacy?.scaleZ??1]}   grou|scene/LocalLandmarks.tsx|group|一致
229. {id==='satellite'? Detailed distances={[0,118]} hysteresis={.08}|scene/LocalLandmarks.tsx|group|一致
230. 重新加载|scene/MapPage.tsx|button|一致
231. {guest?'游客中心':'登录或个人中心'}|scene/MapPage.tsx|button|一致
232. "返回首页"|scene/MapPage.tsx|Link|一致
233. {item.name}|scene/MapPage.tsx|button|一致
234. "搜索校园地点"|scene/MapPage.tsx|input|一致
235. 观景|scene/MapPage.tsx|button|一致
236. "切换昼夜 (N)"|scene/MapPage.tsx|button|一致
237. 保存照片|scene/MapPage.tsx|button|一致
238. 退出观景|scene/MapPage.tsx|button|一致
239. 官网全景|scene/MapPage.tsx|button|一致
240. span  strong {item.name} /strong  small {item.category} /small  /span|scene/MapPage.tsx|button|一致
241. "关闭地点详情"|scene/MapPage.tsx|button|一致
242. {reference.title}↗|scene/MapPage.tsx|a|一致
243. {scene.name}↗|scene/MapPage.tsx|a|一致
244. "关闭官网全景目录"|scene/MapPage.tsx|button|一致
245. "搜索官网全景"|scene/MapPage.tsx|input|一致
246. "全景分类"|scene/MapPage.tsx|select|一致
247. 全部分类|scene/MapPage.tsx|option|元素保留
248. {category}|scene/MapPage.tsx|option|元素保留
249. strong {scene.name} ↗ /strong  small {scene.category} /small|scene/MapPage.tsx|a|一致
250. {`定位${scene.name}`}|scene/MapPage.tsx|button|一致
251. 进入官网全景 ↗|scene/MapPage.tsx|a|一致
252. 官网校园地图 ↗|scene/MapPage.tsx|a|一致
253. "照片图层"|scene/MapPage.tsx|button|一致
254. {overhead?"恢复鸟瞰":"正上方俯视"}|scene/MapPage.tsx|button|一致
255. "放大"|scene/MapPage.tsx|button|一致
256. "缩小"|scene/MapPage.tsx|button|一致
257. "重置视角"|scene/MapPage.tsx|button|一致
258. {labels ? '隐藏地点标签' : '显示地点标签'}|scene/MapPage.tsx|button|一致
259. "切换全屏"|scene/MapPage.tsx|button|一致
260. "切换昼夜 (N)"|scene/MapPage.tsx|button|一致
261. "画质"|scene/MapPage.tsx|select|一致
262. 节能画质|scene/MapPage.tsx|option|元素保留
263. 均衡画质|scene/MapPage.tsx|option|元素保留
264. 精细画质|scene/MapPage.tsx|option|元素保留
265. {editMode?'退出编辑':'编辑地图'}|scene/MapPage.tsx|button|一致
266. option value="" 选择后点击地图 /option  option value="tree" 树木 /option {places|scene/MapPage.tsx|select|一致
267. 选择后点击地图|scene/MapPage.tsx|option|元素保留
268. 树木|scene/MapPage.tsx|option|元素保留
269. {place.name}|scene/MapPage.tsx|option|元素保留
270. 路灯|scene/MapPage.tsx|option|元素保留
271. 涵虚阁|scene/MapPage.tsx|option|元素保留
272. 六角亭|scene/MapPage.tsx|option|元素保留
273. 桥梁|scene/MapPage.tsx|option|元素保留
274. 预览比例 {Math.round(modelScale*100)}%|scene/MapPage.tsx|input|一致
275. 横向尺寸|scene/MapPage.tsx|input|一致
276. 纵向尺寸|scene/MapPage.tsx|input|一致
277. 方向|scene/MapPage.tsx|input|一致
278. 撤销|scene/MapPage.tsx|button|一致
279. 重做|scene/MapPage.tsx|button|一致
280. 导出布局|scene/MapPage.tsx|button|一致
281. 导入布局|scene/MapPage.tsx|input|一致
282. © OpenStreetMap 贡献者|scene/MapPage.tsx|a|一致
283. {name}|scene/WalkPanel.tsx|button|一致
284. div className="avatar-angle" {['左侧','正面','右侧'].map((name,i)=|scene/WalkPanel.tsx|input|一致
285. {busy?'生成中…':'选择单人正脸照'}|scene/WalkPanel.tsx|button|一致
286. {name+' · '+title}|scene/WalkPanel.tsx|button|一致
287. 取消|scene/WalkPanel.tsx|button|一致
288. 恢复默认|scene/WalkPanel.tsx|button|一致
289. 应用造型|scene/WalkPanel.tsx|button|一致
290. 照片生成学生形象|scene/WalkPanel.tsx|button|一致
291. {name}|scene/WalkPanel.tsx|button|一致
292. {name}|scene/WalkPanel.tsx|button|一致
293. 人物漫游|scene/WalkPanel.tsx|button|一致
294. form onSubmit={e= {e.preventDefault();if(e.currentTarget.querySelector(|scene/WalkPanel.tsx|dialog|一致
295. button type="button" aria-label="取消漫游" onClick={()= modal.current?.clos|scene/WalkPanel.tsx|form|一致
296. "取消漫游"|scene/WalkPanel.tsx|button|一致
297. "输入昵称，或以「同学」加入"|scene/WalkPanel.tsx|input|一致
298. {soloOnly?'单人探索':'进入校园'}|scene/WalkPanel.tsx|button|元素保留
299. "移动摇杆"|scene/WalkPanel.tsx|div|一致
300. "关闭聊天"|scene/WalkPanel.tsx|button|一致
301. 附近所有人|scene/WalkPanel.tsx|button|一致
302. {room.friends.has(id)&&'★ '}{display(id)}{room.unread.has(id)&& em 新 /em|scene/WalkPanel.tsx|button|一致
303. 看向对方|scene/WalkPanel.tsx|button|一致
304. 加好友|scene/WalkPanel.tsx|button|一致
305. 合影|scene/WalkPanel.tsx|button|一致
306. button aria-label="发送消息" disabled={!enabled  !draft.trim()}  Send size=|scene/WalkPanel.tsx|form|一致
307. {target?'私聊消息':'附近消息'}|scene/WalkPanel.tsx|input|一致
308. "发送消息"|scene/WalkPanel.tsx|button|元素保留
309. {dest.name}· 立即打卡|scene/WalkPanel.tsx|button|一致
310. {dest.name}· {Math.ceil(distance(me,dest))}格|scene/WalkPanel.tsx|button|一致
311. "关闭校园生活"|scene/WalkPanel.tsx|button|一致
312. 活动|scene/WalkPanel.tsx|button|一致
313. 打卡 {room.collected.size}/{stamps.length}|scene/WalkPanel.tsx|button|一致
314. 好友 {room.contacts.size}|scene/WalkPanel.tsx|button|一致
315. 美食|scene/WalkPanel.tsx|button|一致
316. "搜索附近美食"|scene/WalkPanel.tsx|input|一致
317. 指引 · {Math.ceil(distance(me,spot.target))}格|scene/WalkPanel.tsx|button|一致
318. {me.bike?'下车步行':'骑自行车'}|scene/WalkPanel.tsx|button|一致
319. {seated?'起身':room.closeToSeat?'坐下休息':'寻找长椅'}|scene/WalkPanel.tsx|button|一致
320. {actions[action]}|scene/WalkPanel.tsx|button|一致
321. {d =stampRadius&&!done?'打卡':`指引 · ${Math.ceil(d)} 格`}|scene/WalkPanel.tsx|button|一致
322. 找好友|scene/WalkPanel.tsx|button|一致
323. {removing===key?'确认解除':'解除'}|scene/WalkPanel.tsx|button|一致
324. 保存合影|scene/WalkPanel.tsx|button|一致
325. 返回漫游|scene/WalkPanel.tsx|button|一致
326. 集合点|scene/WalkPanel.tsx|button|一致
327. {room.first?'第三人称':'第一人称'}|scene/WalkPanel.tsx|button|一致
328. 退出|scene/WalkPanel.tsx|button|一致
329. 同意|scene/WalkPanel.tsx|button|一致
330. 婉拒|scene/WalkPanel.tsx|button|一致
331. 换装|scene/WalkPanel.tsx|button|一致
332. {waving?'挥手中':'挥手'}|scene/WalkPanel.tsx|button|一致
333. 校园生活|scene/WalkPanel.tsx|button|一致
334. {room.self.bike?'下车':'起身'}|scene/WalkPanel.tsx|button|一致
335. 附近聊天 {!!room.unread.size&& em aria-label="未读私聊" {room.unread.|scene/WalkPanel.tsx|button|一致
336. "关闭换装"|scene/WalkPanel.tsx|button|一致
