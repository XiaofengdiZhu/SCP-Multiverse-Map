# 毒蛇与两座图书馆

## 原图与外观依据

先以 `refs/Possible Map of The SCP Multiverse.jpg` 整图定位。以下矩形依次记录左、上、右、下，单位为原图像素。

- (350,1150,1100,2520) 有两段向右上倾斜、从树干正面穿过的青蓝色蛇身。尾巴向下收细。树干左缘另有微型馆舍，对应 [被放逐者之图书馆](http://127.0.0.1:8712/#map-655-1946)。[蛇之手中心](https://scp-wiki.wikidot.com/serpent-s-hand-hub) 说明「径」与馆舍的关系。馆前用拱门、书架和悬浮典籍表现入口。
- (350,1150,660,1490) 的 [蛇首](http://127.0.0.1:8712/#serpent) 朝左上方，眼区两侧各一大两小三个绿点。保留蓝色扁吻、大绿眼与两侧斑点。吻端旁标着 [SCP-6000](http://127.0.0.1:8712/#scp-6000)，与蛇首共用造型。档案见 [英文原文](https://scp-wiki.wikidot.com/scp-6000) 与 [中译](https://scp-wiki-cn.wikidot.com/scp-6000)。
- (670,1490,1040,1680) 蛇身内有连续线条、平行矩形和圆点。将矩形理解为书架是一种美术诠释，沿盘绕方向制作双层书廊与金属包边。
- (950,1700,1190,1920) 主蛇右弯处分出一小段蓝色支线，末端标注 [SCP-5024](http://127.0.0.1:8712/#scp-5024)。按 [英文原文](https://scp-wiki.wikidot.com/scp-5024) 与 [中译](https://scp-wiki-cn.wikidot.com/scp-5024) 采用空架、空白书页、黑色门洞。支线沿用原图的空间连接。档案未明确建筑外观，缩小的相似立面用于传达其伪装。

对照 [UncertaintyCrossing 的 The Gatekeeper’s Sketchbook](https://wanderers-library.wikidot.com/the-gatekeeper-s-sketchbook) 两幅图。Pride 中的亮眼和浅色腹鳞保留，三眼、树状头饰和鳃状结构舍去。A New Library Wing 中的密集木书架与异色门洞转化为馆舍细节，未添加画中人物。[Duy Giang 的 SCP-6000](https://scp-wiki.wikidot.com/duy-giang-s-artworks) 启发了金色弧光与悬浮金箔，蛇身仍用原图的冷蓝。站点默认 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)，单项署名与授权以来源页为准。未嵌入站点图片、模型或描摹纹理。发布前按[资料表](lore.md)复核。

## 生成、分档和检查

毒蛇为程序化 S 级主体。[连续曲面](../src/serpent.js) 用同一组截面连接尾、身、颈、头。几何环复用三个密度的索引，着色器计算鳞片、腹甲、唇线、虹膜与书廊。呼吸位移在颈部衰减，双眼和分叉舌跟随头部。漂浮金箔在中、近景出现。[馆舍](../src/wanderers-library.js) 用相同构件生成充实和空置两种状态，各自按可见宽度分档。

运行 `node art/inspect_serpent.mjs` 检查各档三角面朝向、截面接缝、实例矩阵、两座馆舍锚点及头颈同步。强制所有组件可见，15、70、450 CSS 像素每世界单位时，三档分别为 7,536、14,152、54,096 个三角形，11、13、36 次网格绘制。粒子不计入网格统计。按 724 × 552 Chromium 单帧对照树干、两处馆舍、蛇首左右侧、迎面及书廊近景。全图复查可运行 `python -B tests/worlds.py serpent scp-6000 map-655-1946 scp-5024`。

使用以下命令在项目临时目录生成 Blender 静态检查场景。网页运行时直接使用程序化模型，导出的 OBJ 仅保留近景网格和近似基础色。眼睛、鳞纹与动画在浏览器检查。Blender 5.2.2 后台导入实测为 36 个网格、54,096 个三角形。

```powershell
node art/inspect_serpent.mjs --obj
$env:TEMP = $env:TMP = (Resolve-Path temp/serpent4).Path
& 'D:\Blender Foundation\Blender 5.2\blender.exe' --background --factory-startup --python-exit-code 1 --python-expr "import bpy, pathlib; p=pathlib.Path('temp/serpent4').resolve(); bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.wm.obj_import(filepath=str(p/'serpent.obj')); print('meshes',len(bpy.data.meshes),'polygons',sum(len(m.polygons) for m in bpy.data.meshes)); bpy.ops.wm.save_as_mainfile(filepath=str(p/'serpent.blend'))"
```

## 第五阶段补充微景

[图标模块](../src/worlds/icons.js) 复用共同的实例化构件。下列图形为本地图的缩略表达，编号档案及中英文出处见[目录](catalog.md)。

| 放大区域 | 对象与取舍 |
| --- | --- |
| (1300,551,1680,840) 和 (1070,1210,1714,1520) | Malidramagiuan 保留细长躯干和成对弯折的上肢。Black Moon 是放射光中的黑色月牙。 |
| (382,2815,600,3035)、(1000,2410,1263,2705)、(485,2205,726,2442) | Pendulum Station 是悬吊蓝色菱形。Obearwatch 的熊向右倾斜。SCP-⌘ 保留吊线与四个圆角回环，配色提亮以适应暗背景。 |
| (805,953,1031,1176) 和 (1330,1680,1550,1840) | [SCP-201](https://scp-wiki.wikidot.com/scp-201) 选用钢制输液架、黄铜构件和储液器。[SCP-1689](https://scp-wiki.wikidot.com/scp-1689) 用麻袋和块茎表示内部空间的入口。 |
| (35,100,284,365) 和 (835,450,995,601) | [SCP-5500](https://scp-wiki.wikidot.com/scp-5500) 用听觉和示意波形表现真空体验。[SCP-2456](https://scp-wiki.wikidot.com/scp-2456) 用眼内的破碎世界表现梦境。 |
| (1230,297,1595,528) | [SCP-7005](https://scp-wiki.wikidot.com/scp-7005) 沿用飞机剪影，未认定编号后缀。[SCP-3799](https://scp-wiki.wikidot.com/scp-3799) 使用早期档案里的悬空雪球与岛屿。[SCP-4800](https://scp-wiki.wikidot.com/scp-4800) 用汇合的两条轨迹表现时间线融合。 |
| (1180,655,1645,1010) | [SCP-5618](https://scp-wiki.wikidot.com/scp-5618) 沿用破裂圆盘。[SCP-6200](https://scp-wiki.wikidot.com/scp-6200) 用闭眼头像与异常峰值。[SCP-3535](https://scp-wiki.wikidot.com/scp-3535) 选取模拟节日装饰的树。原图带 -2，正文未单列该后缀，造型取自母条目。 |
