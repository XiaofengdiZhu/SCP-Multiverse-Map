# 深红之王 · Khahrahk

默认使用 Blender 后台生成和检查，无需主动打开验收窗口。下文图形桥接仅用于依赖 MCP 的旧生成器。新任务参照[区域制作与并行协作](../docs/workflow.md)。

## 参考与取舍

- 原图 `refs/Possible Map of The SCP Multiverse.jpg` 的树根下方，王从红色区域探出上身，画面右手一侧举剑，剑尖伸向树干，颈后连有锁链。沿用举剑手势、树根关系及不完整的下身轮廓。
- 用户提供的 `temp/谷歌图片搜索深红之王.jpg` 汇集了多种流传形象。选用黑红细长躯干、横向多叉枝角、浮冠、无眼笑脸和尖牙。七眼放在胸腹，按三对加一只排列。与地图把黑点画在面部的处理有区别。
- 对照 [SunnyClockwork 的 SCP Pantheon](https://scp-wiki.wikidot.com/art:sunny-art-pantheon) 中的 Layered Design 和 Concept 两幅作品，参考锁链与分叉剪影。以上是本地图的造型选择，不代表唯一正典。未嵌入参考图片。发布前核对 [来源及许可](../docs/lore.md)。

## 检查与资产

- 打开 `scarlet_domain.blend` 检查完整区域。小键盘 1 正视，左侧从上到下为七柱、红城、杰瑟、七位新娘和 Sanna。原始王体单独保留在 `khahrakh.blend`。空格播放 1–193 帧、24 fps 循环，观察头颅转动、浮冠起伏和下摆摆动。小键盘 0 切换检查相机，F12 使用独立灯光渲染。文件按 Git LFS 规则管理。
- `../assets/scarlet-king.glb` 为普通 Git 文件。导出时选中网格、分组锚点和 Motion 空对象，使用 glTF 2.0、Y Up、材质、法线和场景动画，排除检查相机和灯光。
- `../src/scarlet-king.js` 播放 GLB 内的动画，叠加专属边光与熔纹 Shader、红雾、眼部光晕和升腾的灰烬。这些实时效果需在网页检查。

## 重新生成

下面的桥接脚本只重新制作王体，会覆盖 `art/khahrakh.blend`。只改区域时直接跳到下一节。两步都应先另存需要保留的手工修改。

在仓库根目录使用 Blender 5.2 和已启用的 MCP for Blender 2.11 插件。插件的定时器需要图形窗口。以独立场景启动，不要把启动脚本用于其他工作文件。PowerShell 示例假设 blender 在 PATH 中，也可以直接指定可执行文件路径。

```powershell
New-Item -ItemType Directory -Force temp
$env:TEMP = $env:TMP = (Resolve-Path temp).Path
Start-Process -FilePath (Get-Command blender -CommandType Application).Source -ArgumentList '--factory-startup --addons blender_mcp --python art/start_mcp.py' -WorkingDirectory $PWD
```

窗口初始化后在同一目录执行以下命令。第一条检查插件握手，第二条通过该插件的本机套接字发送生成脚本。

```powershell
python -B -X utf8 art/bridge.py
python -B -X utf8 art/bridge.py art/scarlet_king.py
```

开发桥接仅绑定 127.0.0.1 的 19876 端口，可在 Blender 中执行 Python。仅在制作期间使用，结束后关闭该实例。网页运行不依赖此服务。

## 深红之王区域与三档模型

在项目根目录使用 Blender 5.2 执行以下命令。脚本读取 `art/khahrakh.blend`，按 `art/scarlet_domain.py` 添加四组微缩景观，**覆盖组合场景 `art/scarlet_domain.blend` 与 `assets/scarlet-king{,-mid,-far}.glb` 三档文件**。原始王体文件保留。中近景保留王体和面具动画，近景为增补物件烘焙顶点遮蔽。远景合并王体静态部件，保留子对象锚点。

```powershell
$env:TEMP=$env:TMP=(Resolve-Path temp).Path
blender --background --factory-startup --python-exit-code 1 --python art/bake_lod.py
```

### 树根区域参考

放大原图 x=480–1100、y=2870–3470，再看 x=620–755、y=3035–3300 的文字和链条。沿左根排布四组微缩景观，相邻房屋与人物分别按可辨认的比例放大。网站中的深红侵蚀和树根始终可见。

- 七柱标注为 [SCP-2317](https://scp-wiki-cn.wikidot.com/scp-2317)。结合 [盐滩剖面图](https://ibispaint.com/art/523514152/) 和 [vinevin 的巨兽](https://www.deviantart.com/vinevin/art/Scp-2317-k-860368028)，用分层剖面容纳门、盐滩、七柱、仅余一根完整的链条和无下颌的枝角巨兽。比例已压缩。
- 楼群覆盖了部分数字，按编号轮廓、中央宫殿和深红关联推定为 [SCP-6462](https://scp-wiki.wikidot.com/scp-6462)。用空城、苍白太阳、层叠门框表现该异界，待有更清晰原稿再复核。
- [杰瑟领主](https://scp-wiki-cn.wikidot.com/lord-jeser) 取宫廷中的无面形态与皇室礼服。原图三个悬浮椭圆演绎成围绕本体移动的三张假面。
- [尘与血](https://scp-wiki-cn.wikidot.com/dust-and-blood) 中的 Sanna 和七位新娘共用树根，保留两个锚点。按原图让母亲屈膝伸手，借鉴 [Zal-Cryptid 的七人构图](https://www.deviantart.com/zal-cryptid/art/SCP-231-909014793) 中与六人分开的浅色衣饰，末位使用原图绿色标记。未嵌入参考画。

## 阿拉卡达 · Alagadda

- 原图 `refs/Possible Map of The SCP Multiverse.jpg` 在树干左侧画有圆顶城市、上方的缢王、塔台的领主与桥边的大使。以宫廷微缩景观表现相对位置，角色按可读性放大。放大核对原图后采用逆重力倒悬的姿态，颈链从穹顶向上绷紧，头朝下，双脚与衣带朝上。四位领主均保留完整身体，展示放逐前的组合。城市的承托树枝在网页中生成。
- 对照 [SCP-2264 英文原文](https://scp-wiki.wikidot.com/scp-2264) 与 [中文分部译文](https://scp-wiki-cn.wikidot.com/scp-2264) 的调查报告，采用黄天、黑星、黑海、反转楼梯、狂欢节假面、王的束缚与无面大使。参考 [SunnyClockwork 的大使和缢王](https://scp-wiki.wikidot.com/sunny-art-tales) 的额饰、冠冕、鸦群、吊索，尤其是 [The Hanged King](https://www.deviantart.com/sunnyclockwork/art/The-Hanged-King-536524581) 中的缠带、利齿、颈枷、斜悬王冠与抬手姿态，以及 [Saltywater 的面具领主](https://scp-wiki.wikidot.com/saltywater-art) 的四色区分。模型和程序化环境自行制作，网页未嵌入原画。发布前按 [资料与许可](../docs/lore.md) 复核署名、授权。
- 使用上文的专用 Blender 会话执行 `python -B -X utf8 art/bridge.py art/alagadda.py`。会重建三档 GLB 并写入 `art/alagadda.blend`，先备份手工修改。通用造型、材质和近景顶点遮蔽烘焙工具在 `art/atelier.py`。导出坐标为右、上、面向观察者，分组原点与 `src/regions.js` 保持同步。
- Blender 保留近景资产。乌鸦在城市上空盘旋，缢王手中没有停鸦。天空、海面、远方建筑剪影和鸦群由网页 `src/court-sky.js` 绘制。检查入口和操作见 [区域验收](../docs/assets.md)。
