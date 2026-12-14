# 源站侦察记录

## 基本信息

- 源站：<https://3dcards.theliang.com>
- 标题：Christmas Cards — 制作与分享你的圣诞贺卡（源站原名；本站现已更名为 Pluletter）
- 技术形态：Vite + React SPA，核心画廊是 Three.js r172 canvas，卡片由 4 组 `cover-base` + 分层 webp + 烘焙法线贴图合成
- 依赖：Node.js（源站工程），本复刻用原生 HTML/CSS/JS，无构建

## 源站是怎么做到的（从 bundle 反推）

| 现象 | 源站实现 | 本地实现 |
|---|---|---|
| 卡片 3D 扇形 | Three.js PerspectiveCamera，每张卡是独立 mesh，放在不同 x / z 位置；拖拽写入 `targetDragRotX/Y`，用弹簧物理（`stiffness 55, damping 10`）平滑到目标 | 同样用 Three.js mesh：DOM 只算布局坐标并广播给 WebGL，位置用 `dt` 指数插值（见 webgl.js） |
| 纸面光泽 | `baked/*-normal.webp` 作 normalMap，`*-surface.webp` 同时作 roughnessMap 与 metalnessMap，MeshPhysicalMaterial + clearcoat 做烫金；灯光位置随 `hoverX` 做 lerp，bloom + ACES 色调映射 + 胶片颗粒后处理 | 同一套贴图与材质；灯光随鼠标移动；bloom 保留，色调映射改用线性输出（ACES 会压灰纸面），无胶片颗粒 |
| 卡内元素跟随鼠标 | 每个装饰元素有 `lift` 值（0.01 到 0.028）代表离纸面的高度；鼠标归一化到 `hoverX/Y` 后按不同深度位移，另有 `bob` 做微小上下浮动 | CSS 变量 `--px/--py` + 每层 `--d`（lift × 1100），rAF 插值平滑，按深度产生位移差 |
| 立体翻页 | `stepOpen()` 用弹簧驱动 `hinge` 与 `layout`，对封面和内页网格做 `bendWidth` 顶点弯曲，`openProgress` 同时控制灯光、雪花、内页显隐 | 同样用弹簧（`--f` 0→1）+ 弯曲：封面切 16 条竖片逐片旋转，等效于顶点弯曲；封面绕中缝 0→-180°，背面直接是内页本身 |

关键代码位置：源站 `assets/track-Bklhb2CK.js` 中的 `ib()` 场景组件、`stepOpen()`、`hoverX` 插值、分层配置 `Fu/Mu` 等对象；`assets/gallery-Bic388h3.js` 是页面外壳。

## 视觉规则（桌面 1440×900 实测）

| 项 | 观察值 |
|---|---|
| 页面背景 | `#fbfaf9`（body class `bg-[#fbfaf9]`），满屏 `h-dvh w-screen overflow-hidden` |
| 页头 | 左上 `left-5 top-4`（20px / 16px），mark 40×40，logo 151×32，gap 8px |
| 寄件箱按钮 | 右上 `right-4 top-4`，40×40，`rounded-xl`，hover `bg-stone-900/5` |
| 画布 | `<canvas data-engine="three.js r172">` 铺满视口，容器 `cursor-grab active:cursor-grabbing touch-none` |
| 卡片比例 | 封面源 940×1316 ≈ 1:1.4 |
| 卡片排布 | 中央前卡 + 左右各向后旋转展开，横排 4 张，拖拽/点击可切换 |
| 底部导航 | `bottom-18`（72px），居中，`rounded-2xl`，`border-stone-200/80`，`bg-white/90`，`backdrop-blur-xl`，`shadow-[0_10px_40px_rgba(0,0,0,.08)]` |
| 缩略图 | 桌面 32×44px，`rounded-[4px]`，`object-cover`，选中态底部 20×2px 黑色指示条 |
| 分隔线 | 1×28px，`bg-stone-200` |
| 主按钮 | 高 40px，`rounded-xl`，`bg-stone-900`，白字 14px medium，pencil 图标 |
| 页脚 | `bottom-9`（36px），12px `text-stone-500`，链接到作者小红书 |
| 字体 | Inter（UI）、Caveat（英文手写）、Long Cang（中文手写）；系统字体栈兜底 |
| 音效 | `card-open.m4a` / `card-close.m4a` / `rub-b.m4a`（本复刻未接入） |

## 素材映射

