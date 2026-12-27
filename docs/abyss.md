# 沃无与第一海托世残骸

## 考据

补看原图 (240,2840,565,3580) 后，将最右侧白色细流延伸至橙色 Koru-teusa。末端与微景共享 src/lower-roots.js 的坐标。七道琥珀色人影和环形光带是对七圣的艺术演绎。Pattern Dwellers 镜头看向细流中段，Koru-teusa 镜头看向上端。

通读原图后，以 (0,3090)–(1714,4096) 对照根底和海面。放大 (1060,3025)–(1640,3695) 至两倍，右侧四道黑柱逆重力上升，最右两道共用隆起的根部，周围悬有液珠。放大 (240,3070)–(1030,3790)，可见左侧三道白色细流直接源于浅色残骸，和右侧黑柱分属不同区域。原图给 Pattern Screamers 留有问号，两个标签无法确定与三道细流的一一对应。镜头按左二、右一分组，未将黑柱的存疑注释当成两类实体相同的证据。

[第二海托世教会中心页](https://scp-wiki-cn.wikidot.com/second-hytoth-hub)及[英文原页](https://scp-wiki.wikidot.com/second-hytoth-hub)以岛屿与非现实海洋比喻海托世与沃无的关系。沃无徒为逃离混沌而试图侵入第二海托世。采用用户指定的黑色沥青质感和原图的流动方向。中心页插图仅用于造型对照，没有导入运行时。

| 实看参考与中心页所列许可 | 取舍 |
| --- | --- |
| [Eugene Antipov 的超球体](https://scp-wiki.wdfiles.com/local--files/second-hytoth-hub/Hypersphere.png)，CC BY-SA 3.0 | 借鉴交叉曲线和球面扭曲，将残骸表现为断裂的同心壳层。Unreality 在手绘图中仅有文字，用反转的暗色透镜表现，属于艺术演绎 |
| [NASA 星团](https://scp-wiki.wdfiles.com/local--files/second-hytoth-hub/starcluster.jpg)，公有领域 | 保留壳层间冷色星尘，减弱亮度，留出王体的红色反光 |
| [William Parsons 的猎户座星云负片裁切](https://scp-wiki.wdfiles.com/local--files/second-hytoth-hub/artwork.jpg)，公有领域 | 原文用作艺术肖像。未采用其人物造型，不将其误认作沃无徒 |

## 重建与验收

所有网格均由 `abyss.js` 以独立种子生成，无下载。海面 Y = −12.35，残骸基准 Y = −10.64。四个主要接点取自世界树 3 号和 2 号根的采样环。`extrusions` 共用截面生成、分档索引和液滴，近景保留液滴。海面反射在 `src/abyss-shaders.js` 用波法线、树体方向和王体锚点近似。未使用额外场景渲染。右侧黑柱与左侧白柱的材质在同一着色器中区分。残骸前侧开口绕开 Sanna 和七位新娘。

`src/abyss-region.js` 的 deep 配置与 #voru 共享原点，五个独立机位可从 [沃无徒](http://127.0.0.1:8712/#map-1498-3195)、[Pattern Screamers](http://127.0.0.1:8712/#map-276-3189)、[Pattern Dwellers](http://127.0.0.1:8712/#map-336-3241)、[残骸](http://127.0.0.1:8712/#map-633-3556)、[Unreality](http://127.0.0.1:8712/#map-636-3644) 打开。

Node 离线生成，视图每单位 5、35、120 像素时，三档依次 13,986、23,906、91,234 三角形，索引、属性和包围球有效。近景静态网格从五个机位沿中心线投射，首个相交网格均为对应对象。该检查不含 GPU 顶点形变及相邻区域。

运行 `node --test tests/abyss-ideas.mjs` 复核几何与镜头。1060 × 720 实景检查发现初版暗色透镜与残骸穿插，已前移至 (−3.21, −11.6, 6.74)，并调整白柱底部的收束和反光。更新后对照浏览器截图与 12 个动画时刻的网格间距，未再发现交叠。
