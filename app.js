/* Pluletter - 复刻 + 衍生贺卡画廊
 * 纯前端，无构建步骤。数据保存在 localStorage。
 */
(function () {
  'use strict';

  var CARDS = [
    {
      id: 'winter-moonlight', name: '冬夜月光', origin: '原站复刻',
      cover: 'assets/cards/winter-moonlight/cover.webp', caption: '',
      to: '', body: '愿这个冬天的每一束光，都恰好落在你身上。', sign: ''
    },
    {
      id: 'forest-letter', name: '森林来信', origin: '原站复刻',
      cover: 'assets/cards/forest-letter/cover.webp', caption: '',
      to: '', body: '把没说出口的话，交给森林里的风。', sign: ''
    },
    {
      id: 'gift-atelier', name: '礼物工坊', origin: '原站复刻',
      cover: 'assets/cards/gift-atelier/cover.webp', caption: '',
      to: '', body: '愿你拆开的每一份礼物，都是刚刚好的惊喜。', sign: ''
    },
    {
      id: 'snow-town', name: '雪夜小镇', origin: '原站复刻',
      cover: 'assets/cards/snow-town/cover.webp', caption: '',
      to: '', body: '雪落下来的时候，愿你也有人可念、有家可回。', sign: ''
    },
    {
      id: 'birthday', name: '生日快乐', origin: '衍生贺卡',
      cover: 'assets/cards/generated/norm/birthday/base.webp', caption: '生日快乐',
      to: '亲爱的你', body: '新的一岁，愿所有美好都如约而至。愿你眼里有光，心里有暖，走过的每一步都算数。', sign: '永远为你庆生的人'
    },
    {
      id: 'bestie', name: '致闺蜜', origin: '衍生贺卡',
      cover: 'assets/cards/generated/norm/bestie/base.webp', caption: '给我的女孩',
      to: '我的女孩', body: '世界再吵，在你面前我永远可以做小孩。愿你被爱，也被自己偏爱。', sign: '你的另一半姐妹'
    },
    {
      id: 'thanks', name: '谢谢你', origin: '衍生贺卡',
      cover: 'assets/cards/generated/norm/thanks/base.webp', caption: '谢谢你',
      to: '谢谢你', body: '那些你随手做的小事，我都记着。谢谢你没有放弃我，也谢谢你一直是我。', sign: '被你照顾的人'
    },
    {
      id: 'newyear', name: '新年心愿', origin: '衍生贺卡',
      cover: 'assets/cards/generated/norm/newyear/base.webp', caption: '新年快乐',
      to: '新的一年的你', body: '愿旧岁的遗憾都翻篇，新年的愿望有着落。所求皆如愿，所行化坦途。', sign: '陪你跨年的人'
    },
    {
      id: 'love', name: '表白心意', origin: '衍生贺卡',
      cover: 'assets/cards/generated/norm/love/base.webp', caption: '喜欢你',
      to: '想说给你听的人', body: '我不太会说漂亮话，但我想把每一个普通的日子，都过成有你的样子。', sign: '喜欢你的人'
    }
  ];

  // 源站的分层图只在四张原卡上存在；衍生卡用金箔星片补几层浮起装饰，
  // 这样两类卡片在倾斜时都会出现纸面与装饰之间的真实位移差。
  var STAR1 = 'assets/cards/winter-moonlight/elements/star-1.webp';
  var STAR2 = 'assets/cards/winter-moonlight/elements/star-2.webp';
  var STAR3 = 'assets/cards/forest-letter/elements/star-gold.webp';
  var FLAKE = 'assets/cards/winter-moonlight/elements/snowflake-3.webp';
  var ORNAMENTS = {
    birthday: [
      { src: STAR2, x: 7, y: 9, w: 9, lift: .026 },
      { src: STAR3, x: 82, y: 8, w: 7, lift: .030 },
      { src: STAR1, x: 86, y: 52, w: 6, lift: .020, bob: .0012 },
      { src: STAR1, x: 6, y: 70, w: 7, lift: .016 }
    ],
    bestie: [
      { src: STAR2, x: 78, y: 9, w: 8, lift: .030, bob: .0012 },
      { src: STAR3, x: 9, y: 13, w: 7, lift: .024 },
      { src: STAR1, x: 7, y: 64, w: 7, lift: .018 },
      { src: STAR3, x: 84, y: 76, w: 6, lift: .026 }
    ],
    thanks: [
      { src: STAR1, x: 10, y: 8, w: 7, lift: .022 },
      { src: STAR3, x: 80, y: 11, w: 8, lift: .028 },
      { src: STAR2, x: 85, y: 58, w: 7, lift: .030, bob: .0012 },
      { src: STAR1, x: 8, y: 82, w: 6, lift: .016 }
    ],
    newyear: [
      { src: FLAKE, x: 8, y: 9, w: 9, lift: .030, bob: .0015 },
      { src: STAR1, x: 84, y: 8, w: 7, lift: .020 },
      { src: STAR2, x: 80, y: 70, w: 8, lift: .026 },
      { src: STAR3, x: 7, y: 74, w: 6, lift: .016 }
    ],
    love: [
      { src: STAR2, x: 10, y: 11, w: 8, lift: .028, bob: .0012 },
      { src: STAR3, x: 82, y: 10, w: 7, lift: .022 },
      { src: STAR1, x: 85, y: 64, w: 6, lift: .018 },
      { src: STAR3, x: 9, y: 78, w: 7, lift: .030 }
    ]
  };

  var FONTS = {
    kai: '"STKaiti", "KaiTi", "Kaiti SC", serif',
    song: '"SimSun", "Songti SC", serif',
    hei: '"Microsoft YaHei", "PingFang SC", sans-serif'
  };

  var STORE_KEY = '3dcards-clone:v1';
  var n = CARDS.length;
  var active = 0;
  var flipped = false;
  var overrides = load();
  var selectedFont = 'kai';
  var dragStart = null;
  var dragDx = 0;
  var moved = false;
  var suppressClick = false;
  var downCard = null;
  var resizeTimer = 0;

  var $ = function (sel) { return document.querySelector(sel); };
  var stage = $('#stage');
  var scene = $('#scene');
  var stageBg = $('#stageBg');
  var stageBgArt = $('#stageBgArt');
  var stageBgTint = $('#stageBgTint');
  var thumbs = $('#thumbs');
  var viewport = $('#viewport');
  var backdrop = $('#backdrop');
  var editor = $('#editor');
  var outbox = $('#outbox');
  var toastEl = $('#toast');
  var cardsEls = [];
  var sfx = { open: $('#sfxOpen'), close: $('#sfxClose'), switch: $('#sfxSwitch') };
  var ready = false;
  var px = 0, py = 0, targetPx = 0, targetPy = 0;
  var lastMove = -9999, idleAmp = 0, reduceMotion = false;
  try { reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* noop */ }

  var Z_SCALE = 2400;   // lift 0.010 -> 24px，0.028 -> 67px，纸面在 z=0

  function makeLayer(src, box, lift, bob, k) {
    var img = document.createElement('img');
    img.className = 'card-layer';
    img.src = src;
    img.alt = '';
    img.draggable = false;
    for (var key in box) {
      if (!box.hasOwnProperty(key) || box[key] === 'auto') continue;
      img.style[key] = box[key];
    }
    var l = lift || .012;
    img.style.setProperty('--z', String(Math.round(l * Z_SCALE)));
    img.style.setProperty('--dx', String(Math.round(l * 600)));
    img.style.setProperty('--dy', String(Math.round(l * 540)));
    // 抬到 z 高度后透视会把它放大，这里按投影比例缩回去，保证和纸面图案对得上
    img.style.setProperty('--inv', ((900 - l * Z_SCALE) / 900).toFixed(4));
    if (bob) {
      img.dataset.bob = '1';
      img.style.setProperty('--bob-dur', (3.8 + (k % 4) * .46).toFixed(2) + 's');
      img.style.setProperty('--bob-amp', (-(bob * 2600)).toFixed(1) + 'px');
      img.style.animationDelay = (-(k * .83) % 4).toFixed(2) + 's';
    }
    return img;
  }

  function play(name) {
    var a = sfx[name];
    if (!a) return;
    try { a.currentTime = 0; a.volume = .55; a.play().catch(function () {}); } catch (e) { /* blocked */ }
  }

  // 鼠标停住时让光自己缓慢游走，卡片不会变成一张静止的图
  function tick(now) {
    if (typeof now !== 'number') now = performance.now();
    var idle = !reduceMotion && now - lastMove > 1200;
    var t = now / 1000;
    // 两个不同周期的正弦叠加，走出一条不重复的“8”字，卡片自己也在慢慢转
    var ix = Math.sin(t * .38) * .58 + Math.sin(t * .17 + 1.3) * .16;
    var iy = Math.cos(t * .31 + .6) * .42 + Math.sin(t * .11) * .09;
    idleAmp += ((idle ? 1 : 0) - idleAmp) * .025;
    var gx = targetPx * (1 - idleAmp) + ix * idleAmp;
    var gy = targetPy * (1 - idleAmp) + iy * idleAmp;
    px += (gx - px) * .13;
    py += (gy - py) * .13;
    // 只把鼠标变量写到当前这张卡上，其余九张不用跟着重算样式
    var host = cardsEls[active];
    if (host) {
      host.style.setProperty('--px', px.toFixed(3));
      host.style.setProperty('--py', py.toFixed(3));
    }
    // 书本里的装饰层跟着同一套鼠标变量走，但倍率不同 → 层间视差
    if (bookSpread && (flipped || bookF > .002)) {
      bookSpread.style.setProperty('--bx', px.toFixed(3));
      bookSpread.style.setProperty('--by', py.toFixed(3));
    }
    // 背景慢半拍地跟着手走：位移小、方向反，看着像在书后面很远的地方
    if (stageBg && (flipped || bookF > .002)) {
      stageBg.style.setProperty('--bgx', (-px).toFixed(3));
      stageBg.style.setProperty('--bgy', (-py).toFixed(3));
    }
    stepBook(now);
    requestAnimationFrame(tick);
  }

  function load() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; }
    catch (e) { return {}; }
  }
  function persist() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(overrides)); } catch (e) { /* private mode */ }
  }
  function card(i) {
    var base = CARDS[i];
    var o = overrides[base.id] || {};
    return {
      id: base.id, name: base.name, origin: base.origin, cover: base.cover, caption: base.caption,
      to: o.to !== undefined ? o.to : base.to,
      body: o.body !== undefined ? o.body : base.body,
      sign: o.sign !== undefined ? o.sign : base.sign,
      font: o.font || 'kai'
    };
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  // #rrggbb + alpha → rgba()，给背景暗角用
  function rgba(hex, a) {
    var h = String(hex).replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var v = parseInt(h, 16);
    return 'rgba(' + ((v >> 16) & 255) + ', ' + ((v >> 8) & 255) + ', ' + (v & 255) + ', ' + a + ')';
  }

  // 卡片按需搭建：首屏只搭入画的那几张，其余在空闲时间一张张补。
  // built 与 cardsEls 都保持稀疏数组 —— 索引就是卡片序号，forEach 会跳过还没搭的空位。
  var built = [];

  function fillCard(el, i) {
    var c = card(i);
    el.querySelector('.card-caption').textContent = c.caption || '';
    el.querySelector('.back-title').textContent = c.to ? c.to + '：' : c.name;
    el.querySelector('.back-line').textContent = c.body;
    var sign = el.querySelector('.back-sign');
    sign.textContent = c.sign ? '- ' + c.sign : '';
    el.querySelector('.back-paper').style.setProperty('--msg-font', FONTS[c.font] || FONTS.kai);
  }

  function buildCard(i) {
    if (built[i]) return;
    built[i] = true;

    var el = document.createElement('article');
    el.className = 'card';
    el.dataset.index = String(i);
    var layers = window.CARD_LAYERS && window.CARD_LAYERS[CARDS[i].id];
    var frontSrc = layers ? layers.base : CARDS[i].cover;
    el.innerHTML =
      '<div class="card-tilt"><div class="card-inner">' +
        '<div class="card-face card-front">' +
          '<div class="card-sheet">' +
            '<img class="card-base" src="' + frontSrc + '" alt="' + CARDS[i].name + '贺卡" draggable="false" decoding="async"' +
              (i === active ? ' fetchpriority="high"' : '') + ' />' +
            '<div class="card-light"></div>' +
            '<div class="card-sheen"></div>' +
          '</div>' +
          '<div class="card-layers"></div>' +
          '<div class="card-caption"></div>' +
        '</div>' +
        '<div class="card-face card-back">' +
          '<div class="back-paper">' +
            '<span class="back-kicker">For you</span>' +
            '<h2 class="back-title"></h2>' +
            '<p class="back-line"></p>' +
            '<p class="back-sign"></p>' +
          '</div>' +
        '</div>' +
      '</div></div>';
    if (layers) {
      var front = el.querySelector('.card-layers');
      var size = layers.size || [940, 1316];
      layers.items.forEach(function (item, k) {
        front.appendChild(makeLayer(item.src, {
          left: item.x / size[0] * 100 + '%',
          top: item.y / size[1] * 100 + '%',
          width: item.w / size[0] * 100 + '%',
          height: item.h / size[1] * 100 + '%'
        }, item.lift, item.bob, k));
      });
    } else {
      // 衍生贺卡没有源站分层，用金箔星片做几层浮起装饰，保持同一个材质系统
      var orn = el.querySelector('.card-layers');
      (ORNAMENTS[CARDS[i].id] || []).forEach(function (o, k) {
        orn.appendChild(makeLayer(o.src, {
          left: o.x + '%', top: o.y + '%', width: o.w + '%', height: 'auto'
        }, o.lift, o.bob, k));
      });
    }
    el.addEventListener('click', function () {
      // 指针捕获时 click 不会落到卡片上，真正的轻点判定在 endDrag 里；
      // 这里只兜底处理键盘/辅助技术合成出来的 click
      if (suppressClick || downCard) return;
      if (i === active) toggleFlip(); else select(i);
    });
    scene.appendChild(el);
    cardsEls[i] = el;
    fillCard(el, i);
    // 新卡落地就摆到扇面位置，别先叠在正中再等下一次 layout；
    // 拖动中不重排，免得把手上那段位移弹回去
    if (!dragStart) layout();
  }

  function buildThumb(i) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'thumb';
    btn.setAttribute('aria-label', '看看「' + CARDS[i].name + '」');
    // 缩略图只有 32px 宽，用 180px 的背景小图（4~8KB）就够了；
    // 用封面原图会把九张 940px 的大图全部拉到首屏，等于把后台加载又拽回前台
    btn.innerHTML = '<img src="assets/cards/bg/' + CARDS[i].id + '.webp" alt="" width="32" height="44" decoding="async" />';
    btn.addEventListener('click', function () { select(i); });
    thumbs.appendChild(btn);
  }

  function build() {
    for (var i = 0; i < n; i++) buildThumb(i);
    // 首屏只搭当前这张与左右各两张：这五张会入画
    for (var k = -2; k <= 2; k++) buildCard((active + k + n) % n);
  }

  function refreshContent() {
    cardsEls.forEach(fillCard);
  }

  function layout(dx) {
    dx = dx || 0;
    var spread = window.innerWidth < 640 ? .48 : 1;
    // 聚焦：点开一张卡时其余全部退场，只把这一张往前推，作为"立体书展开"的前摇
    var focusMode = stage.classList.contains('is-focus');
    var fk = window.innerWidth < 640 ? .62 : 1;
    // WebGL 渲染层按这份数据摆放 3D 卡片，与 CSS 布局共用同一套数值
    var gl = window.__glLayout || (window.__glLayout = []);
    cardsEls.forEach(function (el, i) {
      var off = i - active;
      if (off > n / 2) off -= n;
      if (off < -n / 2) off += n;
      var a = Math.abs(off);
      var s = off < 0 ? -1 : 1;
      var hidden = a > 2 || (focusMode && a !== 0);
      var tx = (a === 0 ? 0 : s * (a === 1 ? 240 : 430) * spread) + dx * (a === 0 ? 1 : .85);
      var tz = a === 0 ? (focusMode ? 210 * fk : 0) : (a === 1 ? -120 : -240);
      var ry = a === 0 ? (focusMode ? 0 : 0) : -s * (a === 1 ? 24 : 32);
      var sc = a === 0 ? (focusMode ? 1 + .18 * fk : 1) : (a === 1 ? .88 : .8);
      el.style.transform = 'translate3d(calc(-50% + ' + tx + 'px), -50%, ' + tz + 'px) rotateY(' + ry + 'deg) scale(' + sc + ')';
      el.style.zIndex = String(100 - a * 10);
      el.style.opacity = hidden ? '0' : '1';
      el.style.pointerEvents = hidden ? 'none' : 'auto';
      el.style.filter = '';
      el.classList.toggle('is-dim', a !== 0);
      el.classList.toggle('is-active', a === 0);
      el.classList.toggle('flipped', flipped && a === 0);
      // WebGL 侧不做翻转：书页摊开本身已经交代了"打开"这件事，
      // 再让卡片翻过去会和书页抢动作，而且卡片背面是无光的纸，看起来像块黑板。
      // DOM 侧仍保留 .flipped，供 WebGL 不可用时的 CSS 兜底路径使用。
      gl[i] = { tx: tx, tz: tz, ry: ry, sc: sc, dim: a !== 0, on: !hidden, flip: false };
    });
  }

  function syncThumbs() {
    Array.prototype.forEach.call(thumbs.children, function (b, i) {
      var on = i === active;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function syncHint() {
    var hint = $('#hint');
    hint.textContent = flipped
      ? '贺卡已翻开，点「合上贺卡」或按 Esc 返回'
      : '移动鼠标看光泽与浮层 · 拖动卡片切换 · 点「翻开」读祝福';
  }

  // ---------- 翻开的立体书 ----------
  // 每张卡的内页都不一样：
  //  · 四张复刻卡把源站的分层元素抬起来当浮雕，窗里只留它自己的淡影；
  //  · 六张衍生卡没有可分离的元素图，改用自己画稿的一个局部做窗内插画。
  var INTERIORS = {
    'winter-moonlight': { orn: 'assets/cards/winter-moonlight/elements/moon.webp', ornW: 56, ornY: '47%' },
    'forest-letter':    { orn: 'assets/cards/forest-letter/elements/envelope.webp', ornW: 66, ornY: '52%' },
    'gift-atelier':     { orn: 'assets/cards/gift-atelier/elements/ornament-pair.webp', ornW: 54, ornY: '50%' },
    'snow-town':        { orn: 'assets/cards/snow-town/elements/snowman.webp', ornW: 52, ornY: '58%' },
    'birthday': { art: 'assets/cards/generated/norm/birthday/base.webp', zoom: 200, at: '50% 41%' },
    'bestie':   { art: 'assets/cards/generated/norm/bestie/base.webp',   zoom: 218, at: '49% 45%' },
    'thanks':   { art: 'assets/cards/generated/norm/thanks/base.webp',   zoom: 200, at: '50% 44%' },
    'newyear':  { art: 'assets/cards/generated/norm/newyear/base.webp',  zoom: 195, at: '50% 43%' },
    // 这两张窗洞偏右，倍率稍大一点才把窗沿那圈金边挤出取景框
    'love':     { art: 'assets/cards/generated/norm/love/base.webp',     zoom: 218, at: '49% 45%' }
  };

  // 背景主色：一张封面模糊之后往往只剩一片灰米色（白底的卡尤其），
  // 这张表给每张卡补一个色相，用 mix-blend-mode: color 叠上去 —— 只换色相、不动明暗。
  // 第二个数是个"加多少"：深色封面（夜空、森林）本身就有颜色，加多了反而糊成灰，
  // 所以只给一点点；浅色封面加得多些，背景才不会退成一团白。
  var BG_TINT = {
    'winter-moonlight': ['#3c4a68', .3],
    'forest-letter':    ['#3f4a3c', .28],
    'gift-atelier':     ['#8c4a40', .5],
    'snow-town':        ['#39465e', .26],
    'birthday':         ['#c98f86', .36],
    'bestie':           ['#b47a8b', .46],
    'thanks':           ['#b39b6b', .42],
    'newyear':          ['#3b415e', .24],
    'love':             ['#bf7480', .4]
  };

  // 内页的飘落物按画面配，不搞"一律下雪"：
  // 月光是金尘、森林是萤火、雪镇是雪、生日是纸屑、闺蜜和表白是花瓣、
  // 谢谢你飘草叶、新年升火星。数量和尺寸都压在"像真的飘着"这一档。
  var LEFT_FX = {
    'winter-moonlight': [['dust', 16], ['spark', 7]],
    'forest-letter':    [['firefly', 12], ['spark', 8]],
    'gift-atelier':     [['dust', 13], ['spark', 9]],
    'snow-town':        [['snow', 20], ['spark', 5]],
    'birthday':         [['confetti', 20], ['spark', 7]],
    'bestie':           [['petal', 14], ['spark', 5]],
    'thanks':           [['leaf', 12], ['dust', 7]],
    'newyear':          [['ember', 15], ['spark', 8]],
    'love':             [['petal', 15], ['ember', 8]]
  };

  // 封面切成 7 片，逐片加一点旋转 → 整页翻动时是弯的，不是一块硬板
  var BOOK_N = 16;
  var PAPER_GRAD = 'linear-gradient(158deg, #fffdf8 0%, #faf5ea 44%, #f3ebdd 100%)';
  var bookF = 0;        // 0 = 合上（只见封面） 1 = 摊开
  var bookV = 0;        // 弹簧速度
  var bookLast = 0;
  var bookHold = 0;      // 翻开后先让封面站住一会儿，再起翻
  var bookSlices = [];
  var bookSpread = null;

  // 把这一页的飘落物搭出来。位置/时长/大小都用内联变量写，
  // 动画本身交给 CSS 关键帧跑（走合成层，不占主线程）。
  function buildLeftFx() {
    var box = $('#leftFx');
    if (!box) return;
    var h = box.clientHeight || 0;
    if (h) box.style.setProperty('--fall', h.toFixed(0) + 'px');
    var list = LEFT_FX[card(active).id] || [['dust', 14]];
    var html = '';
    for (var k = 0; k < list.length; k++) {
      var kind = list[k][0], num = list[k][1];
      for (var i = 0; i < num; i++) {
        var x = ((i + Math.random() * .85) / num * 100).toFixed(2);
        var du = (7 + Math.random() * 8).toFixed(2);
        var dl = (-Math.random() * 15).toFixed(2);
        var sc = (.55 + Math.random() * .8).toFixed(2);
        var o = (.38 + Math.random() * .52).toFixed(2);
        var dr = Math.round(160 + Math.random() * 260);
        html += '<i class="p p--' + kind + '" style="--x:' + x + '%;--du:' + du +
          's;--dl:' + dl + 's;--sc:' + sc + ';--o:' + o + ';--dr:' + dr + '"></i>';
      }
    }
    box.innerHTML = html;
  }

  // 祝福写长了就自己收一收：先撤掉顶部那支压花、把版心收紧，
  // 还不够就逐级缩字号 —— 半页纸就这么大，不能让它从页边漏出去
  function fitRightPage() {
    var box = $('#book .book-right .book-page-inner');
    var body = $('#bookBody');
    if (!box || !body) return;
    body.style.fontSize = '';
    box.classList.remove('is-tight');
    if (box.scrollHeight > box.clientHeight + 2) box.classList.add('is-tight');
    var g = 0;
    while (box.scrollHeight > box.clientHeight + 2 && g++ < 26) {
      var s = parseFloat(getComputedStyle(body).fontSize) - .4;
      if (s < 7) break;
      body.style.fontSize = s.toFixed(1) + 'px';
    }
  }

  function fillBook() {
    var c = card(active);
    var it = INTERIORS[c.id] || {};
    var left = $('#bookLeftInner');
    var art = $('#bookArt');
    var orn = $('#bookOrnament');

    if (it.art) {
      art.style.backgroundImage = 'url("' + it.art + '")';
      art.style.backgroundSize = it.zoom + '%';
      art.style.backgroundPosition = it.at || '50% 44%';
    } else {
      art.style.backgroundImage = c.cover ? 'url("' + c.cover + '")' : 'none';
      art.style.backgroundSize = '175%';
      art.style.backgroundPosition = '50% 44%';
    }

    if (it.orn) {
      orn.src = it.orn;
      orn.hidden = false;
      orn.style.setProperty('--orn-w', (it.ornW || 60) + '%');
      orn.style.left = it.ornX || '50%';
      orn.style.top = it.ornY || '52%';
    } else {
      orn.hidden = true;
      orn.removeAttribute('src');
    }
    left.classList.toggle('has-orn', !!it.orn);

    var wash = 'url("' + (it.art || c.cover) + '")';
    $('#leftWash').style.backgroundImage = wash;
    $('#rightWash').style.backgroundImage = wash;

    // 背景用它自己的 180px 小图放大重模糊：原图是 940px，
    // 全屏糊一张要几十毫秒，小图只要几毫秒，糊完看不出差别
    if (stageBgArt) {
      stageBgArt.style.backgroundImage = 'url("assets/cards/bg/' + c.id + '.webp")';
    }
    var tint = BG_TINT[c.id];
    if (stageBgTint) {
      stageBgTint.style.background = tint ? tint[0] : 'transparent';
      stageBgTint.style.opacity = tint ? String(tint[1]) : '0';
    }
    // 暗角用这张卡自己的色相压，四周才不是一块死黑
    if (stageBg) {
      stageBg.style.setProperty('--bg-edge', tint ? rgba(tint[0], .42) : 'rgba(24, 18, 10, .36)');
    }

    $('#bookTheme').textContent = c.caption || c.name;
    $('#bookTo').textContent = c.to ? c.to + '：' : '';
    $('#bookBody').textContent = c.body;
    $('#bookSign').textContent = c.sign ? '- ' + c.sign : '';
    $('#book .book-right .book-page-inner').style.setProperty('--msg-font', FONTS[c.font] || FONTS.kai);
    buildLeftFx();
    fitRightPage();
  }

  // 把封面切成一条条竖片，每一片都拿整张封面当背景、只露出自己那一列，
  // 于是无论怎么弯，拼回去仍然是一整张画。
  // 背面不切片：合页转过 90° 之后看到的就是它，整张纸才不会有接缝。
  function buildLeaf() {
    var leaf = $('#bookLeaf');
    if (!leaf) return;
    var w = leaf.offsetWidth, h = leaf.offsetHeight;
    if (!w || !h) return;
    var sw = w / BOOK_N;
    var cover = card(active).cover || '';
    var sizeStr = w.toFixed(1) + 'px ' + h.toFixed(1) + 'px';
    leaf.innerHTML = '';
    bookSlices = [];

    var fronts = document.createElement('div');
    fronts.className = 'leaf-fronts';
    var parent = fronts;
    for (var i = 0; i < BOOK_N; i++) {
      var sl = document.createElement('div');
      sl.className = 'leaf-slice';
      // 每片多让出 1.2px：相邻两片边缘的抗锯齿会各留半条透明像素，
      // 叠一点之后下一片就压在上一片的实色上，竖缝才不会透出白线
      sl.style.width = (i === BOOK_N - 1 ? sw : sw + 1.2).toFixed(2) + 'px';
      sl.style.left = i === 0 ? '0' : sw.toFixed(2) + 'px';
      sl.style.backgroundImage = 'url("' + cover + '")';
      sl.style.backgroundSize = sizeStr;
      sl.style.backgroundPosition = (-i * sw).toFixed(2) + 'px 0';
      // 每一片都带圆角会在顶边排出一排小锯齿，只给最外两片留圆角
      sl.style.borderRadius = i === 0 ? '3px 0 0 3px' : (i === BOOK_N - 1 ? '0 15px 15px 0' : '0');
      parent.appendChild(sl);
      parent = sl;
      bookSlices.push(sl);
    }
    leaf.appendChild(fronts);

    var back = document.createElement('div');
    back.className = 'leaf-back';
    back.style.backgroundImage = 'url("assets/paper-grain.png"), ' + PAPER_GRAD;
    back.style.backgroundSize = '180px 180px, ' + sizeStr;
    back.style.backgroundRepeat = 'repeat, no-repeat';
    // 内页设计整块搬过来：合页转过去看到的就是这张内页，落位时也就无缝
    var inner = $('#bookLeftInner');
    if (inner) {
      var clone = inner.cloneNode(true);
      clone.removeAttribute('id');
      var ids = clone.querySelectorAll('[id]');
      for (var q = 0; q < ids.length; q++) ids[q].removeAttribute('id');
      back.appendChild(clone);
    }
    leaf.appendChild(back);
    leaf._back = back;
    applyBook(bookF);
  }

  function applyBook(f) {
    if (!bookSpread) bookSpread = $('#bookSpread');
    if (bookSpread) bookSpread.style.setProperty('--f', f.toFixed(4));
    var leaf = $('#bookLeaf');
    if (!leaf) return;
    var cnt = bookSlices.length;   // 别叫 n：模块级 n = CARDS.length，同名两义最容易改错
    // 弯曲在中途最大、两端归零：合上和摊平的时候都得是平的
    var curl = Math.sin(Math.PI * clamp(f, 0, 1));
    // 14° 而不是 22°：切片是平面四边形，透视会把朝向观者的那几片放大一点，
    // 底边就露出一排"梳齿"（露出的是封面底部那道金边）。角度收小后齿高降到 1px 级
    var bend = -curl * 14;           // 总弯曲角，负号让自由端略微滞后
    // 投在右页上的那道折痕阴影：纸立起来时最重，合上与落平都没有
    if (bookSpread) bookSpread.style.setProperty('--sh', curl.toFixed(3));
    var base = -180 * f - bend / 2;  // 减一半，让折痕一侧的角度仍是 -180f
    leaf.style.setProperty('--fr', base.toFixed(2) + 'deg');
    if (!cnt) return;
    var flat = Math.abs(bend) < .05;
    var step = bend / Math.max(1, cnt - 1);
    for (var i = 0; i < cnt; i++) {
      bookSlices[i].style.setProperty('--a', (i === 0 ? 0 : step).toFixed(2) + 'deg');
      // 平放时撤掉切片的分层，否则每片的合成边界会在封面上留下一道竖缝
      bookSlices[i].style.transform = flat ? 'none' : '';
    }
    // 背面的明暗：正对观者最亮，侧过去最暗
    var back = leaf._back;
    if (back) {
      var k = .80 + .20 * Math.abs(Math.cos((base + 180) * Math.PI / 180));
      back.style.filter = k > .999 ? 'none' : 'brightness(' + k.toFixed(3) + ')';
    }
  }

  // 临界阻尼弹簧：稍微过冲一点点，纸落下去时有"啪"的一下
  function stepBook(now) {
    var dt = Math.min(.05, (now - bookLast) / 1000);
    bookLast = now;
    if (!(dt > 0)) return;
    if (now < bookHold) { applyBook(bookF); return; }
    var target = flipped ? 1 : 0;
    // 已经停在目标位置：没什么可积分了，但收尾还得跑
    // （开书后 120ms 的 hold 里立刻合上时，bookF 还是 0，这里一 return 就永远收不了书）
    if (bookF === target && Math.abs(bookV) < .0008) { afterBook(); return; }
    if (reduceMotion) { bookF = target; bookV = 0; applyBook(bookF); afterBook(); return; }
    var a = (target - bookF) * 92 - bookV * 17.2;
    bookV += a * dt;
    bookF += bookV * dt;
    if (Math.abs(target - bookF) < .0025 && Math.abs(bookV) < .03) { bookF = target; bookV = 0; }
    applyBook(bookF);
    afterBook();
  }

  function afterBook() {
    if (!flipped && bookF <= .0009 && stage.classList.contains('is-open')) finishClose();
  }

  // 书收起时挂 aria-hidden="true"，可里面那枚「合上贺卡」按钮还在 tab 序里，
  // 焦点会跑进一个对读屏器"不存在"的子树。inert + tabindex 一起关，才算真收起
  var bookFocusTimer = 0;
  function setBookOpen(o) {
    var book = $('#book'), close = $('#bookClose');
    book.setAttribute('aria-hidden', o ? 'false' : 'true');
    clearTimeout(bookFocusTimer);
    if (o) {
      book.removeAttribute('inert');
      close.removeAttribute('tabindex');
      // 这枚按钮是 .4s 之后才 fade-in 的，等它真出现再把焦点递进去，别落到一个看不见的东西上
      bookFocusTimer = setTimeout(function () {
        if (flipped && stage.classList.contains('is-open')) close.focus({ preventScroll: true });
      }, 900);
    } else {
      // 先记住焦点在不在书里：一加 inert，里面的焦点就已经被浏览器丢到 body 了
      var hadFocus = book.contains(document.activeElement);
      book.setAttribute('inert', '');
      close.setAttribute('tabindex', '-1');
      if (hadFocus) $('#flipBtn').focus({ preventScroll: true });
    }
  }

  function finishClose() {
    stage.classList.remove('is-open');
    setBookOpen(false);
    layout();
    syncHint();
    syncFlipButton();
    clearTimeout(focusTimer);
    focusTimer = setTimeout(function () { if (!flipped) leaveFocus(); }, 200);
  }

  function select(i) {
    var wasFlipped = flipped;
    if (wasFlipped) { flipped = false; bookF = 0; bookV = 0; bookHold = 0; }
    stage.classList.remove('is-focus');
    active = (i + n) % n;
    flipped = false;
    stage.classList.remove('is-open');
    setBookOpen(false);
    // 这张可能还在后台队列里，先补上再摆位
    buildCard(active);
    layout();
    syncThumbs();
    syncHint();
    syncFlipButton();
    applyBook(0);
    // 书合着的时候合页不可见，等 openBook 时再搭，省一次首屏的切片与整页克隆
    if (wasFlipped) buildLeaf();
    if (ready) play(wasFlipped ? 'close' : 'switch');
    history.replaceState(null, '', '#card=' + CARDS[active].id);
  }

  // 点卡片 → 先让别的卡退场、这张往前推 → 再像立体书一样摊开
  var focusTimer = 0;

  function enterFocus() {
    stage.classList.add('is-focus');
    layout();
  }

  function leaveFocus() {
    stage.classList.remove('is-focus');
    layout();
  }

  function openBook() {
    clearTimeout(focusTimer);
    if (flipped) return;
    flipped = true;
    fillBook();
    bookF = 0; bookV = 0;
    bookHold = performance.now() + 120;   // 先让合上的封面站住一下，再起翻
    applyBook(0);
    stage.classList.add('is-open');
    setBookOpen(true);
    buildLeaf();
    if (ready) play('open');
    layout();
    syncHint();
    syncFlipButton();
  }

  function closeBook(silent) {
    clearTimeout(focusTimer);
    if (!flipped) return;
    flipped = false;
    bookHold = 0;
    if (ready && !silent) play('close');
    syncFlipButton();
    // 封面翻回 0 时由 stepBook → finishClose 收起整本书
    if (reduceMotion) { bookF = 0; bookV = 0; applyBook(0); finishClose(); }
  }

  function toggleFlip() {
    if (flipped) { closeBook(); return; }
    if (stage.classList.contains('is-focus')) { openBook(); return; }
    enterFocus();
    focusTimer = setTimeout(function () {
      if (!flipped) openBook();
    }, 430);
  }

  function syncFlipButton() {
    var b = $('#flipBtn');
    b.setAttribute('aria-label', flipped ? '合上贺卡' : '翻开贺卡');
    b.title = flipped ? '合上' : '翻开';
  }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }

  function openDrawer(which) {
    closeDrawer();
    backdrop.hidden = false;
    which.hidden = false;
  }
  function closeDrawer() {
    backdrop.hidden = true;
    editor.hidden = true;
    outbox.hidden = true;
  }

  function fillEditor() {
    var c = card(active);
    $('#previewImg').src = c.cover;
    $('#previewBadge').textContent = c.origin;
    $('#previewName').textContent = c.name;
    $('#toInput').value = c.to || '';
    $('#bodyInput').value = c.body || '';
    $('#signInput').value = c.sign || '';
    selectedFont = c.font || 'kai';
    Array.prototype.forEach.call(document.querySelectorAll('#fontChips .chip'), function (chip) {
      chip.classList.toggle('is-active', chip.dataset.font === selectedFont);
    });
    var sel = $('#themeSelect');
    sel.value = c.id;
  }

  function openEditor() {
    fillEditor();
    openDrawer(editor);
  }

  function saveEditor() {
    var id = CARDS[active].id;
    overrides[id] = {
      to: $('#toInput').value.trim(),
      body: $('#bodyInput').value.trim(),
      sign: $('#signInput').value.trim(),
      font: selectedFont
    };
    persist();
    refreshContent();
    closeDrawer();
    closeBook(true);
    enterFocus();
    clearTimeout(focusTimer);
    focusTimer = setTimeout(function () { if (!flipped) openBook(); }, 430);
    renderOutbox();
    toast('已保存，并为你翻开贺卡');
  }

  // 把编辑器里正在写的这张卡打包成一个自包含的 HTML：
  // 图片全部内联成 data URI，不依赖本目录的任何文件，发给谁都能直接打开
  function exportCard() {
    if (!window.ShareExport) { toast('导出模块没加载，刷新页面再试'); return; }
    // file:// 下浏览器不允许 fetch 本地文件，图片转不成 base64
    if (location.protocol === 'file:') {
      toast('导出要经本地服务器打开：python -m http.server 8787');
      return;
    }
    var c = CARDS[active];
    var it = INTERIORS[c.id] || {};
    var tint = BG_TINT[c.id];
    // 合上的卡面：复刻卡用 cover-base（没有抬起装饰的底板）+ 分层数据，
    // 和画廊里那张卡完全同一份；衍生卡没有分层，底板就是它自己，另加几片金箔星
    var ly = window.CARD_LAYERS && window.CARD_LAYERS[c.id];
    var cardBase = c.cover;
    var cardLayers = [];
    if (ly) {
      var sz = ly.size || [940, 1316];
      cardBase = ly.base;
      ly.items.forEach(function (t) {
        cardLayers.push({
          src: t.src,
          x: t.x / sz[0] * 100, y: t.y / sz[1] * 100,
          w: t.w / sz[0] * 100, h: t.h / sz[1] * 100,
          lift: t.lift || .012, bob: t.bob || 0
        });
      });
    } else {
      (ORNAMENTS[c.id] || []).forEach(function (o) {
        cardLayers.push({
          src: o.src, x: o.x, y: o.y, w: o.w, h: 0,
          lift: o.lift || .012, bob: o.bob || 0
        });
      });
    }
    var payload = {
      name: c.name,
      caption: c.caption || c.name,
      cardCaption: c.caption || '',
      to: $('#toInput').value.trim(),
      body: $('#bodyInput').value.trim() || c.body,
      sign: $('#signInput').value.trim(),
      font: FONTS[selectedFont] || FONTS.kai,
      cover: c.cover,
      cardBase: cardBase,
      cardLayers: cardLayers,
      bg: 'assets/cards/bg/' + c.id + '.webp',
      // 复刻卡没有可分离的插画，窗里用封面自己裁一块（和画廊里同一档倍率）
      art: it.art || c.cover,
      zoom: it.zoom || 175,
      at: it.at || '50% 44%',
      orn: it.orn || null,
      ornW: it.ornW || 60,
      ornY: it.ornY || '52%',
      fx: LEFT_FX[c.id] || [['dust', 14]],
      tint: tint ? tint[0] : '',
      tintK: tint ? tint[1] : 0,
      edge: tint ? rgba(tint[0], .42) : ''
    };
    var btn = $('#exportBtn');
    btn.disabled = true;
    toast('正在打包…');
    window.ShareExport.run(payload).then(function (filename) {
      toast('已导出「' + filename + '」，双击就能打开');
    }, function (err) {
      toast('导出失败：' + ((err && err.message) || '未知错误'));
    }).then(function () { btn.disabled = false; });
  }

  function currentShareText() {
    var to = $('#toInput').value.trim();
    var body = $('#bodyInput').value.trim();
    var sign = $('#signInput').value.trim();
    var title = CARDS[active].name;
    return [to ? to + '：' : title + ' ·', body, sign ? '- ' + sign : ''].filter(Boolean).join('\n');
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); resolve(); } catch (e) { reject(e); }
      document.body.removeChild(ta);
    });
  }

  function renderOutbox() {
    var list = $('#outboxList');
    var ids = Object.keys(overrides);
    if (!ids.length) {
      list.innerHTML = '<div class="empty-state">还没有保存的贺卡。<br />挑一张卡面，写下祝福，就能收进这里。</div>';
      return;
    }
    list.innerHTML = '';
    ids.forEach(function (id) {
      var i = CARDS.findIndex(function (c) { return c.id === id; });
      if (i < 0) return;
      var c = card(i);
      var item = document.createElement('div');
      item.className = 'outbox-item';
      item.innerHTML =
        '<img src="' + c.cover + '" alt="" />' +
        '<div class="meta"><h3>' + c.name + '</h3><p></p></div>' +
        '<button type="button" aria-label="删除">删除</button>';
      item.querySelector('p').textContent = (c.to ? c.to + '：' : '') + c.body;
      item.querySelector('button').addEventListener('click', function () {
        delete overrides[id];
        persist();
        refreshContent();
        renderOutbox();
        toast('已从寄件箱移除');
      });
      list.appendChild(item);
    });
  }

  // ---------- events ----------
  viewport.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    dragStart = { x: e.clientX, y: e.clientY };
    dragDx = 0;
    moved = false;
    // setPointerCapture 会把 pointerup / click 都重定向到 viewport，
    // 卡片自己的 click 收不到，所以在这里记下按在了哪张卡上，抬手时自己判定轻点
    downCard = e.target && e.target.closest ? e.target.closest('.card') : null;
    viewport.classList.add('dragging');
    try { viewport.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
  });
  viewport.addEventListener('pointermove', function (e) {
    // 以卡片自身为基准算偏移：鼠标扫过卡面时就能拿到完整倾角，
    // 而不是要横跨整个窗口才有反应
    var rect = viewport.getBoundingClientRect();
    var el = cardsEls[active];
    var w = (el && el.offsetWidth) || 320;
    var h = (el && el.offsetHeight) || 448;
    targetPx = clamp((e.clientX - (rect.left + rect.width / 2)) / (w * .62), -1, 1);
    targetPy = clamp((e.clientY - (rect.top + rect.height / 2)) / (h * .62), -1, 1);
    lastMove = performance.now();
    if (!dragStart) return;
    var dx = e.clientX - dragStart.x;
    var dy = e.clientY - dragStart.y;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) moved = true;
    dragDx = clamp(dx, -280, 280);
    layout(dragDx);
  });
  function endDrag() {
    if (!dragStart) return;
    viewport.classList.remove('dragging');
    if (Math.abs(dragDx) > 70) {
      select(active + (dragDx < 0 ? 1 : -1));
    } else if (!moved && downCard) {
      // 轻点：点当前这张就翻开，点别的就切过去
      var idx = parseInt(downCard.dataset.index, 10);
      if (idx === active) toggleFlip(); else select(idx);
    } else {
      layout();
    }
    downCard = null;
    if (moved) {
      suppressClick = true;
      setTimeout(function () { suppressClick = false; }, 0);
    }
    dragStart = null;
    dragDx = 0;
  }
  viewport.addEventListener('pointerup', endDrag);
  viewport.addEventListener('pointercancel', endDrag);
  viewport.addEventListener('pointerleave', function () { targetPx = 0; targetPy = 0; });

  var wheelLock = false;
  viewport.addEventListener('wheel', function (e) {
    if (Math.abs(e.deltaX) < 24 || Math.abs(e.deltaX) < Math.abs(e.deltaY) || wheelLock) return;
    wheelLock = true;
    select(active + (e.deltaX > 0 ? 1 : -1));
    setTimeout(function () { wheelLock = false; }, 320);
  }, { passive: true });

  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (!editor.hidden || !outbox.hidden) {
      if (e.key === 'Escape') closeDrawer();
      return;
    }
    if (e.key === 'ArrowRight' || e.key === 'd') { select(active + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'a') { select(active - 1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleFlip(); }
    else if (e.key === 'Escape') {
      // Esc 先合书，再退聚焦，最后才是什么都没有
      if (flipped) closeBook();
      else if (stage.classList.contains('is-focus')) leaveFocus();
    }
  });

  $('#flipBtn').addEventListener('click', toggleFlip);
  $('#bookClose').addEventListener('click', toggleFlip);
  $('#editBtn').addEventListener('click', openEditor);
  $('#outboxBtn').addEventListener('click', function () { renderOutbox(); openDrawer(outbox); });
  backdrop.addEventListener('click', closeDrawer);
  Array.prototype.forEach.call(document.querySelectorAll('[data-close]'), function (b) {
    b.addEventListener('click', closeDrawer);
  });

  $('#themeSelect').addEventListener('change', function (e) {
    var i = CARDS.findIndex(function (c) { return c.id === e.target.value; });
    if (i >= 0) { select(i); fillEditor(); }
  });
  Array.prototype.forEach.call(document.querySelectorAll('#fontChips .chip'), function (chip) {
    chip.addEventListener('click', function () {
      selectedFont = chip.dataset.font;
      Array.prototype.forEach.call(document.querySelectorAll('#fontChips .chip'), function (c) {
        c.classList.toggle('is-active', c === chip);
      });
    });
  });
  $('#resetBtn').addEventListener('click', function () {
    delete overrides[CARDS[active].id];
    persist();
    refreshContent();
    fillEditor();
    toast('已恢复这张卡片的默认祝福');
  });
  $('#copyBtn').addEventListener('click', function () {
    copyText(currentShareText()).then(function () { toast('祝福文案已复制'); })
      .catch(function () { toast('复制失败，请手动选择文字'); });
  });
  $('#saveBtn').addEventListener('click', saveEditor);
  $('#exportBtn').addEventListener('click', exportCard);
  window.addEventListener('resize', function () {
    layout();
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (flipped || bookF > .001) buildLeaf();
      buildLeftFx();
      fitRightPage();
    }, 180);
  });

  // ---------- init ----------
  var params = new URLSearchParams(location.hash.replace(/^#/, ''));
  var requested = params.get('card');
  if (requested) {
    var found = CARDS.findIndex(function (c) { return c.id === requested; });
    if (found >= 0) active = found;
  }
  var selectEl = $('#themeSelect');
  CARDS.forEach(function (c) {
    var opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = c.name + (c.origin === '衍生贺卡' ? ' · 衍生' : '');
    selectEl.appendChild(opt);
  });

  build();
  select(active);
  ready = true;
  tick();

  // 交给 WebGL 渲染层：卡片顺序、封面地址、衍生卡装饰
  // 调试用：可以手动把书的开合固定在任意进度
  window.__book = {
    apply: function (f) { bookF = f; bookV = 0; flipped = f > .5; applyBook(f); },
    freeze: function (f) { bookHold = 1e15; bookF = f; bookV = 0; flipped = f > .5; applyBook(f); },
    thaw: function () { bookHold = 0; },
    rebuild: buildLeaf,
    get f() { return bookF; },
    slices: function () { return bookSlices.map(function (s) { return [s.offsetLeft, s.offsetWidth, s.getAttribute('style') || '']; }); }
  };

  window.CARD_ORDER = CARDS.map(function (c) { return c.id; });
  window.CARD_COVERS = {};
  CARDS.forEach(function (c) { window.CARD_COVERS[c.id] = c.cover; });
  window.CARD_ORNAMENTS = ORNAMENTS;
  window.__galleryReady = false;

  // ---------- 首屏遮罩 / 后台补卡 ----------
  // 遮罩期间同时做两件事：等入画五张封面解码、空闲时把剩下四张补齐（补齐才发
  // gallery:ready，WebGL 导入时要抓全九张 .card）。两者都好了、且遮罩已显示满
  // 最低时长，才发 gallery:first-paint 淡出 —— 太快会闪一下，反而像没加载完。
  var painted = false;
  function reveal() {
    if (painted) return;
    painted = true;
    // 等这一帧真画出来再撤，别在封面还没上屏时就把遮罩拿走
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        window.dispatchEvent(new Event('gallery:first-paint'));
      });
    });
  }
  var visibleImgs = [];
  cardsEls.forEach(function (el) {
    var img = el && el.querySelector('.card-base');
    if (img) visibleImgs.push(img);
  });
  var decodes = visibleImgs.map(function (img) {
    return img.decode ? img.decode().catch(function () {}) : Promise.resolve();
  });
  var rest = [];
  for (var r = 0; r < n; r++) if (!built[r]) rest.push(r);
  var restDone;
  var restReady = new Promise(function (resolve) { restDone = resolve; });
  function finishBuild() {
    if (!dragStart) layout();
    window.__galleryReady = true;
    window.dispatchEvent(new Event('gallery:ready'));
    restDone();
  }
  function whenIdle(fn) {
    if ('requestIdleCallback' in window) requestIdleCallback(fn, { timeout: 1200 });
    else setTimeout(fn, 80);
  }
  function buildRest() {
    if (!rest.length) { finishBuild(); return; }
    var t0 = performance.now();
    // 一次 12ms 以内，超了就下一段空档继续，主线程不被长任务堵住
    do { buildCard(rest.shift()); } while (rest.length && performance.now() - t0 < 12);
    whenIdle(buildRest);
  }

  function timeout(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }
  // 遮罩最低显示时长：本地/缓存命中时几十毫秒就绪，撤得太快会像闪屏
  var bootAt = window.__bootAt || Date.now();
  var minBoot = Math.max(0, 1500 - (Date.now() - bootAt));
  Promise.all([
    Promise.race([Promise.all(decodes), timeout(1600)]),   // 入画封面解码，网络慢也别一直挡着
    Promise.race([restReady, timeout(2400)]),              // 九张全搭完（WebGL 导入要全叠卡）
    timeout(minBoot)
  ]).then(reveal);

  // 补卡和遮罩并行：用户还在看动画时，剩下四张就搭好了
  whenIdle(buildRest);
})();
