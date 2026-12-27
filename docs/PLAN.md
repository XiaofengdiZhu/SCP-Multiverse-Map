# 预览版实施计划
1. 使用本地托管的 Three.js ES 模块及 OrbitControls，免构建。考察 Needle Engine 后，首版无需编辑器或组件导出流程。预览阶段采用参数化几何。精修使用 Blender 5.2 和 MCP for Blender 2.11（协议 23）。环境声使用 Web Audio 滤波噪声。
2. 并行制作世界树、微缩对象、图像位置与条目数据。统一坐标 x=(像素x-857)/140，y=(2050-像素y)/140，z 朝观察者。
3. 集成 Canvas HUD、镜头与选取、双语、环境声。测试桌面和手机视口，记录缺口。本地预览，不部署。
4. 依据 [PRD 制作等级](PRD.md#对象制作等级) 进入逐对象精修。深红之王先检查地图及流传形象，保留可编辑源文件，完成网页集成后等待用户在 Blender 中验收再提交。

参考 https://mcp-for-blender.com/ 、https://engine.needle.tools/docs/technical-overview/ 、https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay

