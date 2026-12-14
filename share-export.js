/* 把编辑器里正在写的那张卡导出成一个自包含的 HTML 文件。
 *
 * 单文件的意思是真的单文件：封面、插画、浮雕全部转成 data URI 内联，
 * 不引用本目录任何资源，发给别人双击就能翻开 —— 没有服务器、没有网络也行。
 *
 * 导出页是画廊那本书的"只剩一张卡"版本：同一套几何（--f 驱动的纯 CSS 3D）、
 * 同一套内页设计、同一套飘落物，但去掉了画廊、缩略条、WebGL，
 * 这样模板只有十几 KB，加上图也就一张照片大小。
 */
window.ShareExport = (function () {
  'use strict';

  // 金色线描小枝：和画廊里那一支是同一份 path
  var SPRIG =
    '<svg class="sprite" aria-hidden="true"><defs>' +
    '<path id="lf" d="M0 0 Q7.5 -6.4 15.6 0 Q7.5 6.4 0 0Z"/>' +
    '<symbol id="sprig" viewBox="0 0 168 46">' +
    '<g fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M5 23 Q46 15.5 88 23 T163 23"/>' +
    '<use href="#lf" transform="translate(19 20.5) rotate(-31)"/>' +
    '<use href="#lf" transform="translate(30 25.5) rotate(29)"/>' +
    '<use href="#lf" transform="translate(43 19) rotate(-34) scale(.94)"/>' +
    '<use href="#lf" transform="translate(54 26) rotate(27) scale(.9)"/>' +
    '<use href="#lf" transform="translate(69 19.5) rotate(-30) scale(.98)"/>' +
    '<use href="#lf" transform="translate(80 25.5) rotate(31) scale(.96)"/>' +
    '<use href="#lf" transform="translate(96 19.5) rotate(-33) scale(.92)"/>' +
    '<use href="#lf" transform="translate(107 25.5) rotate(28) scale(.9)"/>' +
    '<use href="#lf" transform="translate(122 20) rotate(-31) scale(.86)"/>' +
    '<use href="#lf" transform="translate(132 25.5) rotate(30) scale(.82)"/>' +
    '<path d="M145 23 q7 -3.4 13 0"/>' +
    '</g>' +
    '<g fill="currentColor"><circle cx="159" cy="23" r="1.7"/><circle cx="9" cy="23" r="1.1"/></g>' +
    '</symbol></defs></svg>';

  // 下面这段 CSS 里有约 120 行是从 styles.css 抄过来的（纸页、浮雕层、飘落物、金线框…）。
  // 导出页必须自包含，只能复制；改那边的视觉时记得同步这里，否则两边会慢慢漂移。
  // 已知差异：主站用 .is-tight 收紧版心，这里叫 .tight（两处都在 fitRightPage 里）。
  var CSS = `
*,*::before,*::after{box-sizing:border-box}
html,body{height:100%}
body{
  margin:0;overflow:hidden;background:#f1e9da;color:#463421;
  font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Noto Sans SC","Microsoft YaHei",sans-serif;
  -webkit-font-smoothing:antialiased;-webkit-tap-highlight-color:transparent;
  --gold:linear-gradient(135deg,#f7ebc6 0%,#c8a05a 15%,#f8f0d6 29%,#ad8544 47%,#efdcac 62%,#bd9754 78%,#f4e6bf 100%);
}
.sprite{position:absolute;width:0;height:0;overflow:hidden}
.stage{position:relative;width:100vw;height:100dvh;overflow:hidden;user-select:none}

/* 背景：这张卡自己的封面放大、重模糊，压一层雾面纸色 */
.sky{position:absolute;inset:0;z-index:0;overflow:hidden;pointer-events:none}
.sky-art{
  position:absolute;inset:-14%;
  background-size:150%;background-position:50% 46%;background-repeat:no-repeat;
  filter:blur(38px) saturate(1.45) brightness(.82) contrast(1.05);
  transform:scale(1.06) translate3d(calc(var(--bgx,0) * 16px),calc(var(--bgy,0) * 12px),0);
  will-change:transform;
}
.sky-tint{position:absolute;inset:0;mix-blend-mode:color;opacity:.3;pointer-events:none}
.sky-veil{
  position:absolute;inset:0;
  background:radial-gradient(112% 84% at 50% 44%,
    rgba(255,253,247,.26) 0%,rgba(250,242,228,.09) 48%,
    var(--bg-edge,rgba(24,18,10,.36)) 100%);
}

.book{
  position:relative;z-index:2;height:100%;
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;
  perspective:2800px;perspective-origin:50% 46%;
}
/* .deck 只负责占位与尺寸，和 .spread 原来一样大。
   封面卡面是它的兄弟节点 —— 必须在 spread 的 preserve-3d 之外，
   否则倾斜时翘起的半边会被页面平面切掉（iOS 上尤其明显） */
.deck{
  position:relative;flex:0 0 auto;
  width:min(92vw,calc(58vh * 1.4286),820px);aspect-ratio:1.4286;
  transform-style:flat;
}
.spread{
  position:absolute;inset:0;
  transform-style:preserve-3d;
  transform:
    translate3d(calc((1 - var(--f,0)) * -25%),0,0)
    scale(calc(.985 + .015 * clamp(0,var(--f,0),1)))
    rotateX(calc(var(--by,0) * -3.2deg))
    rotateY(calc(var(--bx,0) * 5deg));
}

.page{position:absolute;top:0;height:100%;width:50%;background:#fbf6ec;
  box-shadow:0 34px 60px -22px rgba(56,38,20,.40),0 4px 12px rgba(56,38,20,.10);}
.left{left:0;border-radius:15px 0 0 15px;opacity:clamp(0,calc((var(--f,0) - .93) * 16),1);}
.right{left:50%;border-radius:0 15px 15px 0;}
.right::after{
  content:'';position:absolute;left:0;top:0;bottom:0;width:17%;z-index:6;
  border-radius:inherit;pointer-events:none;
  background:linear-gradient(90deg,rgba(58,40,18,.40) 0%,rgba(58,40,18,.17) 38%,rgba(58,40,18,.04) 72%,rgba(58,40,18,0) 100%);
  opacity:calc(var(--sh,0) * .95);
}
.page::before{content:'';position:absolute;inset:0;z-index:8;border-radius:inherit;pointer-events:none;}
.left::before{box-shadow:inset 0 1.5px 0 rgba(255,255,255,.8),inset 1.5px 0 0 rgba(255,255,255,.72),inset 0 -1.5px 0 rgba(150,122,84,.08);}
.right::before{box-shadow:inset 0 1.5px 0 rgba(255,255,255,.8),inset -1.5px 0 0 rgba(255,255,255,.72),inset 0 -1.5px 0 rgba(150,122,84,.08);}

.sheet{
  position:absolute;inset:0;border-radius:inherit;overflow:hidden;
  background-image:linear-gradient(158deg,#fffdf9 0%,#f9f3e7 46%,#efe6d5 100%);
  box-shadow:inset 0 0 46px rgba(122,96,58,.07);
}
.sheet::before{
  content:'';position:absolute;inset:0;opacity:.55;
  background-image:
    repeating-linear-gradient(90deg,rgba(126,104,74,.05) 0 .5px,transparent .5px 3.2px),
    repeating-linear-gradient(0deg,rgba(126,104,74,.035) 0 .5px,transparent .5px 4.4px);
}
.sheet::after{
  content:'';position:absolute;inset:0;opacity:.34;mix-blend-mode:multiply;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.4'/%3E%3C/svg%3E");
}

/* 内页双框 */
.plate{
  position:absolute;inset:14px;z-index:2;border-radius:7px;pointer-events:none;
  border:1px solid rgba(176,142,88,.34);
  box-shadow:inset 0 0 0 3.5px rgba(253,249,240,.92),inset 0 0 0 4.3px rgba(176,142,88,.16);
  background-image:radial-gradient(circle,rgba(176,142,88,.5) 0 1.1px,transparent 1.3px);
  background-size:5px 5px;background-repeat:no-repeat;
  background-position:6px 6px,calc(100% - 6px) 6px,6px calc(100% - 6px),calc(100% - 6px) calc(100% - 6px);
}

/* 左页 */
.left-inner{
  position:absolute;inset:0;z-index:4;
  display:flex;flex-direction:column;align-items:center;justify-content:center;
  gap:5%;padding:13% 9% 9%;
  transform:translate3d(calc(var(--bx,0) * 3px),calc(var(--by,0) * 2px),0)
    scale(calc(.955 + .045 * clamp(0,calc((var(--f,0) - .9) * 10),1)));
}
.window{
  position:relative;width:86%;aspect-ratio:.82;
  border-radius:50% 50% 8px 8px / 44% 44% 8px 8px;
  background:linear-gradient(170deg,#f8f1e2,#eee4d1);
  box-shadow:
    inset 0 11px 22px rgba(88,64,34,.34),
    inset 0 3px 4px rgba(88,64,34,.14),
    inset 0 -5px 12px rgba(255,255,255,.88),
    0 1px 0 rgba(255,255,255,.9),
    0 12px 24px -12px rgba(74,52,26,.34);
  transform:translate3d(calc(var(--bx,0) * -4.5px),calc(var(--by,0) * -3.5px),0);
}
.win-clip{position:absolute;inset:0;border-radius:inherit;overflow:hidden;}
.art{
  position:absolute;inset:-2%;background-repeat:no-repeat;
  background-position:50% 42%;background-size:175%;transform:scale(1.03);
}
.win-shade{
  position:absolute;inset:0;pointer-events:none;
  background:
    linear-gradient(180deg,rgba(72,52,28,.16) 0%,rgba(72,52,28,0) 26%),
    radial-gradient(120% 70% at 50% 116%,rgba(255,255,255,.5),transparent 60%);
}
.win-mat{
  position:absolute;inset:5.5% 6.5%;pointer-events:none;
  border-radius:50% 50% 5px 5px / 34% 34% 5px 5px;
  border:1px solid rgba(255,253,246,.2);
  box-shadow:inset 0 0 0 1px rgba(96,70,40,.08),0 0 0 1px rgba(96,70,40,.05);
}
.foil-ring{
  position:absolute;inset:0;border-radius:inherit;padding:1.5px;pointer-events:none;
  background:var(--gold);
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);
  -webkit-mask-composite:xor;
  mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);
  mask-composite:exclude;
}
.orn{
  position:absolute;left:50%;top:54%;width:var(--orn-w,62%);height:auto;
  transform:translate3d(calc(-50% + var(--bx,0) * 9px),calc(-50% + var(--by,0) * 7px),0)
    rotate(calc(var(--bx,0) * 2.6deg));
  filter:drop-shadow(0 16px 18px rgba(72,48,22,.34)) drop-shadow(0 4px 5px rgba(72,48,22,.26));
  pointer-events:none;
}
.has-orn .art{opacity:.15;filter:blur(7px) saturate(.45) brightness(1.12);}
.has-orn .window{background:radial-gradient(88% 68% at 50% 40%,#fffdf7 0%,#f7efdf 54%,#ebdfc8 100%);}
.has-orn .win-clip::before{
  content:'';position:absolute;inset:0;z-index:1;pointer-events:none;opacity:.45;
  background-image:
    radial-gradient(circle,rgba(150,118,66,.22) 0 1px,transparent 1.3px),
    radial-gradient(circle,rgba(150,118,66,.16) 0 1.3px,transparent 1.7px);
  background-size:17px 17px,29px 29px;background-position:4px 9px,13px 5px;
  -webkit-mask-image:radial-gradient(78% 66% at 50% 44%,transparent 32%,#000 88%);
  mask-image:radial-gradient(78% 66% at 50% 44%,transparent 32%,#000 88%);
}

.sprig{display:block;color:#a8813f;fill:none;overflow:visible;pointer-events:none;}
.left-sprig{width:68%;max-width:172px;opacity:.92;filter:drop-shadow(0 1px 0 rgba(255,255,255,.85));}
.foot{display:flex;flex-direction:column;align-items:center;gap:8px;
  transform:translate3d(calc(var(--bx,0) * 2px),calc(var(--by,0) * 1.4px),0);}
.plaque{
  position:relative;display:inline-flex;align-items:center;padding:5px 17px;
  border:1px solid rgba(176,142,88,.42);border-radius:999px;
  background:linear-gradient(180deg,rgba(255,253,247,.78),rgba(246,238,222,.55));
  box-shadow:inset 0 1px 0 rgba(255,255,255,.95),0 1px 2px rgba(90,66,36,.07);
}
.plaque::before,.plaque::after{
  content:'';position:absolute;top:50%;width:4px;height:4px;margin-top:-2px;
  background:var(--gold);opacity:.85;transform:rotate(45deg);
}
.plaque::before{left:-2px;}
.plaque::after{right:-2px;}
.plaque-text{font-size:11px;letter-spacing:.32em;text-indent:.32em;color:#8a6b42;}

/* 右页文字 */
.right-inner{
  position:relative;z-index:4;height:100%;
  display:flex;flex-direction:column;align-items:center;justify-content:center;
  gap:14px;padding:17% 15%;text-align:center;
  transform:translate3d(calc(var(--bx,0) * 2.5px),calc(var(--by,0) * 1.8px),0);
}
.foil-border{
  position:absolute;inset:13px;z-index:3;border-radius:7px;pointer-events:none;padding:1px;
  background:var(--gold);opacity:.55;
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);
  -webkit-mask-composite:xor;
  mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);
  mask-composite:exclude;
}
.kicker{position:relative;display:block;padding-bottom:14px;
  font:600 10px/1 "Caveat","Segoe Script",cursive;letter-spacing:.34em;text-indent:.34em;color:#a8895c;}
.kicker::after{content:'';position:absolute;left:50%;bottom:2px;width:26px;height:1px;
  transform:translateX(-50%);background:var(--gold);opacity:.85;}
.to,.body,.sign{margin:0;font-family:var(--msg-font,"STKaiti","KaiTi",serif);color:#463421;
  text-shadow:0 1px 0 rgba(255,255,255,.9),0 -1px 0 rgba(120,92,58,.09);}
.to{font-size:clamp(18px,1.85vw,24px);letter-spacing:.14em;}
.body{font-size:clamp(13.5px,1.2vw,16px);line-height:2.1;color:#5f4b34;white-space:pre-line;}
.sign{margin-top:8px;font-size:11px;color:#9a7c52;letter-spacing:.12em;}
.right-sprig{width:58%;max-width:148px;opacity:.72;margin-top:2px;}
.sprig-top{width:46%;max-width:120px;opacity:.5;margin:0 0 4px;transform:rotate(180deg);}
/* 祝福写长了就把版心收紧：先撤掉顶部那支压花、把内边距和行距压一档，
   还不够再由 JS 逐级缩字号 —— 纸就这么大，不能让它从页边漏出去 */
.right-inner.tight{padding:11% 12%;gap:9px;}
.right-inner.tight .sprig-top{display:none;}

/* 折痕 */
.gutter{
  position:absolute;left:50%;top:0;bottom:0;width:54px;transform:translateX(-50%);
  z-index:6;pointer-events:none;
  opacity:clamp(0,calc((var(--f,0) - .9) * 12),1);
  background:linear-gradient(90deg,
    rgba(74,54,28,0) 0%,rgba(74,54,28,.05) 20%,rgba(74,54,28,.11) 38%,
    rgba(74,54,28,.175) 49.4%,rgba(74,54,28,.16) 50.6%,rgba(74,54,28,.10) 62%,
    rgba(74,54,28,.035) 82%,rgba(74,54,28,0) 100%);
}

/* 翻动的那一页：JS 切成 N 片，逐片加一点旋转 → 整页是弯的 */
.leaf{
  position:absolute;left:50%;top:0;width:50%;height:100%;z-index:7;
  transform-style:preserve-3d;transform-origin:left center;
  transform:rotateY(var(--fr,0deg));
  opacity:clamp(0,calc((1 - var(--f,0)) * 14.3),1);
  pointer-events:none;
}
.leaf-fronts{position:absolute;inset:0;transform-style:preserve-3d;
  opacity:clamp(0,calc((.53 - var(--f,0)) * 40),1);}
.slice{
  position:absolute;top:0;height:100%;transform-origin:left center;
  transform:rotateY(var(--a,0deg));backface-visibility:hidden;background-repeat:no-repeat;
}
.leaf-back{
  position:absolute;inset:0;transform:rotateY(180deg);backface-visibility:hidden;
  border-radius:15px 0 0 15px;opacity:clamp(0,calc((var(--f,0) - .47) * 40),1);
  background-image:linear-gradient(158deg,#fffdf9 0%,#f9f3e7 46%,#efe6d5 100%);
}

/* 合上的封面 = 画廊那张 card-sheet：底板图 + 抬起的分层装饰 + 纸面主光 + 反光带。
   它挂在 .deck 上（spread 的兄弟），这样倾斜只会发生在自己的透视里，
   不会被两页的 3D 平面斜切；合上时 spread 平移 -25%、缩 .985，
   右页正好落在 deck 的 25%–75%，所以卡面也放在这个位置、同比例缩一点 */
.cover-card{
  position:absolute;left:25%;top:0;width:50%;height:100%;z-index:3;
  transform:scale(.985);transform-origin:0 50%;
  transition:opacity .15s linear;will-change:opacity;
}
.cover-card.is-away{opacity:0;pointer-events:none;}
.cc-tilt{
  position:absolute;inset:0;border-radius:12px;
  transform:perspective(720px)
    rotateY(calc(var(--px,0) * 15deg))
    rotateX(calc(var(--py,0) * -11deg));
  transition:transform .5s cubic-bezier(.22,.61,.36,1);
}
.cover-card.is-away .cc-tilt{transform:perspective(720px);transition:transform .12s linear;}
.cc-sheet{
  position:absolute;inset:0;border-radius:inherit;overflow:hidden;
  background:#f4efe6;border:1px solid rgba(94,70,46,.10);
  box-shadow:
    0 34px 60px -22px rgba(56,38,20,.40),0 4px 12px rgba(56,38,20,.10),
    inset 0 1px 0 rgba(255,255,255,.65),inset 0 -1px 0 rgba(96,70,42,.12);
}
.cc-base{display:block;width:100%;height:100%;object-fit:cover;object-position:center top;pointer-events:none;}
.cc-grain,.cc-light,.cc-sheen{position:absolute;pointer-events:none;}
.cc-grain{
  inset:0;opacity:.4;mix-blend-mode:multiply;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.4'/%3E%3C/svg%3E");
}
.cc-light{
  inset:-32%;mix-blend-mode:soft-light;
  background:radial-gradient(ellipse 44% 32% at calc(50% + var(--px,0) * 28%) calc(50% + var(--py,0) * 22%),
    rgba(255,255,255,.46),rgba(255,246,222,.12) 42%,transparent 70%);
}
.cc-sheen{
  inset:0;opacity:.5;mix-blend-mode:soft-light;background-size:230% 230%;
  background-image:linear-gradient(100deg,transparent 39%,rgba(255,255,255,.18) 46%,
    rgba(255,255,255,.58) 50%,rgba(255,252,240,.22) 55%,transparent 62%);
  background-position:calc(50% + var(--px,0) * 52%) calc(50% + var(--py,0) * 46%);
}
.cc-layers{position:absolute;inset:0;pointer-events:none;}
.cc-layer{
  position:absolute;pointer-events:none;
  transform:translate3d(
    calc(var(--px,0) * var(--dx,0) * 1px),
    calc(var(--py,0) * var(--dy,0) * 1px),0);
  filter:drop-shadow(0 calc(var(--sh,2) * 1px) calc(var(--sh,2) * 1.6px) rgba(74,52,30,.22));
  will-change:transform;
}
.cc-layer[data-bob]{animation:cc-bob var(--bob-dur,4.6s) ease-in-out infinite alternate;}
@keyframes cc-bob{from{translate:0 0;}to{translate:0 var(--bob-amp,-4px);}}
.cc-caption{
  position:absolute;left:0;right:0;bottom:7%;z-index:4;text-align:center;pointer-events:none;
  font-family:var(--msg-font,"STKaiti","KaiTi",serif);
  font-size:clamp(13px,1.75vh,22px);letter-spacing:.16em;text-indent:.16em;
  color:#5c4227;text-shadow:0 1px 0 rgba(255,255,255,.75);
}
/* 合上时那页切片完全藏在卡面后面：两张图同一张卡，不藏就会在倾角里露出重影。
   两页也一起藏 —— 卡片一转，翘起的半边就会把后面的奶油色纸边让出来，看着像两张卡。
   注意必须同时给 opacity:0：Safari 在 preserve-3d 里对 visibility:hidden 压不住，
   页面照样会被画出来，卡面一倾斜右边缘就露出一条纸色（看起来就像"卡缺了一角"） */
.spread:not(.is-flipping) .leaf,
.spread:not(.is-flipping) .page{visibility:hidden;opacity:0;}
.leaf-back::after{
  content:'';position:absolute;inset:0;border-radius:inherit;
  background:linear-gradient(90deg,rgba(72,52,28,.07) 0%,transparent 7%,transparent 90%,rgba(255,255,255,.32) 100%);
}

/* 飘落物 */
.fx{--fall:600px;--fxk:1;position:absolute;inset:0;z-index:6;border-radius:inherit;overflow:hidden;pointer-events:none;}
.fx .p{
  position:absolute;left:var(--x,50%);top:0;width:6px;height:6px;opacity:0;
  animation-duration:var(--du,9s);animation-delay:var(--dl,0s);
  animation-iteration-count:infinite;animation-timing-function:linear;
  will-change:transform,opacity;backface-visibility:hidden;
}
.p--snow{width:4.5px;height:4.5px;border-radius:50%;background:#fff;
  box-shadow:0 0 7px rgba(255,255,255,.95),0 1px 2px rgba(110,88,56,.3);animation-name:fx-fall;}
.p--dust{width:4px;height:4px;border-radius:50%;background:radial-gradient(#fff8dd,#d8ae62);
  box-shadow:0 0 9px rgba(216,174,98,.95),0 1px 2px rgba(120,90,45,.34);animation-name:fx-rise;}
.p--spark{width:5px;height:5px;border-radius:1px;background:#fff3cd;
  box-shadow:0 0 10px 2px rgba(255,226,150,.9),0 1px 2px rgba(140,104,40,.3);animation-name:fx-twinkle;}
.p--petal{width:9px;height:6px;border-radius:62% 0 62% 0;
  background:linear-gradient(135deg,#ffdbe6,#e689a6);box-shadow:0 1px 2px rgba(180,90,120,.18);animation-name:fx-fall;}
.p--petal:nth-child(3n){background:linear-gradient(135deg,#fff0f4,#f0a8bf);}
.p--petal:nth-child(4n){width:7px;height:5px;background:linear-gradient(135deg,#f7d7c4,#dfa07c);}
.p--leaf{width:9px;height:5px;border-radius:62% 0 62% 0;
  background:linear-gradient(135deg,#d5e3b6,#8ea863);animation-name:fx-fall;}
.p--confetti{width:5px;height:8px;border-radius:1px;background:#f2b6c6;animation-name:fx-fall;}
.p--confetti:nth-child(3n){background:#f6d67a;}
.p--confetti:nth-child(4n){background:#a8cfe0;}
.p--confetti:nth-child(5n){background:#d8b6ea;}
.p--ember{width:4px;height:4px;border-radius:50%;background:radial-gradient(#fff6cc,#ff9a36);
  box-shadow:0 0 11px rgba(255,154,54,.95),0 1px 2px rgba(150,70,20,.3);animation-name:fx-rise;}
.p--firefly{width:5px;height:5px;border-radius:50%;background:#f8ffb8;
  box-shadow:0 0 13px 3px rgba(222,255,150,.85),0 1px 2px rgba(110,110,40,.26);animation-name:fx-wander;}
@keyframes fx-fall{
  0%{transform:translate3d(0,calc(var(--fall) * -.10),0) scale(calc(var(--sc,1) * var(--fxk,1))) rotate(0deg);opacity:0;}
  12%{opacity:var(--o,.8);}
  50%{transform:translate3d(13px,calc(var(--fall) * .48),0) scale(calc(var(--sc,1) * var(--fxk,1))) rotate(calc(var(--dr,220) * .5deg));}
  88%{opacity:var(--o,.8);}
  100%{transform:translate3d(-9px,calc(var(--fall) * 1.02),0) scale(calc(var(--sc,1) * var(--fxk,1))) rotate(calc(var(--dr,220) * 1deg));opacity:0;}
}
@keyframes fx-rise{
  0%{transform:translate3d(0,calc(var(--fall) * 1.02),0) scale(calc(var(--sc,1) * var(--fxk,1)));opacity:0;}
  16%{opacity:var(--o,.8);}
  60%{transform:translate3d(10px,calc(var(--fall) * .38),0) scale(calc(var(--sc,1) * 1.2 * var(--fxk,1)));}
  86%{opacity:calc(var(--o,.8) * .45);}
  100%{transform:translate3d(-7px,calc(var(--fall) * -.06),0) scale(calc(var(--sc,1) * var(--fxk,1)));opacity:0;}
}
@keyframes fx-wander{
  0%,100%{transform:translate3d(0,0,0) scale(calc(var(--sc,1) * var(--fxk,1)));opacity:0;}
  18%{transform:translate3d(-14px,calc(var(--fall) * -.10),0) scale(calc(var(--sc,1) * var(--fxk,1)));opacity:var(--o,.8);}
  44%{transform:translate3d(16px,calc(var(--fall) * -.24),0) scale(calc(var(--sc,1) * var(--fxk,1)));opacity:calc(var(--o,.8) * .35);}
  70%{transform:translate3d(4px,calc(var(--fall) * -.06),0) scale(calc(var(--sc,1) * var(--fxk,1)));opacity:var(--o,.8);}
}
@keyframes fx-twinkle{
  0%,100%{transform:scale(.35) rotate(40deg);opacity:0;}
  50%{transform:scale(calc(var(--sc,1) * 1.15 * var(--fxk,1))) rotate(140deg);opacity:var(--o,.85);}
}

/* 提示与合上 */
.bar{flex:0 0 auto;height:36px;display:flex;align-items:center;justify-content:center;}
.close{
  height:36px;padding:0 18px;border:1px solid rgba(160,130,88,.32);border-radius:999px;
  background:rgba(255,253,248,.94);color:#6b5842;font-size:12px;letter-spacing:.1em;
  cursor:pointer;box-shadow:0 6px 18px -8px rgba(60,42,22,.3);
  opacity:0;pointer-events:none;transition:opacity .45s ease;
}
.hint{
  position:absolute;left:0;right:0;bottom:74px;z-index:3;margin:0;
  text-align:center;pointer-events:none;transition:opacity .45s ease;
}
.hint span{
  display:inline-block;padding:7px 16px;border-radius:999px;
  background:rgba(255,253,248,.62);font-size:12px;letter-spacing:.22em;text-indent:.22em;
  color:#8a7355;animation:breathe 2.8s ease-in-out infinite;
}
@keyframes breathe{0%,100%{opacity:.6;}50%{opacity:1;}}

@media (max-width:640px){
  .deck{width:92vw;}
  .right-inner{padding:8% 9%;gap:8px;}
  .kicker{font-size:8px;padding-bottom:9px;}
  .to{font-size:14px;letter-spacing:.1em;}
  .body{font-size:10.5px;line-height:1.85;}
  .sign{font-size:9px;margin-top:4px;}
  .right-sprig{width:54%;max-width:92px;}
  .sprig-top{width:42%;max-width:72px;margin-bottom:2px;}
  .book{gap:14px;}
  .close{height:34px;}
  .plate{inset:9px;}
  .plaque{padding:4px 13px;}
  .plaque-text{font-size:10px;letter-spacing:.26em;text-indent:.26em;}
  .foot{gap:5px;}
  .window{width:88%;}
  .fx{--fxk:.66;}
  .hint{bottom:64px;}
  .hint span{font-size:11px;letter-spacing:.16em;}
  .cc-tilt{border-radius:9px;}
  .cc-caption{font-size:11px;letter-spacing:.12em;text-indent:.12em;}
}

@media (hover:none){
  /* 手机没有鼠标，卡面就平放着 —— 不做 3D 倾斜。
     这既符合触屏的操作方式，也顺手躲开 Safari 的一个毛病：
     带 3D 旋转的平面在合成时先按平面栅格化再倾转，翘出去的那半边会被硬切掉一角 */
  .cc-tilt{transform:none;}
}

@media (prefers-reduced-motion:reduce){
  .spread{transform:translate3d(calc((1 - var(--f,0)) * -25%),0,0) !important;}
  .fx{display:none;}
  .hint span{animation:none;}
  .close{transition:none;}
  /* 卡面不倾、装饰不呼吸，但光与分层照旧 —— 静止时也要是那张有厚度的卡 */
  .cc-tilt{transform:none;transition:none;}
  .cc-layer[data-bob]{animation:none;}
}
`;

  var BODY = `
<div class="sky"><span class="sky-art" id="sky"></span><span class="sky-tint" id="skyTint"></span><span class="sky-veil"></span></div>

<main class="stage" id="stage">
  <div class="book">
    <div class="deck">
      <div class="spread" id="spread">
      <div class="page left">
        <div class="sheet"></div>
        <span class="plate"></span>
        <div class="fx" id="fx"></div>
        <div class="left-inner" id="leftInner">
          <div class="window">
            <div class="win-clip">
              <div class="art" id="art"></div>
              <span class="win-shade"></span>
              <span class="win-mat"></span>
            </div>
            <img class="orn" id="orn" alt="" />
            <span class="foil-ring"></span>
          </div>
          <div class="foot">
            <svg class="sprig left-sprig" viewBox="0 0 168 46" aria-hidden="true"><use href="#sprig"/></svg>
            <span class="plaque"><span class="plaque-text" id="caption"></span></span>
          </div>
        </div>
      </div>

      <div class="page right">
        <div class="sheet"></div>
        <div class="right-inner" id="rightInner">
          <svg class="sprig right-sprig sprig-top" viewBox="0 0 168 46" aria-hidden="true"><use href="#sprig"/></svg>
          <span class="kicker">For you</span>
          <h1 class="to" id="to"></h1>
          <p class="body" id="body"></p>
          <p class="sign" id="sign"></p>
          <svg class="sprig right-sprig" viewBox="0 0 168 46" aria-hidden="true"><use href="#sprig"/></svg>
        </div>
        <span class="foil-border"></span>
      </div>

      <span class="gutter"></span>
      <div class="leaf" id="leaf"></div>
      </div><!-- /.spread -->

      <!-- 合上的封面：底板 + 抬起的分层 + 主光 + 反光带（和画廊 card-sheet 同一套）。
           放在 .spread 外面，倾斜不会被页面平面切掉 -->
      <div class="cover-card" id="coverCard" aria-hidden="true">
        <div class="cc-tilt">
          <div class="cc-sheet">
            <img class="cc-base" id="ccBase" alt="" draggable="false" />
            <span class="cc-grain"></span>
            <span class="cc-light"></span>
            <span class="cc-sheen"></span>
          </div>
          <div class="cc-layers" id="ccLayers"></div>
          <span class="cc-caption" id="ccCaption"></span>
        </div>
      </div>
    </div><!-- /.deck -->
    <div class="bar"><button class="close" id="close" type="button">合上贺卡</button></div>
  </div>
  <p class="hint" id="hint"><span>轻点卡片翻开</span></p>
</main>
`;

  // 导出页的运行时：几何和画廊里那本完全一样，只是去掉了画廊部分
  var RUNTIME = `
(function(){
  var D = __DATA__;
  var N = 12;
  var byId = function(id){ return document.getElementById(id); };
  var stage=byId('stage'), spread=byId('spread'), leaf=byId('leaf');
  var sky=byId('sky'), art=byId('art'), orn=byId('orn'), fxBox=byId('fx');
  var coverCard=byId('coverCard'), ccBase=byId('ccBase'), ccLayers=byId('ccLayers');
  var leftInner=byId('leftInner'), rightInner=byId('rightInner');
  var hintEl=byId('hint'), closeBtn=byId('close');

  // 图片全部内联在 D.imgs 里，别处只存下标 —— 一张图在文件里只出现一次
  // （封面同时是窗内插画、同一片雪花被摆三处，都不会写两遍）
  function U(i){ return (i >= 0 && D.imgs[i]) ? D.imgs[i] : ''; }
  var IMG_COVER = U(D.cover), IMG_BG = U(D.bg) || IMG_COVER;

  document.title = D.title;

  // ---- 填内容 ----
  sky.style.backgroundImage = 'url("' + IMG_BG + '")';
  if (D.tint) {
    var tintEl = byId('skyTint');
    tintEl.style.background = D.tint;
    tintEl.style.opacity = String(D.tintK || .3);
    document.documentElement.style.setProperty('--bg-edge', D.edge || 'rgba(24,18,10,.36)');
  }
  art.style.backgroundImage = 'url("' + (U(D.art) || IMG_COVER) + '")';
  art.style.backgroundSize = D.zoom + '%';
  art.style.backgroundPosition = D.at || '50% 44%';
  if (D.orn >= 0) {
    orn.src = U(D.orn);
    orn.style.setProperty('--orn-w', D.ornW + '%');
    orn.style.top = D.ornY || '52%';
    leftInner.classList.add('has-orn');
  } else {
    orn.parentNode.removeChild(orn);
  }
  byId('caption').textContent = D.caption;
  byId('to').textContent = D.to ? D.to + '：' : '';
  byId('body').textContent = D.body;
  byId('sign').textContent = D.sign ? '- ' + D.sign : '';
  rightInner.style.setProperty('--msg-font', D.font);

  // ---- 合上的卡面 ----
  // 底板用 cover-base（没有抬起装饰的那一层），再按 layers 把每一片装饰摆回去，
  // 抬得高的错开得多一点、影子也大一点，就回到了画廊里那张有厚度的卡
  function buildCover() {
    ccBase.src = U(D.base);
    if (D.cardCap) byId('ccCaption').textContent = D.cardCap;
    var L = D.layers || [], html = '';
    for (var i = 0; i < L.length; i++) {
      var t = L[i];
      if (t.u < 0) continue;
      var lift = t.lift || .012;
      var sh = (lift * 170).toFixed(1);
      var st = 'left:' + t.x.toFixed(3) + '%;top:' + t.y.toFixed(3) + '%;' +
        'width:' + t.w.toFixed(3) + '%;' + (t.h ? 'height:' + t.h.toFixed(3) + '%;' : '') +
        '--dx:' + Math.round(lift * 600) + ';--dy:' + Math.round(lift * 540) + ';--sh:' + sh + ';';
      if (t.bob) {
        st += '--bob-dur:' + (3.8 + (i % 4) * .46).toFixed(2) + 's;' +
          '--bob-amp:' + (-(t.bob * 2600)).toFixed(1) + 'px;' +
          'animation-delay:' + ((-(i * .83)) % 4).toFixed(2) + 's;';
      }
      html += '<img class="cc-layer"' + (t.bob ? ' data-bob="1"' : '') +
        ' src="' + U(t.u) + '" alt="" draggable="false" style="' + st + '" />';
    }
    ccLayers.innerHTML = html;
  }

  // ---- 封面切片 ----
  var slices = [], back = null;
  // 切片宽、background-size 都是按当时的像素写死的，窗口一变就必须整页重建，
  // 否则 12 片的总宽还停在老尺寸上（1000px 建的 337px 切片塞进 285px 的页里）
  var leafW = 0, leafH = 0;
  function buildLeaf() {
    var w = leaf.offsetWidth, h = leaf.offsetHeight;
    if (!w || !h) return false;
    leafW = w; leafH = h;
    var sw = w / N;
    leaf.innerHTML = '';
    slices = [];
    var fronts = document.createElement('div');
    fronts.className = 'leaf-fronts';
    var parent = fronts;
    for (var i = 0; i < N; i++) {
      var s = document.createElement('div');
      s.className = 'slice';
      s.style.width = (i === N - 1 ? sw : sw + 1.2).toFixed(2) + 'px';
      // 切片是层层嵌套的（子片接在父片右缘），所以 left 只写一个片宽，
      // 写 i*sw 的话链式累加会按平方散开，整页碎成一排竖条
      s.style.left = i === 0 ? '0' : sw.toFixed(2) + 'px';
      s.style.backgroundImage = 'url("' + IMG_COVER + '")';
      s.style.backgroundSize = w.toFixed(1) + 'px ' + h.toFixed(1) + 'px';
      s.style.backgroundPosition = (-i * sw).toFixed(2) + 'px 0';
      s.style.borderRadius = i === 0 ? '12px 0 0 12px' : (i === N - 1 ? '0 15px 15px 0' : '0');
      parent.appendChild(s);
      parent = s;
      slices.push(s);
    }
    leaf.appendChild(fronts);

    // 背面不切片：整块，而且直接是左页那份设计，落位时像素级重合
    back = document.createElement('div');
    back.className = 'leaf-back';
    var clone = leftInner.cloneNode(true);
    clone.removeAttribute('id');
    var ids = clone.querySelectorAll('[id]');
    for (var q = 0; q < ids.length; q++) ids[q].removeAttribute('id');
    back.appendChild(clone);
    leaf.appendChild(back);
    apply(f);
    return true;
  }

  // 尺寸还没算出来就重试到算出来为止 —— 只试一次的话，页面在后台标签页、
  // 预览面板里被撑开之前跑，封面就是空的
  var leafTries = 0;
  function ensureLeaf() {
    var w = leaf.offsetWidth, h = leaf.offsetHeight;
    if (slices.length && w === leafW && h === leafH) return true;
    if (buildLeaf()) { leafTries = 0; return true; }
    if (leafTries++ > 120) return false;
    requestAnimationFrame(ensureLeaf);
    return false;
  }

  // ---- 飘落物 ----
  function buildFx() {
    var h = fxBox.clientHeight || 0;
    if (h) fxBox.style.setProperty('--fall', h.toFixed(0) + 'px');
    var html = '';
    var list = D.fx || [['dust', 14]];
    for (var k = 0; k < list.length; k++) {
      var kind = list[k][0], num = list[k][1];
      for (var i = 0; i < num; i++) {
        html += '<i class="p p--' + kind + '" style="--x:' + ((i + Math.random() * .85) / num * 100).toFixed(2) +
          '%;--du:' + (7 + Math.random() * 8).toFixed(2) + 's;--dl:' + (-Math.random() * 15).toFixed(2) +
          's;--sc:' + (.55 + Math.random() * .8).toFixed(2) + ';--o:' + (.38 + Math.random() * .52).toFixed(2) +
          ';--dr:' + Math.round(160 + Math.random() * 260) + '"></i>';
      }
    }
    fxBox.innerHTML = html;
  }

  // ---- 文案长了就自己收一收 ----
  function fitRight() {
    var box = byId('rightInner');
    var body = byId('body');
    if (!box || !body) return;
    body.style.fontSize = '';
    box.classList.remove('tight');
    if (box.scrollHeight > box.clientHeight + 2) box.classList.add('tight');
    var g = 0;
    while (box.scrollHeight > box.clientHeight + 2 && g++ < 26) {
      var s = parseFloat(getComputedStyle(body).fontSize) - .5;
      if (s < 8) break;
      body.style.fontSize = s.toFixed(1) + 'px';
    }
  }

  // ---- 开合 ----
  var f = 0, v = 0, open = false, last = 0, hold = 0;
  var px = 0, py = 0, tx = 0, ty = 0;
  var reduce = false;
  try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  function apply(x) {
    spread.style.setProperty('--f', x.toFixed(4));
    var curl = Math.sin(Math.PI * Math.max(0, Math.min(1, x)));
    var bend = -curl * 14;
    spread.style.setProperty('--sh', curl.toFixed(3));
    var base = -180 * x - bend / 2;
    leaf.style.setProperty('--fr', base.toFixed(2) + 'deg');
    var flat = Math.abs(bend) < .05;
    var step = bend / (N - 1);
    for (var i = 0; i < slices.length; i++) {
      slices[i].style.setProperty('--a', (i === 0 ? 0 : step).toFixed(2) + 'deg');
      slices[i].style.transform = flat ? 'none' : '';
    }
    if (back) {
      var k = .80 + .20 * Math.abs(Math.cos((base + 180) * Math.PI / 180));
      back.style.filter = k > .999 ? 'none' : 'brightness(' + k.toFixed(3) + ')';
    }
    hintEl.style.opacity = (x < .06 && !open) ? '1' : '0';
    closeBtn.style.opacity = x > .92 ? '1' : '0';
    closeBtn.style.pointerEvents = x > .92 ? 'auto' : 'none';
    // 合回去：要等弹簧真正停稳（f 恰为 0）才把卡面接回来。
    // 原来按 x<.012 交接，可弹簧会过冲到负数再弹回，这一瞬间页面和切片都还亮着，
    // 卡面已经回来了，纸边就从卡面边上探出来 —— 看着像"卡缺了一角"
    if (!open && x === 0) {
      spread.classList.remove('is-flipping');
      coverCard.classList.remove('is-away');
    }
  }

  function loop(now) {
    if (!last) last = now;
    var dt = Math.min(.05, (now - last) / 1000);
    last = now;

    px += (tx - px) * .11;
    py += (ty - py) * .11;
    spread.style.setProperty('--bx', px.toFixed(3));
    spread.style.setProperty('--by', py.toFixed(3));
    // 卡面的光、反光带、每一层装饰都吃这一对值：光跟着鼠标、层按高度错开
    coverCard.style.setProperty('--px', px.toFixed(3));
    coverCard.style.setProperty('--py', py.toFixed(3));
    sky.style.setProperty('--bgx', (-px).toFixed(3));
    sky.style.setProperty('--bgy', (-py).toFixed(3));

    var target = open ? 1 : 0;
    if (now >= hold && (f !== target || Math.abs(v) > .0008)) {
      if (reduce) { f = target; v = 0; }
      else {
        var a = (target - f) * 92 - v * 17.2;
        v += a * dt;
        f += v * dt;
        // 夹在 0–1：过冲会让页面越过合上/摊开的位置（合上时纸会往右多滑一点），
        // 而卡面交接又依赖"f 恰为 0"，夹住最稳
        if (f < 0) { f = 0; v = 0; }
        else if (f > 1) { f = 1; v = 0; }
        if (Math.abs(target - f) < .0025 && Math.abs(v) < .03) { f = target; v = 0; }
      }
      apply(f);
    }
    requestAnimationFrame(loop);
  }

  function setOpen(o) {
    if (o) {
      if (f > .02) return;
      // 卡面先落平退场，它的分层和主光是贴在平面上的，不能跟着纸一起弯
      coverCard.classList.add('is-away');
      open = true; f = 0; v = 0;
      // 切片补建不上（窗口还是 0×0 之类）就直接摊开，别把人卡在一张卡上
      if (!ensureLeaf()) { f = 1; apply(1); return; }
      spread.classList.add('is-flipping');
      hold = performance.now() + 190;   // 等卡面淡完，纸再从同一个位置起翻
    } else {
      if (!open) return;
      open = false; hold = 0;
      // hold 期间 f 还是 0，循环里 f===target 就不会再调 apply()，
      // is-flipping / is-away 会永久留着 —— 卡面回来时是个没有浮雕和字样的平面切片
      apply(f);
    }
  }

  stage.addEventListener('click', function () { if (!open) setOpen(true); });
  closeBtn.addEventListener('click', function (e) { e.stopPropagation(); setOpen(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setOpen(false);
    else if ((e.key === 'Enter' || e.key === ' ') && !open) { e.preventDefault(); setOpen(true); }
  });

  // 倾斜只跟鼠标/触控笔走：手指轻点也会发 pointermove，
  // 点哪儿就把卡面推到哪儿的极限角度、松手还停在那儿 —— 手机上看着就像"卡被切歪了"
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    tx = (e.clientX / window.innerWidth - .5) * 2;
    ty = (e.clientY / window.innerHeight - .5) * 2;
  }, { passive: true });

  var rt = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () { leafTries = 0; ensureLeaf(); buildFx(); fitRight(); apply(f); }, 180);
  });
  // 尺寸变化（预览面板撑开、手机旋转、地址栏收起）也补一次 —— 尺寸变了要重建，不只是"没建才建"
  if (window.ResizeObserver) {
    try {
      new ResizeObserver(function () {
        if (!slices.length || leaf.offsetWidth !== leafW || leaf.offsetHeight !== leafH) {
          leafTries = 0; ensureLeaf();
        }
      }).observe(leaf);
    } catch (e) {}
  }

  buildCover();
  ensureLeaf();
  buildFx();
  fitRight();
  apply(0);
  requestAnimationFrame(loop);
})();
`;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Blob → data URI。用 FileReader 而不是 canvas：webp 原样保留，不重编码
  function toDataUrl(url) {
    return fetch(url, { cache: 'force-cache' })
      .then(function (r) {
        if (!r.ok) throw new Error('读不到 ' + url);
        return r.blob();
      })
      .then(function (blob) {
        return new Promise(function (resolve, reject) {
          var fr = new FileReader();
          fr.onload = function () { resolve(String(fr.result)); };
          fr.onerror = function () { reject(new Error('编码失败 ' + url)); };
          fr.readAsDataURL(blob);
        });
      });
  }

  function fileTitle(d) {
    return (d.to ? '给' + d.to + '的贺卡' : d.name + ' · 一张贺卡');
  }

  function fileName(d) {
    var base = (d.to ? '给' + d.to + '的贺卡' : d.name + '贺卡')
      .replace(/[\\/:*?"<>|\s]+/g, '').slice(0, 28);
    return base + '.html';
  }

  function buildPage(d, assets) {
    var data = {
      title: fileTitle(d),
      caption: d.caption,
      cardCap: d.cardCaption || '',
      to: d.to,
      body: d.body,
      sign: d.sign,
      font: d.font,
      imgs: assets.imgs,
      cover: assets.cover,
      bg: assets.bg,
      art: assets.art,
      orn: assets.orn,
      base: assets.base,
      layers: assets.layers,
      ornW: d.ornW,
      ornY: d.ornY,
      zoom: d.zoom,
      at: d.at,
      fx: d.fx,
      tint: d.tint,
      tintK: d.tintK,
      edge: d.edge
    };
    // JSON 里把 < 转义掉：万一祝福文案里写了 </script>，也不会把页面截断
    var json = JSON.stringify(data).replace(/</g, '\\u003C');
    return '<!doctype html>\n<html lang="zh-CN">\n<head>\n' +
      '<meta charset="UTF-8" />\n' +
      '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />\n' +
      '<meta name="theme-color" content="#f1e9da" />\n' +
      '<title>' + esc(data.title) + '</title>\n' +
      '<style>' + CSS + '</style>\n' +
      '</head>\n<body>\n' +
      SPRIG + BODY +
      '<script>' + RUNTIME.replace('__DATA__', function () { return json; }) + '<\/script>\n' +
      '</body>\n</html>\n';
  }

  function download(name, html) {
    var blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(url);
      if (a.parentNode) a.parentNode.removeChild(a);
    }, 4000);
  }

  function run(d) {
    // 所有图先去重登记成一个下标表：封面/插画/背景/浮雕/封面底板/每一片装饰
    // 都可能指向同一张图（衍生卡的插画就是封面，同一片雪花摆三处），只内联一次
    var urls = [];
    function reg(u) {
      if (!u) return -1;
      var i = urls.indexOf(u);
      if (i < 0) { urls.push(u); i = urls.length - 1; }
      return i;
    }
    var iCover = reg(d.cover);
    var iBg = reg(d.bg);
    var iArt = reg(d.art);
    var iOrn = reg(d.orn);
    var iBase = reg(d.cardBase);
    var layers = (d.cardLayers || []).map(function (t) {
      return { u: reg(t.src), x: t.x, y: t.y, w: t.w, h: t.h || 0, lift: t.lift, bob: t.bob || 0 };
    });

    return Promise.all(urls.map(toDataUrl)).then(function (imgs) {
      var assets = {
        imgs: imgs,
        cover: iCover,
        bg: iBg < 0 ? iCover : iBg,
        art: iArt < 0 ? iCover : iArt,
        orn: iOrn,
        base: iBase < 0 ? iCover : iBase,
        layers: layers
      };
      var html = buildPage(d, assets);
      var name = fileName(d);
      download(name, html);
      return name;
    });
  }

  return { run: run };
})();
