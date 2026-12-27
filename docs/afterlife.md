# 来世分枝 · Corbenic / Adlivun

先看整张原图，再对 (995,1800,1714,2570) 放大两倍。原图从左到右依次可见三弯月、披袍者、针叶林、紫色悬浮物、五棵黑树、Mictlan、两只长颈鹿和金色建筑。枝下有一棵朝下生长的树，另有独立悬台和左低中高右持杖的三人。SCP-4069 单独悬空。SCP-3008 和 SCP-4661 另接相邻树枝。

## 采用的资料和取舍

- [SCP-2922](https://scp-wiki.wikidot.com/scp-2922) 和 [Operation Galahad](https://scp-wiki.wikidot.com/operation-galahad) 支持戈比尼克三月、常绿林的表现。放大图里的披袍者、紫色物体不指定身份，紫色晶体与周围光圈是艺术处理。
- [SCP-3560](https://scp-wiki.wikidot.com/scp-3560) 的白雾椭圆入口和三架 Merlin 无人机对应林中空隙和黑树上方的小剪影。[SCP-1557](https://scp-wiki.wikidot.com/scp-1557) 的黑门、长颈鹿、白色光球分别制作。原图光球偏青，采用冷白。
- [SCP-2759](https://scp-wiki.wikidot.com/scp-2759) 依乌尔神塔制作退台和梯道。[SCP-6463](https://scp-wiki.wikidot.com/scp-6463) 取盐原与唯一孤树，按照原图倒挂在枝下。环纹代表镜面，没有实时反射。
- [SCP-4069](https://scp-wiki.wikidot.com/scp-4069) 的数据库页面显示条目编号超出范围。立方体来自原图，面上的条形数据和自转是艺术处理。Adlivun 沿用原图标题，作为整段枝面的广角入口。Mictlan 保留阶梯、彩色块和绿色卷须，不推断新的设定或链接。
- [SCP-1440](https://scp-wiki.wikidot.com/scp-1440) 涉及三兄弟。实际查看了 [His Clockwork Servants 展示的黑白形象](https://hisclockworkservants.tumblr.com/post/127944840035/scp-foundation-fanart-three-death-brothers-from)，沿用中央冠状轮廓和发光胸饰的对比，未加入鸟群。另查看 [Villains Wiki 的三人图](https://villains.fandom.com/wiki/Brothers_Death)，采用左侧兜帽面骨、中央尖冠，保留原图右侧杖，未加长镰。后者未核实原作者和许可。图像仅供考察，未复制、打包或分发，模型和着色均由代码生成。

## 运行与验收

A 级来世分枝由 src/afterlife.js 直接生成，九个条目各一个网格和镜头。保留 data.js 中 Corbenic 的原始坐标作为区域原点，镜头采用区域偏移。以索引范围控制近景增加的植被、铭饰与手指细节。三档若全部同时可见分别有 21,110、37,740、42,166 个三角形，最多 9 次绘制。节点各自做视锥剔除，选中后强制显示该节点的近档。三月轻浮、雾门闪动和立方体自转跟随地图时钟。

运行 `node --test tests/tree-afterlife.mjs` 核对节点和锚点、三档往返、选中、停表与剔除。Chromium 暂停主循环后逐个检查九个机位的独立场景和全图，另测枝面背视、斜视和戈比尼克竖屏模拟。重点复查三月与 SCP-4661、倒树与 SCP-3008、两座梯道及三兄弟悬台。未使用移动真机。
