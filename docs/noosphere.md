# 理念圈与 SCP-3125

## 参考与设计

先看完整原图，再将 (0,980)–(441,1945) 和 (0,1170)–(330,1660) 放大三倍。蓝色人类理念圈在右，绿色其他理念圈在左，后者在中段向右突破，紧接着是绿色的五角星。左上有连着锯齿形路径的绿色圆环，蓝色一侧有细长黑影。保留手绘图的颜色、贯穿方向与相对尺度。

- [SCP-3125](https://scp-wiki.wikidot.com/scp-3125) 及[译文](https://scp-wiki-cn.wikidot.com/scp-3125)保留隔离室叙事。另见[战术神学档案的 Cosmic Starfish 段](https://scp-wiki.wikidot.com/divine-dossier)，其中将五教会的信仰与 SCP-3125 联系起来。这次仅将海星当作可见的表现形式。
- [SCP-5800](https://scp-wiki.wikidot.com/scp-5800) 及[译文](https://scp-wiki-cn.wikidot.com/scp-5800)描述高维抽象概念间的捕食关系。圆环内嵌会转动的五重环面结，外侧折线按图延伸。五重结构和转速是艺术演绎。
- [SCP-8276](https://scp-wiki.wikidot.com/scp-8276/offset/1) 提到人类及 Fae 理念圈内相邻的概念结构。将这些关系画成两张有开口的曲面和一团连通的节点。原图的 Other Noospheric Constructs 只有文字，额外的节点数量与连法仅用于展示。
- 图中靠近蛇首的 “IT” 以[英文 SCP-5000 日志](https://scp-wiki.wikidot.com/scp-5000)中被拉长的人形及翼状裂隙为依据，参照[中文页](https://scp-wiki-cn.wikidot.com/scp-5000)。放大 (115,1050)–(430,1400) 后，以躯干 (287,1272) 为[独立条目](http://127.0.0.1:8712/#map-287-1272)锚点。头、翼、躯干和四肢按模型偏移投影到画布，关闭标签后仍可点选。原有 SCP-5000 空装甲的坐标和链接不变。

以下作品均实际查看，仅供造型对照。未确认其独立转载许可，未导入美术素材。

| 作品 | 取舍 |
| --- | --- |
| [Zal-Cryptid 的 SCP-3125](https://www.deviantart.com/zal-cryptid/art/SCP-3125-899379596) | 保留中央红色虹膜、弯折五腕及短棘。主体沿用地图的绿色 |
| [SunnyClockwork 的 SCP-3125](https://www.deviantart.com/sunnyclockwork/art/SCP-3125-679468133) | 借鉴轮廓尖刺与不对称瞳孔，省去门框和人物 |
| [SunnyClockwork 的 Cosmic Starfish 01](https://www.deviantart.com/sunnyclockwork/art/Cosmic-Starfish-01-907819479) | 参考腕侧节理和倒钩，避免让腕足盖住中央独眼 |

## 实现与复核

`noosphere.js` 导出 ideas 与 noospheres，六个 pivot 共享 SCP-3125 的坐标基准。通道、破口、细长人影保留在环境中，主体独立起伏。`src/escapee.js` 用一张极坐标参数面生成星体，五腕和短棘使用同一顶点动画。开口两侧的光丝、膜上流动线、虹膜与眨眼由同一动画时间驱动。程序化生成，无额外资源请求。

预览可直达 [SCP-3125](http://127.0.0.1:8712/#scp-3125)、[我们的理念圈](http://127.0.0.1:8712/#map-162-1264)、[其他理念圈](http://127.0.0.1:8712/#map-66-1537)、[其他结构](http://127.0.0.1:8712/#map-203-1104)、[SCP-5800](http://127.0.0.1:8712/#scp-5800)。

`node --test tests/abyss-ideas.mjs` 检查三档索引、属性、镜头与旧调用方式。每单位 16、60、240 像素时全组分别为 12,530、16,078、31,866 个三角形。门中央为空，检查其节点中心即可。浏览器 1060 × 720 预览中检查了上述五个机位，第二轮调低了破口光丝亮度并让结构图远离树叶。未做真机性能测试。
