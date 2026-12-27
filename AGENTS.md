# SCP-Map 协作入口

- 内容制作与审查先读 [区域制作与并行协作](docs/workflow.md)，按[计划](docs/PLAN.md)确定本轮范围。产品要求见 [PRD](docs/PRD.md)。分派时可复制[任务单](docs/workflow.md#任务单)。
- 共享同一工作区。先检查已有改动，按分工写入。多人参与同一区域时只由一人组装、导出和修改共享入口。
- 默认使用 Blender 后台模式，不主动打开前台验收窗口。安装额外软件前需用户确认，临时文件和缓存放在项目的 `temp/`。无头浏览器用 `?render=0`，保留 WebGL，按需绘制单帧。
- 运行时保持原生 JavaScript、Canvas UI、相对路径和静态托管。按[开发指南](docs/development.md)与[区域验收](docs/assets.md)验证变更。预览期不部署。
