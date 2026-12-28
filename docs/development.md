# 预览版开发指南

使用原生 JavaScript 和相对路径 ES Modules。无需打包、运行时 CDN 或后台服务。浏览器需支持 WebGL 2。

## 本地运行

在项目根目录执行以下命令。

```powershell
python -B -m http.server 8712 --bind 127.0.0.1
```

打开[地图](http://127.0.0.1:8712/)，用 Ctrl+C 停止服务。ES 模块需要通过 HTTP 加载。另见[键鼠操作](../README.md#键鼠操作)和[静态候选包构建与验收](release.md)。

## 关于与许可

设置中的「关于」使用 Canvas 绘制。项目链接与原图链接在 `src/ui/settings.js`，双语文案在 `locales/en.js` 与 `locales/zh-CN.js`。仓库名称为 `XiaofengdiZhu/SCP-Multiverse-Map`。项目许可范围见 [LICENSE](../LICENSE)，来源见 [CREDITS.txt](../CREDITS.txt)。静态包一并保留这些文件以及第三方库的许可声明。

## 界面调试

- 本机预览可打开 http://127.0.0.1:8712/?render=0 。子目录部署时同样在路径后、# 条目编号前加 `?render=0`。例如 `./?render=0#king`。无头浏览器检查 UI 时可从此入口启动。
- 设置顶部的「隐藏 3D 对象」和「显示 3D 对象」切换绘制状态。调试参数随当前地址保留，复制条目分享链接时自动移除。
- 调试模式保留 WebGL 上下文、模型、相机和全部 Canvas 界面。世界树、沥青海、实体和粒子的动画与绘制暂停。背景只在进入该模式、调整尺寸或画质、恢复上下文时重绘。标签仍按相机投影更新。此模式仍有场景初始化、内存及界面绘制开销。

索引输入框使用 EditContext。不支持时可用键盘、粘贴或触屏英文数字键盘，中文输入法支持视浏览器而定。

## 模块与更新

- `atlas.js` 负责初始化、导航动作、渲染循环和依赖组装。`src/camera.js` 负责镜头、飞行和投影变化检测。
- `src/core/state.js` 定义会话状态。`src/core/storage.js` 从旧键迁移到 `scp-atlas:v1:` 命名空间。浏览器拒绝存储时，本次页面内的操作仍有效。`history.js` 负责地址、导航边界和快照写入。
- `src/input/` 分发键盘和指针事件。普通 UI 用单个 pointerId 跟踪操作，飞行用独立的指针集合。文本输入、详情选择和飞行各自维护交互状态。
- `src/ui/` 包含主题、布局、基础控件及各面板。绘制和命中检测都用 CSS 像素。修改索引行高时统一调整 `theme.js` 的 `directoryStyle.row`。
- UI 按需重绘。新增异步操作更新界面后要调用 `invalidate()`。输入事件、相机变化、光标闪烁和滚动条过渡已有调度。文本缓存按内容、字体和可用宽度区分，字体加载完成后清空。
- `src/core/debug.js` 中的 `renderControls` 控制预览版设置中的调试入口。设为 false 时仍可显式用 `?render=0` 调试，保留 WebGL 和背景。
- `tree.js` 生成树体及着色器，`models.js` 生成微缩场景，`abyss.js` 和 `noosphere.js` 分别处理沃无与理念圈，`atmosphere.js` 生成背景和环境声。
- `vendor/` 包含 Three.js 0.180.0 及同版本 OrbitControls、GLTFLoader 与 BufferGeometryUtils。扩展模块改用相对路径，见 [MIT 许可证](../vendor/LICENSE)。Meshopt 版本和许可见[构建说明](release.md)。
- [深红之王](http://127.0.0.1:8712/#king)等独立模型按需加载，载入期间保留微缩模型。[Blender 源文件](../art/khahrakh.blend)由 Git LFS 跟踪。详见[美术说明](../art/README.md)和[区域制作与并行协作](workflow.md)。

## 新增语言

1. 复制 `locales/en.js`，以语言标记命名文件。保留键名和花括号内的参数名。界面通过 `msg('copy.text')` 和 `msg('settings.particles', { count: 70 })` 读取。
2. 创建 `locales/<语言标记>.entries.js`，按节点 ID 存放条目。可从空对象开始，逐项补译。在 `locales/index.js` 注册语言标记、原生名称、按钮简称、界面消息表、条目表和资料站点根地址 `wikiBase`。切换按钮按注册顺序循环。
3. 首个语言提供默认值。标题、简介分别回退到英文字段。链接优先当前语言，再按注册顺序查找有效地址。搜索会汇总所有注册语言的名称、简介与别名。
4. 校对窄屏和长文案。未翻译的条目字段可留空。运行时缺少界面键会使用英文，正式纳入测试的语言包应补齐界面键和插值参数。

## 维护地图条目

标注依据是 diogene_s 的[原图](https://www.reddit.com/r/SCP/comments/xnjuqq/a_better_drawn_possible_map_of_the_scp_multiverse/)，本地参考文件为 `refs/Possible Map of The SCP Multiverse.jpg`。中文名称可参考[中文站标签指导](https://scp-wiki-cn.wikidot.com/tag-guide)。发布前仍需核对手写标注、翻译页、各篇作者署名及许可。

`data.js` 提供 ID 和坐标。`catalog.js` 按默认语言生成索引与地图标签的排序。条目的显示和检索只通过 `src/core/i18n.js` 读取语言资源。

- 在 `locales/en.entries.js` 为每个节点提供英文名称。中文内容写在 `locales/zh-CN.entries.js`。同一节点使用完全相同的 ID，名称变更不影响关联。
- 每条记录使用 `name`、`description`、`aliases` 和 `slug`。缺失的字段省略。别名用竖线分隔。SCP 编号和后缀属于显示名称的一部分，资料页路径可以指向所属项目。
- `slug` 是相对该语言资料站点的页面路径。被放逐者之图书馆英文站改填 `librarySlug`，二者只填一个。仅有背景资料时在对应语言的记录中加 `related: true`。只填写已核实的地址，缺失时按语言顺序回退，按钮会注明目标语言。新增可选对象必须提供英文简介和至少一个可访问的资料页。来源见 [编号条目](catalog.md) 和 [宇宙观条目](lore.md)。
- 现有 `map-…` 节点的 ID 由原图标记坐标生成。修改原图标记坐标会改变 ID，需同步检查翻译、链接和已有收藏。

## 回归测试

在项目根目录运行。使用已安装的 Node.js 和 Python Playwright Chromium。测试依赖不随网页分发。

```powershell
node --test tests/core.mjs
python -B -X utf8 tests/ui.py
```

第二条命令需要本机 8712 端口的预览服务。测试在临时浏览器上下文中以 `?render=0` 启动，进程临时目录指向项目 `temp/`。测试通过拦截入口模块读取内部状态，正式页面没有测试接口。浏览器模拟不能代替实体设备和系统输入法验证。

## 运行时 LOD

制作规格 S、A、B、C 描述美术目标。运行时另用 0、1、2 表示远、中、近景。每帧在相机更新后调用一次 `src/lod.js` 的 `lodView.update`。按视空间深度、投影矩阵和 CSS 高度估算物体在屏幕上的尺寸，高度预算上限为 1080，画质系数分别为 0.76、1、1.15。每个独立部件保留自己的 `levels`，升档达到阈值的 108%，降档低于 88%。更新不依赖动画时钟。

- 世界树、毒蛇、沃无使用 `meshLevels` 共享顶点属性，预建不同密度的索引。新增参数曲面需核对接缝、面朝向和末端环。沃无的悬浮液滴只在近景绘制。
- 深红之王按约 7 世界单位的投影长度在 300 和 480 像素分档。选中时提高精度下限以照顾竖屏构图。远景静止并简化雾效，中景保留动画，近景开启完整材质与余烬。离开视锥后停止更新。
- 独立模型可复用 `streamLevels`。加载器按档返回 Promise，场景只挂载当前模型。已有可用模型时，中景停留超过 180 毫秒才发起中景请求。下载失败逐级回退，同次页面会话缓存已加载资产，刷新后可重新请求失败的档位。

主时间线与区域镜头的入口见 `src/placements.js`。程序化微景的批处理、分档和浏览器测试见[第四、五阶段](worlds.md)。运行本地预览服务后执行 `python -B -X utf8 tests/lod.py`。该测试以暂停模式启动，仅按需绘制单帧，比较同机位的三角形和绘制调用，并检查下载与回退行为。

独立模型在区域或条目上登记 `asset` 文件名前缀，统一经 `src/model-loader.js` 请求。直达条目从目标镜头起步，应用内导航保留镜头动画。沉浸区域切入期间延后外部模型请求，退出或远景回退也失败时解除限制。开发源码使用独立原始 GLB，候选包使用 Meshopt 和首屏分包。新增资产时参照[第六阶段验收](release.md)复测。
