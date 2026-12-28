# 第四、五阶段 · 地图对象与验收

当前本地预览有 274 个索引入口。272 个在图上有位置，其中 37 个由独立主体或区域呈现，97 个为微型场景或立体图标，138 个用带轨道的球形标记表示。SCP-6000 和毒蛇从两个角度观看同一蛇首。数字按条目统计，共用场景只生成一次。SCP-239、SCP-999 继续接受旧链接，显示档案及全景。

## 基金会徽章

原图放大范围按左、上、右、下记录。[欢乐基金会](http://127.0.0.1:8712/#map-982-1181)（892,1131,1072,1231）取紫红色，[多元宇宙基金会](http://127.0.0.1:8712/#map-1569-391)（1479,341,1659,441）取金色，[元基金会](http://127.0.0.1:8712/#map-1431-778)（1341,728,1521,828）取蓝色。金色标记中可见徽标，其余两处沿用同一造型。多元宇宙基金会的译名取自 [SCP-4800 中文译文](https://scp-wiki-cn.wikidot.com/scp-4800)中的联盟名称。

`src/worlds/foundation.js` 参照 [SCP Foundation (emblem).svg](https://commons.wikimedia.org/wiki/File:SCP_Foundation_(emblem).svg) 的比例重绘双面浮雕，增加彩色珐琅、倒角、灯条和铆钉。原标志由 far2 设计，高清版由 Aelanna 制作，矢量版贡献者见文件历史。徽章改编沿用 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)。三处共享实例化几何，远景切换为对应颜色的信标。

## A 级模型与地狱枝

- [The Worm](http://127.0.0.1:8712/#map-1497-1259) 对照原图 (1340,1120,1660,1450) 放大两倍。紫色躯干由左上向右下收尖，四条附肢朝左。按 [WMDD 的提案](https://scp-wiki.wikidot.com/wmdd-s-proposal)，基金会只能观察到时间线被破坏的过程。参考 [Zal-Cryptid 的 Project Palisade](https://www.deviantart.com/zal-cryptid/art/SCP-001-Project-Palisade-937236657) 的分节、环齿和星空球，保留原图朝向及四肢。每条附肢有独立动画，三颗逐渐缩小的世界和粒子流汇入口器。这是视觉演绎。
- [SCP-5005](http://127.0.0.1:8712/#scp-5005) 对照 (125,1970,265,2120) 放大四倍，鱼头朝左，紫色鱼身、背上聚落和高处悬灯沿用原图。[勘探记录](https://scp-wiki.wikidot.com/scp-5005)记载了乳白色眼睛、受侵蚀的遗骸和发光诱饵。参考 [Zal-Cryptid 的 Lamplight](https://www.deviantart.com/zal-cryptid/art/SCP-5005-886967495) 的弯曲灯柄、残鳍和灯下建筑群，保留地图中较短的身体。鱼身静止，灯器脉动，屋顶上方飘雪。两张画仅供造型研究，未分发或贴入模型。
- [SCP-4661](http://127.0.0.1:8712/#scp-4661) 对照 (974,1810,1250,2020) 放大两倍，红枝上下均有尖刺。`tree.js` 用专属顶点属性沿枝根过渡到红色，独立于深红之王的侵蚀场。新增尖刺后还原随机种子。

两套模型沿用微缩对象坐标、标签和批处理占位。按投影尺寸，68 像素开始请求远档，117 和 204 像素为中近档分界，切换有滞回。载入失败时保留可用档位或批处理占位。`src/worlds/frontiers.js` 控制局部材质、时钟和粒子。模型查看器展示原始 GLB 及其动画，地图另加鳞片、光晕、飘雪和被吞噬的世界。

| 模型查看器 | 远 / 中 / 近三角形 | 远 / 中 / 近字节 |
| --- | --- | --- |
| [The Worm](http://127.0.0.1:8712/viewer.html?model=map-1497-1259) | 2766 / 10786 / 33972 | 59960 / 252804 / 757700 |
| [SCP-5005](http://127.0.0.1:8712/viewer.html?model=scp-5005) | 3022 / 7694 / 13214 | 93632 / 274956 / 433892 |

在项目根目录用 Blender 后台参数 `--background --factory-startup --python-exit-code 1 --python art/build_frontiers.py` 重建。脚本会覆盖 `art/worm.blend`、`art/lamplight.blend` 和对应六个 GLB，手工修改需先另存。使用 `python -B -X utf8 art/check_assets.py worm lamplight` 校验，`tests/lod.py` 覆盖进退分档、停表、离屏隐藏和下载失败。已检查中性光、桌面地图正背面与手机模拟竖屏，未做移动真机测试。

## 独立区域

- [世界树](tree.md)使用半透明树体、流光、分枝和风动树冠。根部增加 Nevermeant 和东侧长根，收窄王座外的侵蚀。
- [毒蛇与馆舍](serpent.md)使用连续蛇身、书廊、眼睛、吐信与两处独立建筑。后台 Blender 只用于复核同源几何。
- [沃无与第一海托世残骸](abyss.md)覆盖沥青海、黑白上涌物、残骸和 Unreality。
- [理念圈](noosphere.md)包括两层膜、SCP-3125、SCP-5800、其他概念结构与拉长的人形。
- [来世](afterlife.md)包括戈比尼克三月、森林、倒生树、死之三兄弟等九个机位。

## 区域地名

24 个区域分两层显示，地名与普通标签共用屏幕空间，全景为主要对象保留至少四个普通标签名额。

- 左上叙事层的 US、Readers and Authors、Middle Authors、The SCP Multiverses、Lower Narratives 共用全组取景，各自保留档案与点击入口。顶部的“我们”和“读者与作者”由 `beside` 关联，按当前语言的字宽居中排版。
- 全景优先显示 Nevermeant 与 Void（共用曲线，分两行独立点选）、Great Wastes、Local Branch and Clusters、Dreas、The Palisade、Mainline、Our Noosphere、Other Noospheres、Alagadda、Corbenic、Remains of the First Hytoth 和 Voru。
- 拉近后逐渐显示 Tumulus、Baseline、Adjacent Spaces、Other Noospheric Constructs、Adlivun 和 Unreality。The Wanderers’ Library 使用普通对象标签。高密度模式在更远处显示这组地名。屏幕空间不足或树干遮挡时会省略部分名称。

地名和模型共享索引 ID，保留原有收藏及链接。关闭标签时仍能点选近处模型。

- 在 `src/areas.js` 中按 ID 登记三维二次曲线的三个控制点（相对模型锚点）、样式和可选的区域取景尺寸。已有独立镜头的对象沿用原取景，次级地名设置 `detail: true`。取景使用世界单位，点击模型的范围沿用其自身尺寸。
- 多行名称在各语言的条目内配置 `areaLines`。未配置时采用该语言的完整名称，名称缺失时按英文条目排版。Great Wastes 暂保留英文。
- `src/ui/area-labels.js` 在 Canvas 投影曲线，沿七个采样点检测树皮遮挡。区域地名与普通标签共用面板避让，按字形留出空间。近景淡出，进入阿拉卡达后隐藏。用 `tests/worlds.py` 检查三种屏幕布局下的鼠标和触屏点选。

## 微缩对象与参考

按原图 1714 × 4096 的左、上、右、下像素记录。先看整图，在放大局部核对标注和方向。编号对应的中英文资料、署名与许可见[档案目录](catalog.md)，另有[宇宙观资料](lore.md)及[十五个细节的考据](serpent.md#第五阶段补充微景)。所有几何、纹理和着色在本地生成，未引入网络图像或第三方模型。缩略造型用物件、情节或图中符号识别条目，颜色和底座是展示设计。

| 区域 | 构图与取舍 |
| --- | --- |
| 左上叙事层 (0,0,440,435) | [SCP-3812](https://scp-wiki.wikidot.com/scp-3812) 采用原图紫色张臂屈腿人影，位于最上方两个分隔面之间。`src/worlds/narratives.js` 中的四个半透明分隔面合并为一次绘制，叙事层靠近树冠深度，左侧金色回纹沿书脊延伸。SCP-3812 位于上方两个分隔面正中。Middle Authors 下方左侧为 SCP-5500，右侧为 3812's Author，以打字机和紫色稿纸表示。四个下层条目按原图排成两列。新增的 The SCP Multiverses 用交错轨道表示，SCP-3812 作为相关资料。书页分别搭配 Fred、侦探帽、长矛盾牌、七重黑刺，区分角色与[反叙事](https://scp-wiki.wikidot.com/scp-2747)。SCP-5500 沿用目前站点的听觉档案，未将原图其他作者名字当作其人物。 |
| 西侧树冠 (0,430,985,1210) | [SCP-3333](https://scp-wiki.wikidot.com/scp-3333) 叠起三座瞭望室，SCP-354 红池与仪式林使用同一套树和浮岩。SCP-093 使用红碟和刻痕。塔层数与树木数量均为缩略表达。 |
| 东冠和主时间线 (965,235,1714,1010)、(953,950,1660,1680) | 按手绘图把 Mainline 处理成金色恒星，程序化热斑、日珥和三条星尘臂随时钟运动。周围密集圆点使用有轮廓线的球体，色调、斜环与刻度按 ID 稳定生成，不推测代号所指的地理环境。SCP-2935 取原图骷髅，SCP-173 用收容室与视线，SCP-5000 用空装甲，SCP-2000 用分层设施，SCP-6416 用拼块。未复刻原站雕塑照片。 |
| 树干两侧 (0,1100,710,2140)、(960,1680,1714,2620) | [SCP-1762](https://scp-wiki.wikidot.com/scp-1762) 的开箱与纸龙、[SCP-5005](https://scp-wiki.wikidot.com/scp-5005) 的紫色灯鱼和背上聚落均保留图中方向。灯鱼是原图意象。SCP-3008 以蓝黄长台上重复货架、路牌表达大型商场。SCP-4661 红城位于来世枝上方。 |
| 根部补遗 (385,2370,1640,2960) | 对照 [SCP-507 转移记录](https://scp-wiki.wikidot.com/document-507-3b)与[中文分部](https://scp-wiki-cn.wikidot.com/document-507-3b)，树洞猫头人对应 2Q2-W1E-R18，熊下方的方格按相近编号推定为 168-PRK-111。根顶小旋涡对应 [SCP-6747-A1](https://scp-wiki.wikidot.com/scp-6747)。[SCP-3890](https://scp-wiki.wikidot.com/scp-3890) 沙漠上立有不同年代的废墟，按原图安排柱廊、人物与红色门楣。[SCP-3004](https://scp-wiki.wikidot.com/scp-3004) 参考彩窗蝉意象。 |
| 根部 (0,2110,820,3300)、(820,2600,1714,3650) | 红光记录仪代表 SCP-3001。钟摆站以短枝悬吊。原图在 (1220,3080,1350,3195) 六倍放大后可读 SCP-6996，独立复核一致。采用连片红色形体，对应[英文原页](https://scp-wiki.wikidot.com/scp-6996)和[中文分部](https://scp-wiki-cn.wikidot.com/scp-6996)的颜色异常。保留两个待核地名末尾的问号。 |

## 集成与复查

- 位置入口是 `src/placements.js`。区域先定位，剩余条目由 `src/worlds/index.js` 排布。固定接点优先，其余点在图面上做有限次间距调整。树冠内 z 为 null 的对象在调整后由 [树冠曲线](tree.md) 决定深度。为新对象添加定位时，检查原图和对应的树枝。新角色或建筑要从通用球形标记升级时，在 `src/worlds/tableaux.js` 或专用模块按 ID 注册造型，沿用原条目和锚点。
- `src/worlds/atelier.js` 按几何和材质合并实例。最远档仅显示小型棱晶或低面数球体。微景按投影尺寸 13 和 53 像素分档，球体阈值为 13 和 74 像素。复用 LOD 滞回，只在可见批次或档位变化时重写实例。全部 232 个微缩对象强制远档且全部可见时共 2 次绘制、3,548 个三角形，不含其余区域。
- 近景支持点击投影中心，关闭标签仍可使用。阿拉卡达附近外部对象的特写可进入城市的距离范围，环绕这些外部对象的固定取景点期间保留外部场景。平移离开该点或切换飞行后恢复常规距离和中心射线判定。
- 在仓库根目录运行 `node --test tests/*.mjs` 和 `node art/inspect_serpent.mjs`。启动 8712 本地静态服务后运行 `python -B -X utf8 tests/worlds.py`。附上条目 ID 可在 temp/batch 生成单帧截图，例如 `python -B -X utf8 tests/worlds.py home serpent serpent@1.57 scp-3125 phone corbenic`。其中 @ 后为绕 Y 轴的弧度，phone 切到手机竖屏。
- 桌面 1100 × 760、手机 390 × 844、740 × 360 检查全部锚点在视锥内及城外近景保护。抽查主对象、接枝、侧面、重叠密集条目的实际单帧。投影检查无法判断所有角度的遮挡。手机使用 Chromium 模拟，未做真机测试。条目来源与仍有疑问的代号见 [宇宙观条目资料](lore.md)。发布前需复核授权、设备性能和实际加载时间。