| 源站 URL | 本地路径 |
|---|---|
| `/assets/brand/mark.webp` | `assets/brand/mark.webp` |
| `/assets/brand/logo.webp` | `assets/brand/logo.webp` |
| `/assets/brand/loading.svg` | `assets/brand/loading.svg` |
| `/assets/cards/winter-moonlight/cover.webp` | `assets/cards/winter-moonlight/cover.webp` |
| `/assets/cards/forest-letter/cover.webp` | `assets/cards/forest-letter/cover.webp` |
| `/assets/cards/gift-atelier/cover.webp` | `assets/cards/gift-atelier/cover.webp` |
| `/assets/cards/snow-town/cover.webp` | `assets/cards/snow-town/cover.webp` |

源站另加载了 `baked/*-normal.webp` / `*-surface.webp` 法线与材质贴图，以及 `elements/*.webp` 分层装饰。**这些烘焙贴图已全部下载到本地**（121 个文件，压缩后 3.80 MB），映射表见 `assets/cards/baked-map.js`。

烘焙贴图的命名规则（从源站 manifest 反推，已逐项核对覆盖）：

| 位置 | 文件名 |
|---|---|
| 纸面 | `baked/base-normal.webp` + `baked/base-surface.webp` |
| 装饰元素 | `baked/layer-<元素 id>-normal.webp` + `layer-<元素 id>-surface.webp` |

个别元素在源站没有独立烘焙图，回落到同源模板（如 `forest-letter/crest-star-r` → `star-left`，`winter-moonlight/ornament-star-r` → `star-left`）。`snow-town` 的 `layer-star-icicle-surface.webp` 在源站本身就是 404，加载器按 onError 空转处理。

覆盖情况：`winter-moonlight 13/13`、`forest-letter 10/10`、`gift-atelier 13/13`、`snow-town 12/12`。

## 状态与交互

| 触发 | 源站表现 | 本地实现 |
|---|---|---|
| 拖拽 canvas | 卡片扇形旋转切换 | pointer 事件 + CSS `rotateY/translate3d` |
| 点击缩略图 | 选中卡居中，指示条跟随 | `aria-pressed` + 指示条 |
| 点「翻开贺卡」 | 卡片 3D 翻开，显示内页 | `rotateY(180deg)` 双面卡片 |
| 点「制作贺卡」 | 跳转 `/editor?template=...` | 本地编辑器抽屉（无需登录） |
| 点信封 | 跳转 `/outbox` | 本地寄件箱抽屉 |

## 响应式

- 源站移动端仍是一个满屏 canvas，缩略图变小并在窄屏横向滚动；底部控件贴底。
- 本地复刻在 ≤640px 时：卡片宽度收窄、横向位移减小、导航贴底、编辑器改为底部抽屉。

## 已知差异（未实现 / 近似）

1. **WebGL 材质**：已按源站路线实现 —— `MeshPhysicalMaterial` + 烘焙法线贴图 + roughness/metalness 贴图 + clearcoat + `UnrealBloomPass`，细节差异见下文「WebGL 渲染层」一节的实测表。
2. **音效**：已接入源站 `card-open.m4a` / `card-close.m4a` / `rub-b.m4a`，在翻开、合上、切换时播放。
3. **后端**：源站的账号、分享链接、上传音乐、寄件箱服务端未复刻；本地用 localStorage 替代。
4. **衍生卡面**：5 张主题卡为原创生成插画（另有 1 张「致朋友」因素材缺陷下架），非源站素材；祝福文案全部可编辑。
5. **字体**：源站用 Long Cang 子集字体，本地优先使用系统楷体，离线可用但字形略有差异。
6. **胶片颗粒 / 顶点弯曲翻页**：源站有 film grain 后处理，翻页时还会对封面网格做 `bendWidth` 顶点弯曲；本地翻页仍交给 CSS 双面卡片（WebGL 只画封面），没有做网格弯曲。
7. **弹簧物理**：源站用 `stiffness 55 / damping 10` 的弹簧；本地用 `dt` 驱动的指数插值（`k = min(1, dt * 9)`），观感接近但不是同一套参数化。
8. **衍生卡的素材来源**：衍生卡是图像模型生成的"卡片照片"（带透视、白边、桌面、AI 水印），经 `tools/asset-factory.html` 拉正并拆出 `base/normal/orm` 后使用，处理细节见 `README.md`。其中 `friend` 的源图本身是裁切特写、左侧框被图边切掉，属于素材缺陷而非渲染问题 —— **这张已下架**，现为 9 张（4 复刻 + 5 衍生）。

## WebGL 渲染层（当前主路径）

源站是 Three.js 场景，卡片是一块**有厚度的纸板**：纸面网格在 z=0，装饰元素各自带 `lift`（0.010–0.028 世界单位）浮在上方，相机一动，近的元素位移多、远的位移少，于是产生视差；灯光位置随 `hoverX` 插值，高光跟着鼠标跑。

