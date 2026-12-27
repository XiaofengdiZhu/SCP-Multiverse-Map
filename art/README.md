# 深红之王 · Khahrahk

## 参考与取舍

- 原图 `refs/Possible Map of The SCP Multiverse.jpg` 的树根下方，王从红色区域探出上身，画面右手一侧举剑，剑尖伸向树干，颈后连有锁链。沿用举剑手势、树根关系及不完整的下身轮廓。
- 用户提供的 `temp/谷歌图片搜索深红之王.jpg` 汇集了多种流传形象。选用黑红细长躯干、横向多叉枝角、浮冠、无眼笑脸和尖牙。七眼放在胸腹，按三对加一只排列。与地图把黑点画在面部的处理有区别。
- 对照 [SunnyClockwork 的 SCP Pantheon](https://scp-wiki.wikidot.com/art:sunny-art-pantheon) 中的 Layered Design 和 Concept 两幅作品，参考锁链与分叉剪影。以上是本地图的造型选择，不代表唯一正典。未嵌入参考图片。发布前核对 [来源及许可](../docs/lore.md)。

## 检查与资产

- 打开 `khahrakh.blend`，初始为正交正视。空格播放 1–193 帧、24 fps 循环，观察头颅转动、浮冠起伏和下摆摆动。小键盘 0 切换检查相机，F12 使用独立灯光渲染。文件按 Git LFS 规则管理。
- `../assets/scarlet-king.glb` 为普通 Git 文件。导出时选中网格和 Motion 空对象，使用 glTF 2.0、Y Up、材质、法线和场景动画，排除检查相机和灯光。
- `../src/scarlet-king.js` 播放 GLB 内的动画，叠加专属边光与熔纹 Shader、红雾、眼部光晕和升腾的灰烬。这些实时效果需在网页检查。

## 重新生成

直接编辑源文件后可手动导出 GLB。下列开发流程会重建网格并覆盖这两个文件，先另存需要保留的手工修改。

在仓库根目录使用 Blender 5.2 和已启用的 MCP for Blender 2.11 插件。插件的定时器需要图形窗口。以独立场景启动，不要把启动脚本用于其他工作文件。PowerShell 示例中的 Blender 路径按本机调整。

```powershell
New-Item -ItemType Directory -Force temp
$env:TEMP = $env:TMP = (Resolve-Path temp).Path
Start-Process -FilePath 'D:\Blender Foundation\Blender 5.2\blender.exe' -ArgumentList '--factory-startup --addons blender_mcp --python art/start_mcp.py' -WorkingDirectory $PWD
```

窗口初始化后在同一目录执行以下命令。第一条检查插件握手，第二条通过该插件的本机套接字发送生成脚本。

```powershell
python -B -X utf8 art/bridge.py
python -B -X utf8 art/bridge.py art/scarlet_king.py
```

开发桥接仅绑定 127.0.0.1 的 19876 端口，可在 Blender 中执行 Python。仅在制作期间使用，结束后关闭该实例。网页运行不依赖此服务。

## 深红之王的中远景模型

在项目根目录使用 Blender 5.2 执行以下命令。脚本在独立后台进程读取 Git LFS 中的 `art/khahrakh.blend`，覆盖 `assets/scarlet-king-mid.glb` 和 `assets/scarlet-king-far.glb`。源文件和近景 GLB 保持原样。中景保留动画，远景合并静态部件。修改源模型后需同步重建这两档。

```powershell
$env:TEMP=$env:TMP=(Resolve-Path temp).Path
blender --background --factory-startup --python-exit-code 1 --python art/bake_lod.py
```
