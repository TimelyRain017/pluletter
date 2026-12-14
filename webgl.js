/* WebGL 渲染层 —— 真几何 + 真材质
 *
 * 分工：
 *   DOM/CSS  负责布局（扇形位置、缩放、点击热区、响应式、翻页书页）
 *   本文件   负责卡片的外观：透视、法线光照、金属反光、景深分层、后处理
 *
 * 两边共用同一把尺子：相机距离 = CSS 的 perspective(1400px)，
 * 于是 z=0 平面上 1 世界单位恰好等于 1 CSS 像素，位置与点击区域天然对齐。
 *
 * 贴图（源站 baked/）：
 *   map = cover-base.webp → 纸面底色
 *   normalMap = base-normal.webp → 纸纹压印
 *   roughness = surface.G 通道，metalness = surface.B 通道（Three.js 默认取法）
 * 每个装饰元素各有自己的一套 normal/surface，按 lift 停在不同的 z 高度。
 */

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

(function () {
  'use strict';

  var PERSPECTIVE = 1400;
  var Z_LIFT = 6.07;              // lift 0.028 → 0.17 个卡宽（约 54px）
  var H_RATIO = 1316 / 940;

  // ---------------- 能力检测 ----------------
  function webglAvailable() {
    try {
      var c = document.createElement('canvas');
      var gl = c.getContext('webgl2') || c.getContext('webgl');
      return !!gl && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 2048;
    } catch (e) { return false; }
  }
  if (!webglAvailable()) return;

  var viewport = document.querySelector('#viewport');
  var domCards = [].slice.call(document.querySelectorAll('.card'));
  if (!viewport || !domCards.length) return;
  if (!window.CARD_LAYERS || !window.CARD_ORDER) return;

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 触屏设备多为集成 GPU，填充率远比几何体吃紧：关抗锯齿、DPR 锁 1、限 30fps。
  var coarse = window.matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints || 0) > 0;

  // ---------------- 渲染器 ----------------
  var canvas = document.createElement('canvas');
  canvas.className = 'gl-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  viewport.appendChild(canvas);

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas, antialias: !coarse, alpha: true,
      powerPreference: coarse ? 'default' : 'high-performance'
    });
  } catch (e) {
    canvas.remove();
    return;
  }

  // GPU 掉上下文（移动端最常见）或渲染抛错：把舞台交回 CSS。
  // 不兜底的话 body.gl-on 早把 DOM 卡面全置成透明了，画面就剩一片空白，再也回不来
  var dead = false;
  function fail() {
    if (dead) return;
    dead = true;
    document.body.classList.remove('gl-on');
    try { canvas.remove(); } catch (e) {}
    window.dispatchEvent(new CustomEvent('gl:lost'));
  }
  canvas.addEventListener('webglcontextlost', function (e) {
    e.preventDefault();       // 不拦住的话控制台会再报一条，且不给我们留收尾时间
    fail();
  }, false);

  // 分辨率档位：核显在 DPR2 下撑不住全屏后处理，按实测帧时自动降档
  // （Intel UHD @1440x900 实测 DPR2 = 23fps，DPR1 = 60fps，差在填充率而非几何体）
  var DPR_STEPS = coarse ? [1] : [2, 1.5, 1.25, 1];
  var dprIdx = 0;
  var deviceDpr = Math.min(window.devicePixelRatio || 1, 2);
  function applyDpr() {
    var r = Math.min(deviceDpr, DPR_STEPS[dprIdx]);
    renderer.setPixelRatio(r);
    // EffectComposer 在构造时就把 pixelRatio 存成私有字段，必须显式同步，
    // 否则后处理缓冲仍是旧尺寸，画面会糊或错位。
    if (composer) {
      composer.setPixelRatio(r);
      if (vw > 1) composer.setSize(vw, vh);
    }
    if (vw > 1) renderer.setSize(vw, vh, false);
  }
  renderer.setPixelRatio(Math.min(deviceDpr, DPR_STEPS[0]));
  renderer.toneMapping = THREE.NoToneMapping;   // 线性输出：纸色不被 ACES 压闷，金箔能真正闪
  renderer.toneMappingExposure = 0.42;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(40, 1, 20, 6000);
  camera.position.set(0, 0, PERSPECTIVE);

  // ---------------- 程序化环境光 ----------------
  // 没有 HDR 文件，但金属必须有环境可反射，否则金箔会发黑。
  function makeEnv() {
    var c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    var g = c.getContext('2d');

    var sky = g.createLinearGradient(0, 0, 0, 128);
    sky.addColorStop(0, '#fffdf7');
    sky.addColorStop(0.44, '#f4ecdf');
    sky.addColorStop(1, '#9c8d79');
    g.fillStyle = sky;
    g.fillRect(0, 0, 256, 128);

    var win = g.createRadialGradient(62, 24, 0, 62, 24, 92);
    win.addColorStop(0, 'rgba(255,255,255,1)');
    win.addColorStop(0.4, 'rgba(255,251,238,.6)');
    win.addColorStop(1, 'rgba(255,251,238,0)');
    g.fillStyle = win;
    g.fillRect(0, 0, 256, 128);

    var warm = g.createRadialGradient(208, 108, 0, 208, 108, 74);
    warm.addColorStop(0, 'rgba(255,224,176,.55)');
    warm.addColorStop(1, 'rgba(255,224,176,0)');
    g.fillStyle = warm;
    g.fillRect(0, 0, 256, 128);

    var t = new THREE.CanvasTexture(c);
    t.mapping = THREE.EquirectangularReflectionMapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  var pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  var envRT = pmrem.fromEquirectangular(makeEnv());
  var envTexture = envRT.texture;
  // 刻意不设 scene.environment：那个通道的强度不受 envMapIntensity 约束，
  // 会把浅色纸面直接冲成纯白。改为逐材质挂 envMap，强度可控。
  pmrem.dispose();

  // ---------------- 灯光 ----------------
  var hemi = new THREE.HemisphereLight(0xfff8ee, 0x6f6355, 0.05);
  scene.add(hemi);

  var keyLight = new THREE.DirectionalLight(0xfffaf2, 2.2);
  keyLight.position.set(0, 340, 760);
  scene.add(keyLight);

  var fillLight = new THREE.DirectionalLight(0xd9e3f6, 0.1);
  fillLight.position.set(-620, -260, 420);
  scene.add(fillLight);

  var rimLight = new THREE.DirectionalLight(0xffffff, 0.12);
  rimLight.position.set(320, 140, -580);
  scene.add(rimLight);

  // ---------------- 后处理 ----------------
  var composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  var bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.06, 0.4, 0.97);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ---------------- 贴图 ----------------
  var loader = new THREE.TextureLoader();
  var maxAniso = renderer.capabilities.getMaxAnisotropy();
  var texCache = Object.create(null);

  function tex(url, srgb) {
    if (!url) return null;
    if (texCache[url]) return texCache[url];
    var t = loader.load(url, undefined, undefined, function () {
      // 源站个别 baked 文件确实不存在，静默降级即可
    });
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = Math.min(8, maxAniso);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    texCache[url] = t;
    return t;
  }

  // 衍生卡没有烘焙贴图：从封面亮度推法线，纸面仍有起伏
  function normalFromImage(img) {
    if (!img || !img.naturalWidth) return null;
    var w = Math.min(img.naturalWidth, 512);
    var h = Math.max(1, Math.round(img.naturalHeight * w / img.naturalWidth));
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var g = c.getContext('2d');
    g.drawImage(img, 0, 0, w, h);

    var data;
    try { data = g.getImageData(0, 0, w, h); } catch (e) { return null; }
    var d = data.data;
    var lum = new Float32Array(w * h);
    for (var i = 0, p = 0; p < w * h; p++, i += 4) {
      lum[p] = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255;
    }
    var out = g.createImageData(w, h);
    var o = out.data;
    var s = 1.9;
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var xl = lum[y * w + (x > 0 ? x - 1 : x)];
        var xr = lum[y * w + (x < w - 1 ? x + 1 : x)];
        var yu = lum[(y > 0 ? y - 1 : y) * w + x];
        var yd = lum[(y < h - 1 ? y + 1 : y) * w + x];
        var nx = (xl - xr) * s, ny = (yu - yd) * s, nz = 1;
        var len = Math.sqrt(nx * nx + ny * ny + nz * nz);
        var k = (y * w + x) * 4;
        o[k] = (nx / len * 0.5 + 0.5) * 255;
        o[k + 1] = (ny / len * 0.5 + 0.5) * 255;
        o[k + 2] = (nz / len * 0.5 + 0.5) * 255;
        o[k + 3] = 255;
      }
    }
    g.putImageData(out, 0, 0);
    var t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.NoColorSpace;
    return t;
  }

  // ---------------- 落影 ----------------
  // 卡片是浮在纸背景上的，落影由 WebGL 自己画：比卡面略大、往右下偏一点、
  // 边缘羽化，卡片一倾斜影子也跟着动，才有"被拿在手里"的重量感。
  function makeShadowTexture() {
    var c = document.createElement('canvas');
    c.width = 160; c.height = 224;
    var g = c.getContext('2d');
    g.clearRect(0, 0, 160, 224);
    g.filter = 'blur(16px)';
    g.fillStyle = 'rgba(58, 42, 26, 1)';
    var m = 34;
    g.fillRect(m, m, 160 - m * 2, 224 - m * 2);
    var t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  var shadowTexture = makeShadowTexture();

  // ---------------- 粒子层 ----------------
  // 三种模式：0 星光闪烁 / 1 飘雪 / 2 烟花。
  // 全部用 Points + 自定义着色器，位置直接用 gl_PointCoord 画圆，
  // 不需要任何贴图，粒子也不会因为卡片缩放而变形。
  var FX = {
    'winter-moonlight': { mode: 1, count: 130, color: 0xffffff, size: 6.2 },
    'snow-town':        { mode: 1, count: 130, color: 0xf2f8ff, size: 6.2 },
    'forest-letter':    { mode: 0, count: 46, color: 0xfff0c8, size: 6.4 },
    'gift-atelier':     { mode: 0, count: 52, color: 0xffe6b0, size: 6.6 },
    'birthday':         { mode: 0, count: 58, color: 0xffe9bd, size: 6.8 },
    'bestie':           { mode: 0, count: 52, color: 0xffe8f0, size: 6.4 },
    'thanks':           { mode: 0, count: 48, color: 0xe8f4ff, size: 6.4 },
    'newyear':          { mode: 2, count: 210, color: 0xffd98a, size: 5.4 },
    'love':             { mode: 0, count: 50, color: 0xffd7c2, size: 6.4 }
  };

  var FX_VERT = [
    'attribute float aSize;',
    'attribute float aSeed;',
    'attribute float aAngle;',
    'attribute float aSpeed;',
    'uniform float uTime;',
    'uniform float uScale;',
    'uniform int   uMode;',
    'varying float vA;',
    'void main() {',
    '  vec3 p = position;',
    '  float a = 1.0;',
    '  if (uMode == 1) {',
    // 飘雪：y 循环下落，x 用不同相位的正弦横向摆，落到卡底再回顶
    '    float sp = 0.030 + aSpeed * 0.055;',
    '    p.y = mod(p.y + 0.66 - uTime * sp, 1.32) - 0.66;',
    '    p.x += sin(uTime * 0.55 + aSeed * 6.283) * 0.030;',
    '    a = 0.30 + 0.55 * (0.5 + 0.5 * sin(uTime * 1.1 + aSeed * 9.0));',
    '  } else if (uMode == 2) {',
    // 烟花：每颗粒子属于某一朵花，按自己的周期炸开、扩张、消失
    '    float period = 2.6 + aSeed * 1.9;',
    '    float t = mod(uTime + aSeed * 17.0, period) / period;',
    '    float r = pow(t, 0.55) * (0.16 + aSeed * 0.12);',
    '    p.xy += vec2(cos(aAngle), sin(aAngle)) * r;',
    '    p.y -= r * r * 0.35;',                       // 一点点重力
    '    a = (1.0 - t) * smoothstep(0.0, 0.06, t);',
    '  } else {',
    // 星光：原地呼吸，偶尔亮一下，像金箔反到光
    '    a = 0.20 + 0.80 * pow(0.5 + 0.5 * sin(uTime * (0.85 + aSpeed * 0.7) + aSeed * 6.283), 2.2);',
    '  }',
    '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
    '  gl_PointSize = aSize * uScale;',   // uScale = 卡宽/320 × 像素比，粒子按卡等比缩放
    '  gl_Position = projectionMatrix * mv;',
    '  vA = a;',
    '}'
  ].join('\n');

  var FX_FRAG = [
    'uniform vec3 uColor;',
    'uniform float uAlpha;',
    'uniform float uGain;',
    'varying float vA;',
    'void main() {',
    '  vec2 d = gl_PointCoord - 0.5;',
    '  float r = length(d);',
    '  if (r > 0.5) discard;',
    '  float core = smoothstep(0.5, 0.0, r);',
    // 增益让亮点数值超过 1，配合 bloom 阈值 0.97 才会真的发光晕；
    // 浅色纸面上单纯加白是看不出来的，必须冲过阈值。
    '  gl_FragColor = vec4(uColor * uGain, core * core * vA * uAlpha);',
    '}'
  ].join('\n');

  function makeParticles(id, wUnit, hUnit) {
    var cfg = FX[id];
    if (!cfg) return null;
    var n = cfg.count;
    var pos = new Float32Array(n * 3);
    var size = new Float32Array(n);
    var seed = new Float32Array(n);
    var angle = new Float32Array(n);
    var speed = new Float32Array(n);
    var halfH = hUnit * 0.5;

    for (var i = 0; i < n; i++) {
      var x, y, z;
      if (cfg.mode === 1) {
        x = (Math.random() - 0.5) * 1.02;
        y = (Math.random() - 0.5) * hUnit;
        z = 0.02 + Math.random() * 0.085;
      } else if (cfg.mode === 2) {
        // 烟花起点聚在卡面上半部
        var ring = Math.random();
        x = (Math.random() - 0.5) * 0.62;
        y = halfH * 0.10 + Math.random() * halfH * 0.72;
        z = 0.04 + ring * 0.07;
      } else {
        x = (Math.random() - 0.5) * 0.94;
        y = (Math.random() - 0.5) * hUnit * 0.94;
        z = 0.03 + Math.random() * 0.05;
      }
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      size[i] = cfg.size * (0.55 + Math.random() * 0.85);
      seed[i] = Math.random();
      // 烟花要按角度均匀铺满圆周，星光和雪用随机即可
      angle[i] = (i % 24) / 24 * Math.PI * 2 + Math.random() * 0.26;
      speed[i] = Math.random();
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    geo.setAttribute('aAngle', new THREE.BufferAttribute(angle, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));

    var mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uScale: { value: wUnit || 1 },
        uMode: { value: cfg.mode },
        uColor: { value: new THREE.Color(cfg.color) },
        uGain: { value: cfg.mode === 0 ? 3.1 : (cfg.mode === 2 ? 2.2 : 1.15) },
        uAlpha: { value: 0 }
      },
      vertexShader: FX_VERT,
      fragmentShader: FX_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    var pts = new THREE.Points(geo, mat);
    pts.renderOrder = 900;      // 永远压在所有卡片元素之上
    pts.frustumCulled = false;
    return pts;
  }

  // ---------------- 材质 ----------------
  function makeMat(o) {
    var m = new THREE.MeshPhysicalMaterial({
      map: o.map || null,
      normalMap: o.normal || null,
      normalScale: o.normalScale || new THREE.Vector2(1, 1),
      roughnessMap: o.surface || null,
      metalnessMap: o.surface || null,
      roughness: o.surface ? 1.0 : 0.84,
      metalness: o.surface ? 1.0 : 0.05,
      clearcoat: o.clearcoat === undefined ? 0.42 : o.clearcoat,
      clearcoatRoughness: 0.34,
      envMap: envTexture,
      envMapIntensity: o.envInt === undefined ? 0.06 : o.envInt,
      // 压暗贴图基色可以让漫反射降下来，同时保留灯光产生的镜面高光，
      // 于是"纸不老远过曝、金箔仍然会闪"这两件事可以同时成立
      color: new THREE.Color().setScalar(o.tint === undefined ? 1 : o.tint),
      // 卡片需要按 alpha 整体淡入淡出（聚焦时其余卡要退场），
      // 所以纸面也必须走混合通道；半透明层本来就不能写深度。
      transparent: true,
      depthWrite: !o.cutout,
      side: THREE.FrontSide
    });
    m.userData.baseTint = o.tint === undefined ? 1 : o.tint;
    if (o.cutout) {
      // 分层元素是柔边贴图（云、雾、光晕），用 alphaTest 会把柔边硬切成方块，
      // 所以走真正的透明混合，靠 renderOrder 按高度从远到近绘制
      m.depthWrite = false;
      m.alphaTest = 0;
    }
    return m;
  }

  // ---------------- 建卡 ----------------
  // 内部统一按「卡宽 = 1」建模，再由 group.scale 缩到真实像素，
  // resize 时不重建几何，法线也不会被非均匀缩放拉歪。
  var cards = [];

  function buildCard(index) {
    var id = window.CARD_ORDER[index];
    var cfg = window.CARD_LAYERS[id] || null;
    var baked = (window.CARD_BAKED || {})[id] || null;
    var norm = (window.CARD_NORM || {})[id] || null;
    var cover = (window.CARD_COVERS || {})[id] || null;

    var group = new THREE.Group();

    // 落影：垫在纸面后面，比卡面大一圈并偏右下
    var shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
      color: 0xffffff
    });
    // 注意：这里的坐标是「卡宽 = 1」的局部空间，会被 group.scale(=卡宽像素) 放大，
    // 所以 z 只能给 0.0x 量级（约几像素），写成 -9 会变成 -2880px 飞到相机外
    var shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.24, H_RATIO * 1.19, 1, 1), shadowMat);
    shadow.position.set(0.018, -0.036, -0.085);
    shadow.renderOrder = -1;
    group.add(shadow);

    // 纸面：复刻卡用源站烘焙贴图；衍生卡用素材管线产出的 base/normal/orm 三件套
    var sheetMat = makeMat({
      map: tex(norm ? norm.base : (cfg ? cfg.base : cover), true),
      normal: tex(norm ? norm.normal : (baked && baked.sheet ? baked.sheet.n : null), false),
      surface: tex(norm ? norm.orm : (baked && baked.sheet ? baked.sheet.s : null), false),
      normalScale: new THREE.Vector2(norm ? 0.34 : 0.5, norm ? 0.34 : 0.5),
      envInt: norm ? 0.16 : undefined,
      tint: 1.0
    });
    var sheet = new THREE.Mesh(new THREE.PlaneGeometry(1, H_RATIO, 1, 1), sheetMat);
    sheet.renderOrder = 0;
    group.add(sheet);

    var layers = [];
    var mats = [sheetMat];
    var glowMats = [];
    if (cfg && cfg.items) {
      var size = cfg.size || [940, 1316];
      cfg.items.forEach(function (it) {
        var wU = it.w / size[0];
        var hU = it.h / size[1];
        var b = baked && baked.layers ? baked.layers[it.id] : null;
        var mat = makeMat({
          map: tex(it.src, true),
          normal: b ? tex(b.n, false) : null,
          surface: b ? tex(b.s, false) : null,
          normalScale: new THREE.Vector2(0.45, 0.45),
          clearcoat: 0.52,
          tint: 1.0,
          cutout: true
        });
        var mesh = new THREE.Mesh(new THREE.PlaneGeometry(wU, hU, 1, 1), mat);
        mesh.position.set(
          (it.x + it.w / 2) / size[0] - 0.5,
          -((it.y + it.h / 2) / size[1] - 0.5) * H_RATIO,
          it.lift * Z_LIFT
        );
        mesh.userData.z0 = mesh.position.z;
        mesh.userData.bob = it.bob || 0;
        // 抬起越高的元素越靠前画，保证柔边叠加顺序正确
        mesh.renderOrder = 1 + Math.round(it.lift * 1000);
        group.add(mesh);
        layers.push(mesh);
        mats.push(mat);
      });
    } else if (window.CARD_ORNAMENTS && window.CARD_ORNAMENTS[id]) {
      window.CARD_ORNAMENTS[id].forEach(function (o) {
        var wU = o.w / 100;
        var hU = o.h ? (o.h / o.w) * wU : wU;
        var mat = makeMat({
          map: tex(o.src, true),
          normalScale: new THREE.Vector2(0.45, 0.45),
          clearcoat: 0.4,
          cutout: true
        });
        // 金箔星片让它们自己"呼吸"：emissiveMap 用同一张贴图，
        // 于是只有星片实体发光，不会连周围的透明区域一起亮
        mat.emissive = new THREE.Color(0xfff0cc);
        mat.emissiveMap = mat.map;
        mat.emissiveIntensity = 0.12;
        glowMats.push(mat);
        var mesh = new THREE.Mesh(new THREE.PlaneGeometry(wU, hU, 1, 1), mat);
        mesh.position.set(
          o.x / 100 + wU / 2 - 0.5,
          -(o.y / 100 - 0.5) * H_RATIO,
          (o.lift || 0.012) * Z_LIFT
        );
        mesh.userData.z0 = mesh.position.z;
        mesh.userData.bob = o.bob || 0;
        mesh.renderOrder = 1 + Math.round((o.lift || 0.012) * 1000);
        group.add(mesh);
        layers.push(mesh);
        mats.push(mat);
      });
    }

    // 衍生卡已由素材管线备好法线与 ORM，不需要再临时算
    if (!cfg && !norm && cover) {
      var img = new Image();
      img.onload = function () {
        var n = normalFromImage(img);
        if (n) {
          sheetMat.normalMap = n;
          sheetMat.normalScale.set(0.5, 0.5);
          sheetMat.needsUpdate = true;
        }
      };
      img.src = cover;
    }

    // 粒子层：飘雪 / 星光 / 烟花
    var fx = makeParticles(id, 1, H_RATIO);
    if (fx) group.add(fx);

    group.visible = false;
    scene.add(group);

    return {
      group: group, sheet: sheet, shadow: shadow, layers: layers, mats: mats,
      glowMats: glowMats, fx: fx,
      cur: { x: 0, z: 0, ry: 0, sc: 1, flip: 0 },
      want: { x: 0, z: 0, ry: 0, sc: 1, flip: 0 },
      alpha: 0, wantAlpha: 0, applyAlpha: -1,
      dim: 1, wantDim: 1,
      width: 0,
      applyDim: -1
    };
  }

  // ---------------- 尺寸 ----------------
  var vw = 1, vh = 1;

  function resize() {
    vw = viewport.clientWidth;
    vh = viewport.clientHeight;
    if (!vw || !vh) return;

    renderer.setSize(vw, vh, false);
    composer.setPixelRatio(renderer.getPixelRatio());   // 内部会顺带 setSize
    composer.setSize(vw, vh);

    camera.aspect = vw / vh;
    camera.fov = 2 * Math.atan((vh / 2) / PERSPECTIVE) * 180 / Math.PI;
    camera.updateProjectionMatrix();

    var w = domCards[0] ? domCards[0].offsetWidth : 0;
    if (w) {
      var pr = renderer.getPixelRatio();
      for (var i = 0; i < cards.length; i++) {
        if (!cards[i]) continue;
        cards[i].width = w;
        cards[i].group.scale.setScalar(w);
        if (cards[i].fx) cards[i].fx.material.uniforms.uScale.value = (w / 320) * pr;
      }
    }
  }

  // ---------------- 每帧 ----------------
  var ptr = { x: 0, y: 0, tx: 0, ty: 0, lastAt: 0 };
  var lastW = 0;
  var clock = new THREE.Clock();

  function readLayout() {
    var L = window.__glLayout;
    if (!L) return false;
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i], s = L[i];
      if (!c || !s) continue;
      c.want.x = s.tx;
      c.want.z = s.tz;
      c.want.ry = s.ry * Math.PI / 180;
      c.want.sc = s.sc;
      c.wantAlpha = s.on ? 1 : 0;
      c.wantDim = s.dim ? 0.93 : 1;
      c.want.flip = s.flip ? 1 : 0;
    }
    return true;
  }

  function lerp(a, b, k) { return a + (b - a) * k; }

  function applyDim(c) {
    if (Math.abs(c.applyDim - c.dim) < 0.008) return;
    c.applyDim = c.dim;
    for (var j = -1; j < c.layers.length; j++) {
      var m = j < 0 ? c.sheet : c.layers[j];
      if (m && m.material) {
        var base = m.material.userData.baseTint === undefined ? 1 : m.material.userData.baseTint;
        m.material.color.setScalar(base * c.dim);
      }
    }
  }

  // ---------------- 自适应分辨率 ----------------
  // 只降不升：启动期的贴图解码抖动会误判，所以先跳过 1.5 秒热身，
  // 之后每轮采 40 帧的平均帧时，超过 22ms（<45fps）就降一档，最多降三次。
  var gov = { t0: 0, last: 0, acc: 0, n: 0, steps: 0 };
  function govern(now) {
    if (gov.steps >= 3) return;
    if (!gov.t0) { gov.t0 = now; gov.last = now; return; }
    if (now - gov.t0 < 1500) { gov.last = now; return; }
    var d = now - gov.last;
    gov.last = now;
    if (d > 200) return;                    // 切后台或长卡顿，丢弃
    gov.acc += d; gov.n++;
    if (gov.n < 40) return;
    var avg = gov.acc / gov.n;
    gov.acc = 0; gov.n = 0;
    if (avg > 22 && dprIdx < DPR_STEPS.length - 1) {
      dprIdx++; gov.steps++; gov.t0 = now + 400; applyDpr();
    } else {
      gov.steps = 3;                        // 达标，停止调整
    }
  }

  var lastFrameAt = 0;
  var minFrameGap = coarse ? 1000 / 30 : 0;
  function frame(ts) {
    if (dead) return;             // 已经交回 CSS，别再空转，也别按帧重绘
    requestAnimationFrame(frame);
    if (document.hidden) return;  // 切到后台就别烧 GPU
    if (minFrameGap && ts - lastFrameAt < minFrameGap) return;
    lastFrameAt = ts;

    var dt = Math.min(clock.getDelta(), 0.05);
    var t = clock.elapsedTime;
    govern(performance.now());

    var w = domCards[0] ? domCards[0].offsetWidth : 0;
    if (w && w !== lastW) { lastW = w; resize(); }
    if (!readLayout()) { render(); return; }

    var dragging = viewport.classList.contains('dragging');
    var k = dragging ? 1 : Math.min(1, dt * 9);

    // 鼠标停 1.4 秒后接管：两条不同周期的正弦叠成 8 字，卡片自己慢慢转
    var idle = !reduceMotion && (performance.now() - ptr.lastAt > 1400);
    ptr.x = lerp(ptr.x, ptr.tx, Math.min(1, dt * 6));
    ptr.y = lerp(ptr.y, ptr.ty, Math.min(1, dt * 6));

    var ix = 0, iy = 0;
    if (idle) {
      ix = Math.sin(t * 0.42) * 0.48 + Math.sin(t * 0.19 + 1.1) * 0.15;
      iy = Math.cos(t * 0.34 + 0.5) * 0.34 + Math.sin(t * 0.13) * 0.07;
    }
    var tiltX = ptr.x + ix;
    var tiltY = ptr.y + iy;

    keyLight.position.set(tiltX * 700, 340 - tiltY * 470, 760);
    fillLight.position.set(-620 + tiltX * 180, -260 - tiltY * 130, 420);
    rimLight.position.set(320 - tiltX * 220, 140 - tiltY * 160, -580);

    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      if (!c) continue;

      c.cur.x = lerp(c.cur.x, c.want.x, k);
      c.cur.z = lerp(c.cur.z, c.want.z, k);
      c.cur.ry = lerp(c.cur.ry, c.want.ry, k);
      c.cur.sc = lerp(c.cur.sc, c.want.sc, k);
      c.cur.flip = lerp(c.cur.flip, c.want.flip, Math.min(1, dt * 7));
      c.alpha = lerp(c.alpha, c.wantAlpha, Math.min(1, dt * 8));
      c.dim = lerp(c.dim, c.wantDim, Math.min(1, dt * 8));

      var g = c.group;
      var isStage = Math.abs(c.want.x) < 0.5;

      // 逐材质写不透明度：聚焦时其余卡整体淡出，翻页时当前卡渐隐
      if (Math.abs(c.alpha - c.applyAlpha) > 0.004) {
        c.applyAlpha = c.alpha;
        for (var mi = 0; mi < c.mats.length; mi++) c.mats[mi].opacity = c.alpha;
      }

      if (c.fx) {
        c.fx.material.uniforms.uAlpha.value = c.alpha;
        c.fx.material.uniforms.uTime.value = reduceMotion ? 6.0 : t;
      }

      // 金箔装饰的呼吸光：两个不同周期叠加，避免整齐划一显得机械
      if (c.glowMats.length) {
        var gv = reduceMotion ? 0.14 : 0.10 + 0.10 * (0.5 + 0.5 * Math.sin(t * 0.9 + i * 1.3))
                                     + 0.05 * Math.sin(t * 2.3 + i);
        for (var gi = 0; gi < c.glowMats.length; gi++) c.glowMats[gi].emissiveIntensity = gv;
      }

      // 可见性：卡片淡入阶段 + 未翻到侧面
      var flipAngle = c.cur.flip * Math.PI * 0.5;
      var visible = c.alpha > 0.01 && flipAngle < 1.4;
      if (g.visible !== visible) g.visible = visible;
      if (!visible) continue;

      g.position.x = c.cur.x;
      g.position.y = 0;
      g.position.z = c.cur.z;
      g.scale.setScalar((c.width || 320) * c.cur.sc);

      if (isStage) {
        // 当前卡跟着鼠标倾倒，并轻微平移，像被拿在手里
        g.rotation.y = c.cur.ry + tiltX * 0.26 - flipAngle;
        g.rotation.x = -tiltY * 0.105;
        g.rotation.z = tiltX * 0.016;
        g.position.x += -tiltX * 5;
        g.position.y += tiltY * 4;
      } else {
        g.rotation.y = c.cur.ry - flipAngle;
        g.rotation.x = 0;
        g.rotation.z = 0;
      }

      // 浮起元素的呼吸（只有源站标了 bob 的才动）
      if (!reduceMotion) {
        for (var j = 0; j < c.layers.length; j++) {
          var m = c.layers[j];
          if (!m.userData.bob) continue;
          m.position.z = m.userData.z0 + Math.sin(t * 1.05 + j * 1.7) * m.userData.bob * Z_LIFT * 1.4;
        }
      }

      applyDim(c);

      // 落影跟着卡片反向偏移，卡片像浮在纸面上
      if (c.shadow) {
        var sk = isStage ? 1 : 0.45;
        c.shadow.position.x = 0.018 - tiltX * 0.026 * sk;
        c.shadow.position.y = -0.036 + tiltY * 0.02 * sk;
        c.shadow.material.opacity = 0.52 * c.alpha;
      }
    }

    render();
  }

  // 单点包住渲染调用：SwiftShader / 老驱动上偶发抛错不该让整个画廊白屏
  function render() {
    try { composer.render(); } catch (e) { fail(); }
  }

  // ---------------- 输入 ----------------
  viewport.addEventListener('pointermove', function (e) {
    var r = viewport.getBoundingClientRect();
    var cw = domCards[0].offsetWidth || 320;
    var ch = domCards[0].offsetHeight || 448;
    ptr.tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (cw * 0.62)));
    ptr.ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (ch * 0.62)));
    ptr.lastAt = performance.now();
  }, { passive: true });

  viewport.addEventListener('pointerleave', function () {
    ptr.tx = 0; ptr.ty = 0;
  }, { passive: true });

  // ---------------- 启动 ----------------
  var started = false;

  function boot() {
    if (started || !window.CARD_ORDER || !domCards.length) return;
    started = true;
    for (var i = 0; i < domCards.length; i++) cards[i] = buildCard(i);
    document.body.classList.add('gl-on');
    resize();
    lastW = domCards[0].offsetWidth;
    window.addEventListener('resize', resize, { passive: true });
    // 贴图是异步解码的，但 frame() 本来就每帧重绘，解码完自然就上去了 —— 不需要额外的预热定时器
    requestAnimationFrame(frame);
  }

  if (window.__galleryReady) boot();
  else window.addEventListener('gallery:ready', boot, { once: true });
  setTimeout(function () { if (!started) boot(); }, 700);

  // 调试句柄：便于在控制台/自动化里核对材质与光照
  window.__gl = {
    THREE: THREE, scene: scene, camera: camera, renderer: renderer,
    composer: composer, bloom: bloom, cards: cards,
    keyLight: keyLight, fillLight: fillLight, rimLight: rimLight,
    tex: tex, makeMat: makeMat, resize: resize, hemi: hemi, envTexture: envTexture,
    quality: function () {
      return { dpr: renderer.getPixelRatio(), step: DPR_STEPS[dprIdx], downgrades: gov.steps };
    }
  };
})();