本地已按同一路线改用真 WebGL（`webgl.js`），CSS 3D 退为兜底。

### 分工

| 层 | 职责 |
|---|---|
| DOM / CSS | 扇形布局、缩放、点击热区、响应式、翻页双页、无障碍 |
| WebGL | 卡片外观：透视、法线光照、金属反光、景深分层、落影、bloom |

两边共用同一把尺子：**相机距离 = CSS 的 `perspective: 1400px`**，于是 z=0 平面上 1 世界单位恰好等于 1 CSS 像素。`camera.fov = 2·atan((vh/2)/1400)`，位置与点击区域天然对齐，不需要任何手动偏移。

### 几何

卡片按「卡宽 = 1」建模，再用 `group.scale` 缩到实际像素宽度。所以所有局部 z 值必须是 0.0x 量级 —— 早期把落影写成 `z = -9` 当作“9 像素”，乘上 `scale = 320` 后变成 −2880px，物体直接窜到相机平面附近，屏幕边缘出现两团灰色糊块。

| 层 | 实现 | 数值 |
|---|---|---|
| 纸面 | `PlaneGeometry(1, 1316/940)` | z = 0 |
| 装饰元素 | 按 `(x + w/2)/size[0] − 0.5` 定位，z 由 `lift × 6.07` 换算 | 0.06–0.17（≈19–54px） |
| 落影 | 1.24 × 1.56 的模糊贴图 | z = −0.085，反向偏移随鼠标 |
| 法线强度 | `normalScale` 2D 向量 | 逐层可调 |
| 相机 | `position.z = 1400`，`fov` 由视口高度反算 | — |

### 材质

| 参数 | 值 | 依据 |
|---|---|---|
| 贴图 | `map` 纸面底色 / `normalMap` 压印 / `roughnessMap`+`metalnessMap` 同一张 surface | surface 图按 ORM 约定：G=粗糙度、B=金属度 |
| `roughness` | 有 surface 图时 1.0（由贴图驱动），否则 0.84 | 卡面上没有 surface 的层用常数 |
| `metalness` | 有 surface 图时 1.0，否则 0.05 | 同上 |
| `clearcoat` / `clearcoatRoughness` | 0.42 / 0.34 | 铜版纸的覆膜感 |
| `envMapIntensity` | 0.06（默认） | 逐材质可控 |
| 半透明层 | `transparent: true` + `depthWrite: false` + `alphaTest: 0` | 用 alphaTest 会把柔边云朵硬切成长方形 |

### 三个踩过的坑

1. **`scene.environment` 的强度不受 `envMapIntensity` 约束。** r187 里这两条通路是分开的：设了 `scene.environment` 之后怎么调材质上的 `envMapIntensity` 都没反应（实测 0 → 0.05 时画面均值 234.5 → 248.4，基本无效），浅色纸面会被环境球直接冲成纯白（clip 69.5%）。改成**不设 `scene.environment`，逐材质挂 `envMap`**，强度立刻生效（0 → 158、0.05 → 171、0.12 → 196、0.22 → 217，单调）。
2. **ACES 会把暖白纸压灰、并裁掉金箔高光。** 三色调映射横向对比后选 `NoToneMapping`（线性输出）+ `toneMappingExposure = 0.42`。
3. **`EffectComposer` 在构造时就把 `pixelRatio` 存成私有字段**，之后改 `renderer.setPixelRatio()` 不会同步，必须显式调 `composer.setPixelRatio()`，否则后处理缓冲尺寸与主缓冲错位，画面发糊。

### 光照

| 灯 | 颜色 | 强度 | 跟随鼠标 |
|---|---|---|---|
| Hemisphere | 0xfff8ee / 0x6f6355 | 0.05 | — |
| Key | 0xfffaf2 | 2.2 | `(tiltX·700, 340 − tiltY·470, 760)` |
| Fill | 0xd9e3f6 | 0.1 | 反向小幅 |
| Rim | 0xffffff | 0.12 | 反向后景 |

环境用 `PMREMGenerator` 把一个程序化画的等距柱状天空（窗口亮斑 + 暖色地面反光）转成反射贴图，所以没有 HDR 文件金箔也不发黑。

### 后处理与性能

`RenderPass` → `UnrealBloomPass(Vector2, strength 0.06, radius 0.4, threshold 0.97)` → `OutputPass`。

实测（1440×900）：

