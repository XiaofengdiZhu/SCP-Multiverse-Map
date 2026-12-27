# 预览版开发指南

使用原生 JavaScript 和相对路径 ES Modules。无需打包、运行时 CDN 或后台服务。开发时在项目根目录启动 README 所述静态服务器。

## 模块与更新

- `atlas.js` 负责初始化、导航动作、渲染循环和依赖组装。`src/camera.js` 负责镜头、飞行和投影变化检测。
- `src/core/state.js` 定义会话状态。`src/core/storage.js` 从旧键迁移到 `scp-atlas:v1:` 命名空间。浏览器拒绝存储时，本次页面内的操作仍有效。`history.js` 负责地址、导航边界和快照写入。
- `src/input/` 分发键盘和指针事件。普通 UI 用单个 pointerId 跟踪操作，飞行用独立的指针集合。文本输入、详情选择和飞行各自维护交互状态。
- `src/ui/` 包含主题、布局、基础控件及各面板。绘制和命中检测都用 CSS 像素。修改索引行高时统一调整 `theme.js` 的 `directoryStyle.row`。
- UI 按需重绘。新增异步操作更新界面后要调用 `invalidate()`。输入事件、相机变化、光标闪烁和滚动条过渡已有调度。文本缓存按内容、字体和可用宽度区分，字体加载完成后清空。
- `src/core/debug.js` 中的 `renderControls` 控制预览版设置中的调试入口。设为 false 时仍可显式用 `?render=0` 调试，保留 WebGL 和背景。

## 新增语言

1. 复制 `locales/en.js`，以语言标记命名文件。保留键名和花括号内的参数名。界面通过 `msg('copy.text')` 和 `msg('settings.particles', { count: 70 })` 读取。
2. 创建 `locales/<语言标记>.entries.js`，按节点 ID 存放条目。可从空对象开始，逐项补译。在 `locales/index.js` 注册语言标记、原生名称、按钮简称、界面消息表、条目表和资料站点根地址 `wikiBase`。切换按钮按注册顺序循环。
3. 首个语言提供默认值。标题、简介分别回退到英文字段。链接优先当前语言，再按注册顺序查找有效地址。搜索会汇总所有注册语言的名称、简介与别名。
4. 校对窄屏和长文案。未翻译的条目字段可留空。运行时缺少界面键会使用英文，正式纳入测试的语言包应补齐界面键和插值参数。

## 维护地图条目

`data.js` 提供 ID 和坐标。`catalog.js` 按默认语言生成索引与地图标签的排序。条目的显示和检索只通过 `src/core/i18n.js` 读取语言资源。

- 在 `locales/en.entries.js` 为每个节点提供英文名称。中文内容写在 `locales/zh-CN.entries.js`。同一节点使用完全相同的 ID，名称变更不影响关联。
- 每条记录使用 `name`、`description`、`aliases` 和 `slug`。缺失的字段省略。别名用竖线分隔。SCP 编号和后缀属于显示名称的一部分，资料页路径可以指向所属项目。
- `slug` 是相对该语言资料站点的页面路径。只填写已核实的地址，缺失时按语言顺序回退。来源见 [编号条目](catalog.md) 和 [宇宙观条目](lore.md)。
- 现有 `map-…` 节点的 ID 由原图标记坐标生成。修改原图标记坐标会改变 ID，需同步检查翻译、链接和已有收藏。

## 回归测试

在项目根目录运行。使用已安装的 Node.js 和 Python Playwright Chromium。测试依赖不随网页分发。

```powershell
node --test tests/core.mjs
python -B -X utf8 tests/ui.py
```

第二条命令需要本机 8712 端口的预览服务。测试在临时浏览器上下文中以 `?render=0` 启动，进程临时目录指向项目 `temp/`。测试通过拦截入口模块读取内部状态，正式页面没有测试接口。浏览器模拟不能代替实体设备和系统输入法验证。