| 配置 | 结果 |
|---|---|
| Intel UHD 核显 / DPR1 | 61 fps，单帧 p50 0.8ms / p90 2.4ms |
| Intel UHD 核显 / DPR1（加透明混合 + 粒子后） | 57 fps |
| Intel UHD 核显 / DPR2 | 23 fps ← 撑不住 |
| DPR2 + 自适应降档到 1.25 | 48 fps |
| 场景本身 | 53 个 draw call、106 个三角形、126 张贴图 —— 极轻，瓶颈 100% 是填充率 |

所以 `webgl.js` 内置分辨率自适应：热身 1.5 秒后，按 40 帧平均帧时判断，超过 22ms 就把像素比从 2 逐级降到 1.5 / 1.25 / 1，**只降不升**（避免抖动）。

### 鼠标停止后自己动

鼠标静置 1.4 秒后，两条不同周期的正弦叠成 8 字接管 `tiltX/tiltY`，卡片与灯光自己缓慢游走 —— 和源站一致，也是让首屏看起来不是一张静态图的关键。

### 聚焦与开书

源站点卡后卡片会单独放大、然后翻开成双页。本地的状态机用两个 class 表达：

| class | 含义 | 谁在用 |
|---|---|---|
| `is-focus` | 其余卡片退场、当前卡推近（`tz = 210`、`scale 1.18`，小屏乘 0.62） | `layout()` 读它决定 `hidden` 与 `sc` |
| `is-open` | 双页书摊开 | CSS 驱动页面翻折 + 场景淡出 |

时序：点卡 → `is-focus`（430ms 前摇）→ `is-open`（书页 `rotateY(±84deg) → 0`，spread 从 `scale .74` 长到 1）→ 合上时反向，280ms 后才退聚焦，否则卡片会抢在书收回之前弹回扇形。

两个实现细节：

- **WebGL 侧不参与翻转**。一开始让卡片沿 Y 轴翻过去、书页在旁边摊开，结果两套动作打架，还露出卡片背面（无光的纸，像块黑板）。改成卡片原地淡出、书页负责"打开"，衔接才干净。
- **`EffectComposer` 之外，卡片材质必须是 `transparent: true`**。原先 `alpha` 只被当可见性阈值用（`alpha > 0.01` 才 draw），聚焦时其余卡的 `alpha` 已经降到 0.04，画面却毫无变化 —— 因为纸面材质是不透明的，opacity 根本不起作用。改成逐材质写 `opacity` 后才有淡出。

### 粒子层

`Points` + ShaderMaterial，一个 `uMode` 分支搞定三种行为，圆形由 `gl_PointCoord` 直接算，不需要贴图：

| mode | 逻辑 |
|---|---|
| 0 星光 | `a = 0.20 + 0.80·pow(0.5+0.5·sin(ωt+φ), 2.2)`，原地呼吸 |
| 1 飘雪 | `y = mod(y + 0.66 − t·speed, 1.32) − 0.66` 循环下落，`x += sin(0.55t + φ)·0.03` 横摆 |
| 2 烟花 | 每颗粒子有 `period = 2.6 + seed·1.9`，`r = pow(t, 0.55)·radius`，带 `−r²·0.35` 的重力 |

关键一点：**浅色纸面上单纯加白是看不见的**。加性混合在白底上几乎无变化，所以给了一个 `uGain`（星光 3.1、烟花 2.2、雪 1.15），让亮点数值超过 1，正好越过 bloom 阈值 0.97 才形成光晕。

### 兜底

`webglAvailable()` 检测 WebGL2 且 `MAX_TEXTURE_SIZE ≥ 2048`，渲染器构造包 `try/catch`；任一失败则整条 WebGL 路径不启动，不加 `body.gl-on`，CSS 3D 版本原样生效（已用屏蔽 `getContext('webgl')` 的方式实测：卡片、分层、落影、翻页全部正常）。

## CSS 3D 兜底路径（保留）

WebGL 不可用时使用，几何关系与源站对齐但用 CSS 近似：

| 层 | 实现 | 数值 |
|---|---|---|
| 纸面 | `.card-sheet`，z=0，裁切圆角 + 纸张颗粒 + 内高光 | — |
| 装饰元素 | `.card-layer`，`translate3d(x, y, z)`，z 由 `lift × 2400` 换算 | 24–67px |
| 投影 | `.card-tilt` 绕 Y/X 轴倾倒，由 `.card-front` 的 `perspective: 900px` 投影 | ±15° / ±11° |
| 透视补偿 | 每层 `scale(--inv)`，`--inv = (900 − z) / 900` | 0.926–0.973 |
| 差速位移 | `--dx/--dy` 按 lift 分级（shadow 用 `drop-shadow` 跟着 z 变） | 差速 15→62px |
| 镜面光 | `.card-sheen` 斜向光带，`background-position` 跟 `--px/--py` 移动 | 52% 行程 |
| 主光 | `.card-light` 径向 soft-light，偏移 28%/22% | — |
| 落影 | `.card::after`，反向偏移 22px/16px，卡片像浮在纸面上 | — |
| 待机态 | 双正弦叠加走「8」字，鼠标静置 1.2s 后接管，卡片自己缓慢转 | ±0.58 |
| 触屏 | 没有鼠标，改用 13s 极限 ±6° 的 `card-drift` 自转 | — |

另外：只有当前卡片参与 3D 排序（邻卡 `transform-style: flat` 并后移至 z=-120/-240），否则倾斜后边缘会和邻卡在 z 轴上互相穿插、把卡框切掉；鼠标变量从 `.scene` 下放到**当前卡片**上（`--px/--py`），其余九张不参与样式重算；活动卡的 `translateZ` 归零，避免整卡被透视放大 7% 导致的糊边。

两份文档都记录：源站的分层图 `cover-base` 不含装饰元素（离线合成后与源站 `cover.webp` 逐像素比对，平均差 2.3 / 差异像素 0.7%），所以抬起来不会出现“影分身”。

## 翻开的那本书：几何与实现

源站 `stepOpen()` 是弹簧参数 + 网格顶点弯曲；本地用同一套物理直觉，但落在 DOM/CSS 3D 上，
好处是内页文字是真文本（可改、可选、可被读屏），代价是要自己补 3D 该有的明暗。

| 量 | 取值 | 说明 |
|---|---|---|
| 开合进度 | `--f` 0→1 | `stepBook()` 每帧写；弹簧 stiffness 92 / damping 17.2，ζ≈0.90 |
| 封面旋转 | `-180° × f - 弯曲/2` | 折痕在中线，落位时恰好 -180° |
| 弯曲 | `-sin(πf) × 14°`，均摊到 16 片 | 两端为 0——合上和摊平都必须是平的 |
| 封面平移 | `(1-f) × -25%` | 合上时整本书左移半页，让封面停在画面正中 |
| 封面缩放 | `0.985 → 1` | 展开时略微长大，接上"卡片变书"的连续感 |
| 背面亮度 | `0.80 + 0.20·|cos(θ+180°)|` | 光顺着弧面走 |
| 视差 | 整本 ±3.2°/±5°；窗 ×1、装饰 ×3、文字 ×1.3 | 倍率不同才有层间位移 |
| 折痕投影 | 右页靠折痕一侧 17% 宽的渐变，透明度 `sin(πf)`（`--sh`） | 纸立起来时最重，合上/落平为 0 |
| 中缝 | 一条两侧平滑衰减的暗压痕（无白芯），`--f > .9` 才显影 | 白高光一放就变成"两页没合严" |
| 内页装饰 | 金线双框 + 四角小菱形、窗内白留白线、上下金色小枝、标签章 | 参考复古植物标签的排版 |
| 飘落物 | 每卡一套 8 种（花瓣/火星/纸屑/雪/萤火/草叶/金尘/星芒），12–22 颗纯 CSS | `--fall` 按页高、`--fxk` 按屏宽 |

五个必须记住的坑：

1. **每片都带 `border-radius` 会在顶边排出一排小锯齿**——圆角只在最外两片留。
2. **封面切成竖片后，背面不能也切成竖片**：转过 90° 后看到的是背面，16 条缝会变成 16 道竖线。背面改用整张（不切片），并直接把左页 DOM 克隆过去——落位时与真正的左页像素级重合，不需要淡入淡出。
3. **平放时要撤掉切片的分层**（`transform: none`），否则合成边界会在静止的封面上留下一条竖缝。
4. **相邻两片的抗锯齿透明边缘本身就会透光**：每片多让出 1.2px（背景位移不变），让下一片压在前一片的实色上，竖缝才真的消失。
5. **平面切片 + 透视，底边一定有"梳齿"**：朝向观者的那几片被放大一点，底边露出的是封面底部那道金边。弯曲 22°→14°、透视 2400→2800 把齿高压到不察；要彻底消掉只能改用 WebGL 顶点弯曲。

另外三条关于"缝"的冤枉路：两页靠折痕的边各留 3px 圆角 → 真的裂开一道缝（必须是直角）；`.paper-sheet` 上一圈 1px 白内描边 → 折痕侧正好是一条亮线；中缝渐变里的 `rgba(255,255,255,.72)` 白芯 → 和暗压痕凑成"两道边"。三处都去掉之后才是一条正常的折痕。
