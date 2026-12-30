/* ============================================================
   MagiLex — mcl-sa-kit.js（スコアアタックの共通の見た目と音）★★ 2026-12-03 mcl-route.js から分けた
   ・ケミカル・ルート（mcl-route.js）と、問題のスコアアタック（mcl-sa.js）が使う：
     CSS（全画面の .mclrt・.rt-*・ホームの札 .rtm・.rtb）・ドットの字（DotGothic16／Press Start 2P）・効果音・BGM・ロゴの字・閉じる／もどるの印
   ・科目でスコアアタックを出すときは、mcl-subj.js の extra に、このファイルを mcl-route.js・mcl-sa.js より先に書く
   ・中身は 2026-11-13〜12-02 の mcl-route.js のまま（CSS には反応経路だけで使う .rt-map なども入っている）
   ============================================================ */
(function () {
  "use strict";
  const M = window.MCL;
  if (!M) return;
  const $ = (s, r) => (r || document).querySelector(s);

  /* ★ 2026-12-02 夜 閉じる・もどるの印（線で描く＝どのフォントでもまん中） */
  const XI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const BI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H6m6-6-6 6 6 6"/></svg>';

  /* ══════════════ 見た目（CSS）══════════════ */
  const CSS = `
.rtb{position:relative;display:flex;align-items:center;gap:12px;width:100%;margin:10px 0 4px;padding:12px 14px;border-radius:10px;text-align:left;color:#eaf2ff;overflow:hidden;cursor:pointer;font:inherit;
  background:#0b1030;border:2px solid #4de8ff;box-shadow:0 0 0 2px #0b1030,0 0 0 4px #ff5fd2,0 8px 22px rgba(10,14,60,.3)}
.rtb::before{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(255,255,255,.05) 0 1px,transparent 1px 3px),radial-gradient(120% 140% at 0% 0%,rgba(77,232,255,.2),transparent 60%)}
.rtb>*{position:relative}
.rtb-ic{flex:none;width:40px;height:40px;display:grid;place-items:center;animation:rtBob .6s steps(2) infinite}
.rtb-ic svg{width:36px;height:36px;display:block}
.rtb-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.rtb-t small{font:900 .66rem ui-monospace,"Courier New",monospace;letter-spacing:.16em;color:#ffe14d}
.rtb-t small i{font-style:normal;margin-left:6px;padding:0 6px;background:#ff5fd2;color:#fff;letter-spacing:.04em}
.rtb-t>b{font-size:1rem;font-weight:900}
.rtb-t em{font-style:normal;font-size:.72rem;color:#b9c8ff}
.rtb-t em b{color:#ffe14d}
.rtb-go{flex:none;font:900 .68rem ui-monospace,"Courier New",monospace;color:#0b1030;background:#ffe14d;padding:6px 8px;border-radius:4px;box-shadow:0 3px 0 #a37c00;animation:rtBlink2 1s steps(2) infinite;white-space:nowrap}
/* ★ 2026-12-02 夜 ご指定「ホームの下の方にあるスコアタが見つけづらい」：ホームの上の方に、2つのスコアアタックを小さな札で横にならべる（.rtm・気体は .rtm.gs） */
.rtm{position:relative;display:flex;align-items:center;gap:8px;min-width:0;width:100%;padding:10px 9px 10px 8px;border-radius:10px;text-align:left;color:#eaf2ff;overflow:hidden;cursor:pointer;font:inherit;
  background:#0b1030;border:2px solid #4de8ff;box-shadow:0 0 0 2px #0b1030,0 0 0 4px #ff5fd2,0 6px 16px rgba(10,14,60,.25)}
.rtm::before{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(255,255,255,.05) 0 1px,transparent 1px 3px),radial-gradient(120% 140% at 0% 0%,rgba(77,232,255,.2),transparent 60%)}
.rtm.gs{border-color:#6dff9c;box-shadow:0 0 0 2px #0b1030,0 0 0 4px #ffe14d,0 6px 16px rgba(10,14,60,.25)}
.rtm.gs::before{background:repeating-linear-gradient(0deg,rgba(255,255,255,.05) 0 1px,transparent 1px 3px),radial-gradient(120% 140% at 0% 0%,rgba(109,255,156,.2),transparent 60%)}
.rtm>*{position:relative}
.rtm:active{transform:translateY(2px)}
.rtm-ic{flex:none;width:34px;height:34px;display:grid;place-items:center;animation:rtBob .6s steps(2) infinite}
.rtm-ic svg{width:30px;height:30px;display:block}
.rtm-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.rtm-t small{font:900 .56rem ui-monospace,"Courier New",monospace;letter-spacing:.12em;color:#ffe14d;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rtm-t small i{font-style:normal;margin-left:5px;padding:0 4px;background:#ff5fd2;color:#fff;letter-spacing:.04em}
.rtm-t b{font-size:.9rem;font-weight:900;line-height:1.25}
.rtm-t em{font-style:normal;font-size:.66rem;color:#b9c8ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rtm-t em b{font-size:inherit;color:#ffe14d}
.rtm-go{flex:none;font:900 .66rem ui-monospace,"Courier New",monospace;color:#0b1030;background:#ffe14d;padding:5px 6px;border-radius:4px;box-shadow:0 3px 0 #a37c00}
@media (max-width:430px){.rtm-t small{letter-spacing:.03em}.rtm-t small i{margin-left:4px;padding:0 2px;letter-spacing:0}}
@media (prefers-reduced-motion:reduce){.rtm-ic{animation:none}}

.mclrt{position:fixed;inset:0;z-index:70;display:flex;flex-direction:column;overflow:hidden;color:#eaf2ff;background:#070a1f;opacity:0;transition:opacity .2s;
  font-family:"DotGothic16","Press Start 2P",ui-monospace,"MS Gothic","Osaka-Mono",monospace;font-size:15px;line-height:1.45;
  padding:var(--x2-st,env(safe-area-inset-top,0px)) var(--x2-sr,env(safe-area-inset-right,0px)) var(--x2-sb,env(safe-area-inset-bottom,0px)) var(--x2-sl,env(safe-area-inset-left,0px));
  -webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.mclrt.on{opacity:1}
.mclrt[hidden]{display:none}
.mclrt:not(.on){pointer-events:none}
html.xv-full .mclrt{position:absolute;top:0;bottom:auto;height:var(--xv-fullh)}
.mclrt::before{content:"";position:absolute;inset:0;pointer-events:none;
  background:radial-gradient(1px 1px at 20% 30%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 70% 12%,#9fe9ff 50%,transparent 51%),radial-gradient(1px 1px at 86% 62%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 38% 82%,#ffd9f4 50%,transparent 51%),
  repeating-linear-gradient(0deg,rgba(77,232,255,.05) 0 1px,transparent 1px 32px),repeating-linear-gradient(90deg,rgba(77,232,255,.05) 0 1px,transparent 1px 32px),radial-gradient(120% 90% at 50% 0%,#141a52 0%,#070a1f 60%)}
.mclrt::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:9;background:repeating-linear-gradient(0deg,rgba(0,0,0,.2) 0 1px,transparent 1px 3px),radial-gradient(130% 100% at 50% 50%,transparent 62%,rgba(0,0,0,.42) 100%)}
.mclrt button{font-family:inherit;color:inherit}
.rt-root{position:relative;flex:1;min-height:0;width:100%;max-width:880px;margin:0 auto;display:flex;flex-direction:column}
.rt-px{font-family:"Press Start 2P","DotGothic16",ui-monospace,monospace}

/* ボタン */
.rt-btn{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;width:100%;padding:11px 12px;border-radius:6px;border:2px solid #eaf2ff;background:#16205e;box-shadow:0 5px 0 #03051a,inset 0 -4px 0 rgba(0,0,0,.28);cursor:pointer;text-align:center}
.rt-btn:active{transform:translateY(3px);box-shadow:0 2px 0 #03051a,inset 0 -2px 0 rgba(0,0,0,.28)}
.rt-btn b{font-size:1.02rem;font-weight:400;letter-spacing:.04em}
.rt-btn small{font-size:.74rem;color:#b9c8ff}
.rt-btn.pri{background:#0f6d8c;border-color:#4de8ff}
.rt-btn.pri b{color:#fff}
.rt-btn.hard{background:#7a1552;border-color:#ff5fd2}
.rt-btn.sm{padding:9px 8px}
.rt-btn.sm b{font-size:.9rem}
.rt-row{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.rt-ib{width:36px;height:36px;border-radius:6px;border:2px solid #5a6cff;background:#111848;box-shadow:0 3px 0 #03051a;cursor:pointer;font-size:16px;line-height:1;display:grid;place-items:center;padding:0}
.rt-ib.off{opacity:.45}
.rt-ib svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:square;stroke-linejoin:miter}
/* ★ 2026-12-02 夜 ご指定「右上のバツボタンがズレている」：ドット文字の「×」「←」は字の形が左下に寄る → 線で描いた印をまん中に（XI・BI）。
   画面のふちの余白は II が渡す --x2-st など（iframe の中では env() が 0＝iPhone のノッチの下に入っていた） */
.rt-x{position:absolute;top:10px;right:10px;width:38px;height:38px;border-radius:6px;border:2px solid #eaf2ff;background:#16205e;box-shadow:0 3px 0 #03051a;cursor:pointer;z-index:2;padding:0;display:grid;place-items:center;color:#eaf2ff}
.rt-x svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:3.2;stroke-linecap:square;stroke-linejoin:miter}
.rt-x:active{transform:translateY(2px);box-shadow:0 1px 0 #03051a}

/* タイトル */
.rt-ttl{position:relative;flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;display:flex;flex-direction:column;align-items:center;gap:12px;padding:18px 16px 22px}
.rt-ttl>*{width:100%;max-width:460px;flex:none}
.rt-ttl>.rt-x{width:38px}
.rt-logo{text-align:center;padding-top:10px}
.rt-logo small{display:block;font-size:.68rem;letter-spacing:.2em;color:#ffe14d}
.rt-logo h2{margin:8px 0 0;font:400 clamp(26px,9.4vw,46px)/1.15 "Press Start 2P","DotGothic16",ui-monospace,monospace;letter-spacing:.02em;color:#4de8ff;text-shadow:3px 3px 0 #ff5fd2,6px 6px 0 #232c7a}
.rt-logo h2.l2{color:#ffe14d;text-shadow:3px 3px 0 #ff5fd2,6px 6px 0 #232c7a}
.rt-logo h2 span,.rt-rh span,.rt-ban b span{display:inline-block;animation:rtDrop .5s steps(5) both}
.rt-logo p{margin:12px 0 0;font-size:1.05rem;letter-spacing:.2em;color:#fff}
.rt-logo.sm{padding-top:26px}
.rt-demo{position:relative;border:2px solid #2b3a8c;border-radius:6px;background:rgba(10,14,42,.82);padding:10px 8px 6px}
.rt-dm{display:flex;align-items:center;justify-content:center;gap:2px}
.rt-dm .rt-mol{width:30%;max-width:118px;height:58px}
.rt-dar{flex:none;width:26px;height:16px;position:relative;background:linear-gradient(#4de8ff,#4de8ff) left center/100% 3px no-repeat}
.rt-dar::after{content:"";position:absolute;right:-2px;top:50%;margin-top:-6px;border:6px solid transparent;border-left-color:#4de8ff}
.rt-dar i{position:absolute;left:0;right:0;top:-17px;text-align:center;font-style:normal;font-size:.8rem;color:#ffe14d;animation:rtBlink2 .8s steps(2) infinite}
.rt-dsp{position:absolute;left:8%;top:-14px;width:26px;height:26px;animation:rtRun 5.2s steps(40) infinite}
.rt-dsp svg{width:26px;height:26px;display:block;animation:rtBob .4s steps(2) infinite}
.rt-hi{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 14px;font-size:.84rem;color:#fff;text-align:center}
.rt-hi span{width:100%;font-size:.7rem;letter-spacing:.3em;color:#ff5fd2}
.rt-hi b{font-weight:400;letter-spacing:.06em}
.rt-hi i{font-style:normal;margin-left:6px;padding:0 5px;background:#ffe14d;color:#0b1030}
.rt-menu{display:flex;flex-direction:column;gap:12px}
.rt-how{border:2px solid #2b3a8c;border-radius:6px;background:rgba(10,14,42,.82);padding:8px 12px;font-size:.84rem}
.rt-how summary{cursor:pointer;color:#ffe14d}
.rt-how ul{margin:8px 0 2px;padding-left:1.2em;display:flex;flex-direction:column;gap:5px;color:#dbe6ff}
.rt-how b{color:#4de8ff;font-weight:400}
.rt-cr,.rt-note{margin:0;text-align:center;font-size:.78rem;color:#9fb0ee}
.rt-stg{display:grid;grid-template-columns:1fr;gap:10px}
.rt-btn.st{align-items:flex-start;text-align:left;padding:9px 12px}
.rt-btn.st i{font:400 .6rem "Press Start 2P",ui-monospace,monospace;font-style:normal;color:#ffe14d}
.rt-btn.st b{font-size:.98rem}

/* あそぶ画面 */
.rt-play{position:relative;flex:1;min-height:0;display:flex;flex-direction:column;overflow-y:auto;overflow-x:hidden}
.rt-hud{flex:none;display:grid;grid-template-columns:36px 1.5fr 1fr 1fr 1.25fr 36px;gap:6px;align-items:center;padding:8px 8px 4px}
.rt-hud>div{min-width:0;text-align:center;border:2px solid #2b3a8c;border-radius:6px;background:rgba(10,14,42,.9);padding:2px 2px 3px;line-height:1.2}
.rt-hud small{display:block;font:400 .5rem "Press Start 2P",ui-monospace,monospace;color:#ff5fd2;letter-spacing:.06em;padding-top:2px}
.rt-hud b{display:block;font-weight:400;font-size:.98rem;color:#fff;white-space:nowrap;overflow:hidden}
.rt-hud>div.hot{border-color:#ffe14d}
.rt-hud>div.hot b{color:#ffe14d}
.rt-life{color:#ff5f7a;letter-spacing:.08em}
.rt-life s{text-decoration:none;color:#3a3f6e}
.rt-st li.rt-rw b{color:#ffe14d}
.rt-view{position:relative;flex:1 1 0;min-height:150px;margin:4px 8px;border:2px solid #4de8ff;border-radius:6px;overflow:hidden;background:#090d2b;box-shadow:inset 0 0 0 2px #05071a,0 0 14px rgba(77,232,255,.25)}
.rt-view.shake{animation:rtShake .36s steps(6)}
.rt-cam{position:absolute;left:0;top:0;transform-origin:0 0;transition:transform .6s cubic-bezier(.2,.8,.2,1);will-change:transform}
.rt-cam svg.rt-world{display:block}
.rt-sp{position:absolute;width:26px;height:26px;z-index:2;pointer-events:none}
.rt-sp svg{width:26px;height:26px;display:block;animation:rtBob .5s steps(2) infinite}
.rt-ban{position:absolute;inset:0;z-index:4;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;padding:10px;background:rgba(5,7,26,.74);cursor:pointer}
.rt-ban[hidden]{display:none}
.rt-ban b{font:400 clamp(18px,6.4vw,34px)/1.2 "Press Start 2P","DotGothic16",ui-monospace,monospace;color:#ffe14d;text-shadow:3px 3px 0 #ff5fd2}
.rt-ban span{font-size:1.02rem;color:#fff;letter-spacing:.08em}
.rt-ban.perfect b{color:#6dff9c}
.rt-ban.retry b{color:#ff8a5f}
.rt-pop{position:absolute;inset:0;z-index:3;pointer-events:none}
.rt-pp{position:absolute;left:50%;top:38%;transform:translate(-50%,0);font:400 1.15rem "Press Start 2P","DotGothic16",ui-monospace,monospace;color:#ffe14d;text-shadow:2px 2px 0 #05071a;white-space:nowrap;animation:rtUp 1s steps(10) both}
.rt-pp.cb{top:16%;font-size:.86rem;color:#6dff9c}
.rt-pp.ng{color:#ff6b8a}
.rt-q{flex:none;min-height:88px;margin:2px 8px 0;padding:7px 10px;border:2px solid #2b3a8c;border-radius:6px;background:rgba(10,14,42,.92);font-size:.92rem;display:flex;flex-direction:column;justify-content:center;gap:2px}
.rt-q b{font-weight:400;color:#9fe9ff}
.rt-q .hl{color:#ffe14d}
.rt-q small{font-size:.8rem;color:#9fb0ee}
.rt-j small{font-size:.7rem}
.rt-q p{margin:0;font-size:.82rem;color:#dbe6ff}
.rt-q p em{font-style:normal;color:#ffe14d}
.rt-q.fb.ok{border-color:#6dff9c}
.rt-q.fb.ng{border-color:#ff6b8a}
.rt-rd{align-self:flex-start;font:400 .7rem/1.45 "DotGothic16",ui-monospace,monospace;font-style:normal;padding:1px 7px;border-radius:3px;background:#4de8ff;color:#06203a;letter-spacing:.04em}
.rt-rd.b{background:#ff5fd2;color:#2a0320}
.rt-q small u{text-decoration:none;padding:0 5px;border:1px solid #ffe14d;border-radius:3px;color:#ffe14d;font-family:ui-monospace,"SF Mono",Menlo,Consolas,"DotGothic16",monospace}
.rt-ban.round b{color:#ff5fd2;text-shadow:3px 3px 0 #232c7a}
.rt-j{font-size:1rem}
.rt-j.ok{color:#6dff9c}
.rt-j.ng{color:#ff6b8a}
.rt-j b{color:#ffe14d;font-weight:400}
.rt-time{flex:none;height:10px;margin:6px 8px;border:2px solid #2b3a8c;border-radius:3px;background:#05071a;overflow:hidden}
.rt-time i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#6dff9c,#ffe14d)}
.rt-time i.low{background:#ff5f7a}
.rt-ops{flex:none;display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:0 8px;min-height:196px;align-content:start}
.rt-op{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-width:0;min-height:60px;padding:8px 6px 8px 28px;border-radius:6px;border:2px solid #5a6cff;background:#111848;box-shadow:0 4px 0 #03051a;cursor:pointer;text-align:center;line-height:1.3}
.rt-op:active{transform:translateY(2px);box-shadow:0 2px 0 #03051a}
.rt-op>i{position:absolute;left:5px;top:5px;width:18px;height:18px;display:grid;place-items:center;font:400 .56rem "Press Start 2P",ui-monospace,monospace;font-style:normal;color:#0b1030;background:#9fe9ff;border-radius:3px}
.rt-op b{font-weight:400;font-size:.9rem;color:#fff;overflow-wrap:anywhere}
.rt-op small{font-size:.74rem;color:#b9c8ff}
.rt-op.m{padding:4px 4px 5px;min-height:90px}
.rt-op.m .rt-mol{width:100%;height:66px}
.rt-on{font-size:.72rem;color:#cfe0ff;line-height:1.2;overflow-wrap:anywhere}
.rt-op:disabled{cursor:default}
.rt-op.ok{border-color:#6dff9c;background:#0e3b2c;box-shadow:0 4px 0 #03051a,0 0 12px rgba(109,255,156,.5)}
.rt-op.ng{border-color:#ff6b8a;background:#3d1026}
.rt-op.dim{opacity:.42}
.rt-foot{flex:none;height:46px;display:flex;align-items:center;justify-content:center;padding:0 8px 4px}
.rt-hint{font-size:.72rem;color:#7f8fd0}
.rt-next{display:block;text-align:center;width:100%;height:38px;border-radius:6px;border:2px solid #ffe14d;background:#5a4a00;color:#fff;font-size:.95rem;box-shadow:0 4px 0 #03051a;cursor:pointer;animation:rtBlink2 1s steps(2) infinite}
.rt-pz{position:absolute;inset:0;z-index:8;display:flex;align-items:center;justify-content:center;padding:20px;background:#070a1f}
.rt-pz[hidden]{display:none}
.rt-pzb{width:100%;max-width:340px;display:flex;flex-direction:column;gap:14px;text-align:center}
.rt-pzb h3{margin:0;font:400 1.5rem "Press Start 2P",ui-monospace,monospace;color:#ffe14d;text-shadow:3px 3px 0 #ff5fd2;animation:rtBlink2 1.2s steps(2) infinite}
.rt-pzb p{margin:0;font-size:.76rem;color:#9fb0ee}

/* 地図（SVG） */
.rt-world text{font-family:"DotGothic16",ui-monospace,"MS Gothic",monospace}
.rt-no{display:inline-block;min-width:1.55em;padding:0 3px;margin:0 3px 0 1px;border-radius:3px;background:#ffe14d;color:#1a1400;font:700 .86em/1.4 ui-monospace,Consolas,Menlo,monospace;font-style:normal;text-align:center;vertical-align:1px}
.rt-world text.rt-el,.rt-op b,.rt-op small,.rt-q p,.rt-mr p,.rt-minfo,.rt-how{font-family:ui-monospace,"SF Mono",Menlo,Consolas,"DotGothic16","MS Gothic",monospace}
.rt-wh{font:400 20px "Press Start 2P","DotGothic16",ui-monospace,monospace;fill:#ff5fd2}
.rt-whs{font-size:15px;fill:#9fb0ee}
.rt-bus{fill:none;stroke:#3a4590;stroke-width:2;stroke-dasharray:3 6}
.rt-nr{fill:#101641;stroke:#5a6cff;stroke-width:2.5}
.rt-n.bz .rt-nr{stroke:#8f9fd8;fill:#141a45}
.rt-n.hid .rt-nr{stroke:#4a548f;stroke-dasharray:6 5;fill:#0b0f30}
.rt-n.cur .rt-nr{stroke:#ffe14d;stroke-width:3.5;stroke-dasharray:none;animation:rtBlinkS .7s steps(2) infinite}
.rt-nq{fill:#6f7fd8;font-size:38px;text-anchor:middle}
.rt-n.cur .rt-nq{fill:#ffe14d}
.rt-nn{fill:#cfe0ff;font-size:11.5px;text-anchor:middle}
.rt-nb rect{fill:#ffe14d;stroke:#0b1030;stroke-width:1.5}
.rt-nb text{fill:#1a1400;font:700 13px ui-monospace,"Courier New",monospace;text-anchor:middle}
.rt-fl{fill:#fff;opacity:0;pointer-events:none}
.rt-n.pop .rt-fl{animation:rtFlash .6s steps(6) both}
.rt-e path{fill:none;stroke:#39448f;stroke-width:3.5}
.rt-e polygon{fill:#39448f}
.rt-e.rev path{stroke:#4de8ff;stroke-dasharray:8 6;animation:rtFlow .7s linear infinite}
.rt-e.rev polygon{fill:#4de8ff}
.rt-e.cur path{stroke:#ffe14d;animation:rtBlinkS .7s steps(2) infinite}
.rt-e.cur polygon{fill:#ffe14d}
.rt-el{fill:#6f7fd8;font-size:13.5px}
.rt-e.rev .rt-el{fill:#eaf6ff}
.rt-e.rev .rt-el2{fill:#ffe14d}
.rt-e.cur .rt-el{fill:#ffe14d}
.rt-e.pop .rt-el{animation:rtBlinkS .3s steps(2) 3}
.rt-plus rect{fill:#0b1030;stroke:#ff5fd2;stroke-width:2}
.rt-plus text{fill:#ff5fd2;font-size:15px;text-anchor:middle}
.rt-mol line,.rt-mol polygon,.rt-mol path{fill:none;stroke:#e8f0ff;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.rt-mol text{font-family:ui-monospace,"SF Mono",Menlo,Consolas,"DejaVu Sans Mono","Courier New",monospace;font-weight:700;font-size:13px;fill:#f2f6ff}
.rt-mol .a-O{fill:#ff8a8a}.rt-mol .a-N{fill:#86b6ff}.rt-mol .a-S{fill:#ffd84d}.rt-mol .a-Cl{fill:#6ef0b0}.rt-mol .a-Br{fill:#ffa94d}.rt-mol .a-Na{fill:#d8a8ff}

/* 結果 */
.rt-res{position:relative;flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;display:flex;flex-direction:column;align-items:center;gap:12px;padding:22px 16px 24px}
.rt-res>*{width:100%;max-width:460px;flex:none}
.rt-rh{margin:0;text-align:center;font:400 clamp(20px,7vw,34px)/1.2 "Press Start 2P","DotGothic16",ui-monospace,monospace;color:#6dff9c;text-shadow:3px 3px 0 #ff5fd2}
.rt-res.over .rt-rh{color:#ff6b8a;text-shadow:3px 3px 0 #232c7a}
.rt-rank{display:flex;align-items:center;justify-content:center;gap:14px}
.rt-rank small{font:400 .7rem "Press Start 2P",ui-monospace,monospace;color:#ff5fd2}
.rt-rank b{font:400 3.6rem/1 "Press Start 2P",ui-monospace,monospace;color:#ffe14d;text-shadow:4px 4px 0 #ff5fd2,8px 8px 0 #232c7a;animation:rtDrop .6s steps(6) .3s both}
.rt-rank.rS b{color:#fff}
.rt-rs{text-align:center;border:2px solid #4de8ff;border-radius:6px;background:rgba(10,14,42,.9);padding:8px}
.rt-rs small{display:block;font:400 .56rem "Press Start 2P",ui-monospace,monospace;color:#ff5fd2}
.rt-rs b{display:block;font:400 1.7rem/1.3 "Press Start 2P",ui-monospace,monospace;color:#fff;letter-spacing:.06em}
.rt-rs em{display:block;font-style:normal;color:#ffe14d;animation:rtBlink2 .8s steps(2) infinite}
.rt-nx{margin:4px 0 0;font-size:.76rem;color:#9fb0ee}
.rt-wb span{color:#4de8ff}
.rt-wbr{text-align:center;border:2px solid #ff5fd2;border-radius:6px;background:rgba(10,14,42,.9);padding:7px 8px}
.rt-wbr small{display:block;font-size:.7rem;color:#ff5fd2;letter-spacing:.06em}
.rt-wbr b{display:block;font:400 1.1rem/1.4 "Press Start 2P",ui-monospace,monospace;color:#fff;letter-spacing:.06em}
.rt-wbr i,.rt-rkt i{font-style:normal;margin-left:6px;padding:0 5px;background:#ffe14d;color:#0b1030}
.rt-wbr em{display:block;font:400 .9rem/1.6 "Press Start 2P",ui-monospace,monospace;font-style:normal;color:#ffe14d;animation:rtBlink2 .8s steps(2) infinite}
.rt-rkt table{width:100%;margin:8px 0 4px;border-collapse:collapse;color:#dbe6ff;font-size:.8rem;text-align:center}
.rt-rkt th{font-weight:400;color:#ff5fd2;padding:3px 4px;border-bottom:1px solid #2b3a8c}
.rt-rkt td{padding:4px;border-bottom:1px solid rgba(43,58,140,.6)}
.rt-rkt td i{margin-left:0}
.rt-rkt td i.rS{background:#fff}
.rt-rkt p{margin:4px 0 0;font-size:.72rem;color:#9fb0ee}
.rt-st{list-style:none;margin:0;padding:8px 12px;border:2px solid #2b3a8c;border-radius:6px;background:rgba(10,14,42,.9);display:flex;flex-direction:column;gap:4px;font-size:.9rem}
.rt-st li{display:flex;justify-content:space-between;gap:10px}
.rt-st span{color:#9fb0ee}
.rt-st b{font-weight:400;color:#fff}
.rt-ms{border:2px solid #ff6b8a;border-radius:6px;background:rgba(10,14,42,.9);padding:8px 10px}
.rt-ms summary{cursor:pointer;color:#ff9db1}
.rt-mr{display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px dashed #2b3a8c;margin-top:8px}
.rt-mrm{flex:none;width:108px}
.rt-mrm .rt-mol{width:100%;height:60px}
.rt-mr b{font-weight:400;color:#ffe14d;font-size:.9rem}
.rt-mr small{display:block;font-size:.74rem;color:#9fe9ff}
.rt-mr p{margin:2px 0 0;font-size:.78rem;color:#dbe6ff}
.rt-mr p em{font-style:normal;color:#6dff9c}
.rt-cf{position:absolute;top:-10px;width:8px;height:8px;z-index:8;pointer-events:none;animation:rtFall 2s steps(24) both}

/* こたえの経路図 */
.rt-mapv{flex:1;min-height:0;display:flex;flex-direction:column}
.rt-mh{flex:none;display:flex;align-items:center;gap:10px;padding:8px}
.rt-mh b{flex:1;font-weight:400;font-size:1rem;color:#ffe14d}
.rt-zoom{display:flex;gap:6px}
.rt-mscroll{flex:1;min-height:0;margin:0 8px;border:2px solid #4de8ff;border-radius:6px;background:#090d2b;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
.rt-mwrap{display:inline-block;vertical-align:top}
.rt-mwrap svg{display:block}
.rt-mwrap .rt-n,.rt-mwrap .rt-e{cursor:pointer}
.rt-mwrap .rt-n.sel .rt-nr{stroke:#ffe14d;stroke-width:4}
.rt-mwrap .rt-e.sel path{stroke:#ffe14d}
.rt-mwrap .rt-e.sel polygon{fill:#ffe14d}
.rt-minfo{flex:none;min-height:64px;margin:8px;padding:8px 10px;border:2px solid #2b3a8c;border-radius:6px;background:rgba(10,14,42,.92);font-size:.84rem;color:#dbe6ff}
.rt-minfo b{font-weight:400;color:#ffe14d}
.rt-minfo em{font-style:normal;color:#6dff9c}

@keyframes rtBob{0%{transform:translateY(0)}100%{transform:translateY(-3px)}}
@keyframes rtBlink2{0%{opacity:1}100%{opacity:.35}}
@keyframes rtBlinkS{0%{opacity:1}100%{opacity:.4}}
@keyframes rtFlow{to{stroke-dashoffset:-14}}
@keyframes rtFlash{0%{opacity:.95}100%{opacity:0}}
@keyframes rtDrop{0%{opacity:0;transform:translateY(-22px)}100%{opacity:1;transform:none}}
@keyframes rtUp{0%{opacity:0;transform:translate(-50%,10px)}20%{opacity:1}100%{opacity:0;transform:translate(-50%,-34px)}}
@keyframes rtShake{0%,100%{transform:none}25%{transform:translateX(-6px)}50%{transform:translateX(6px)}75%{transform:translateX(-3px)}}
@keyframes rtRun{0%{left:6%}45%{left:84%}50%{left:84%}95%{left:6%}100%{left:6%}}
@keyframes rtFall{0%{transform:translateY(0)}100%{transform:translateY(105vh)}}
@media (min-width:900px) and (min-aspect-ratio:5/4){
  .rt-root{max-width:1240px}
  .rt-play{display:grid;grid-template-columns:minmax(0,1fr) 410px;grid-template-rows:auto auto auto auto minmax(0,1fr);overflow:hidden}
  .rt-hud{grid-column:1/3}
  .rt-view{grid-column:1;grid-row:2/6;margin:4px 4px 10px 8px}
  .rt-q{grid-column:2;grid-row:2;margin:4px 8px 0 4px;min-height:96px}
  .rt-time{grid-column:2;grid-row:3;margin:8px 8px 8px 4px}
  .rt-ops{grid-column:2;grid-row:4;padding:0 8px 0 4px}
  .rt-foot{grid-column:2;grid-row:5;align-items:flex-start;padding:10px 8px 0 4px}
  .rt-op.m{min-height:104px}
  .rt-op.m .rt-mol{height:74px}
}
@media (prefers-reduced-motion:reduce){.rt-e.rev path,.rt-sp svg,.rtb-ic,.rtb-go,.rt-dsp,.rt-dsp svg{animation:none}}
html.xv-lite .rt-e.rev path,html.xv-lite .rt-sp svg,html.xv-lite .rt-dsp,html.xv-lite .rt-dsp svg{animation:none}
html.xv-lite .mclrt::after{display:none}
`;
  function css() { if ($("#mclRtCss")) return; const st = document.createElement("style"); st.id = "mclRtCss"; st.textContent = CSS; document.head.appendChild(st); }
  /* ドット文字のフォント（ゲームを開いたときに読む。オフラインで取れなければ、等幅の字で出る） */
  function font() {
    if ($("#mclRtFont")) return;
    const l = document.createElement("link"); l.id = "mclRtFont"; l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=DotGothic16&family=Press+Start+2P&display=swap";
    document.head.appendChild(l);
  }

  /* ══════════════ 音（WebAudio の矩形波＝ファミコン風）══════════════
     効果音はアプリの設定「効果音」に合わせる。BGM は画面の ♪ で切る（mcl_rt_bgm＝この端末だけ）。 */
  let AC = null, bgmT = 0, bgmStep = 0;
  const soundOn = () => { try { return !!M.get().set.sound; } catch (e) { return false; } };
  const bgmOn = () => { try { return localStorage.getItem("x2a.lex.rtBgm") !== "0"; } catch (e) { return true; } };
  function actx() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume(); return AC; } catch (e) { return null; } }
  function note(f, t, d, type, vol) {
    if (!AC || !f) return;
    try {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = type || "square"; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + d * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + 0.02);
    } catch (e) {}
  }
  function seq(list, type, vol) {
    if (!soundOn()) return;
    const a = actx(); if (!a) return;
    let t = a.currentTime + 0.01;
    list.forEach((n) => { note(n[0], t, n[1], type, vol || 0.05); t += n[1]; });
  }
  const SFX = {
    sel: () => seq([[660, 0.04]], "square", 0.035),
    ok: () => seq([[784, 0.06], [988, 0.06], [1319, 0.12]], "square", 0.045),
    ng: () => seq([[196, 0.12], [147, 0.22]], "sawtooth", 0.05),
    hop: () => seq([[392, 0.04], [523, 0.04], [784, 0.06]], "triangle", 0.07),
    combo: (n) => { const k = Math.pow(1.06, Math.min(n, 12)); seq([[880 * k, 0.05], [1175 * k, 0.09]], "square", 0.03); },
    stage: () => seq([[523, 0.09], [659, 0.09], [784, 0.09], [1047, 0.09], [784, 0.09], [1047, 0.28]], "square", 0.045),
    start: () => seq([[392, 0.08], [523, 0.08], [659, 0.08], [784, 0.2]], "square", 0.045),
    over: () => seq([[392, 0.16], [330, 0.16], [262, 0.16], [196, 0.42]], "triangle", 0.08),
    clear: () => seq([[523, 0.1], [523, 0.1], [523, 0.1], [659, 0.3], [587, 0.1], [659, 0.1], [784, 0.46]], "square", 0.045),
    tick: () => seq([[1568, 0.03]], "square", 0.025),
  };
  const HZ = (m) => (m ? 440 * Math.pow(2, (m - 69) / 12) : 0);
  /* このゲームのために作った短いくり返し（Am → F → G → E の分散和音） */
  const LEAD = [69, 0, 72, 0, 76, 0, 72, 0, 69, 0, 72, 76, 79, 0, 76, 0, 65, 0, 69, 0, 72, 0, 69, 0, 65, 0, 69, 72, 76, 0, 72, 0,
    67, 0, 71, 0, 74, 0, 71, 0, 67, 0, 71, 74, 79, 0, 74, 0, 64, 0, 68, 0, 71, 0, 76, 0, 74, 0, 72, 0, 71, 0, 68, 0];
  const BASS = [45, 41, 43, 40];
  function bgmStop() { if (bgmT) { clearInterval(bgmT); bgmT = 0; } }
  function bgmStart() {
    bgmStop();
    if (!soundOn() || !bgmOn() || !actx()) return;
    bgmT = setInterval(() => {
      if (!AC || AC.state !== "running" || document.hidden || X2.bgm.hush) return;   /* ★ 2026-12-30 MagiMusic の曲が鳴っているあいだは、曲だけ鳴らさない */
      const i = bgmStep % LEAD.length, t = AC.currentTime + 0.02;
      if (LEAD[i]) note(HZ(LEAD[i]), t, 0.1, "square", 0.013);
      if (i % 2 === 0) note(HZ(BASS[Math.floor(i / 16)] + (i % 8 === 4 ? 12 : 0)), t, 0.11, "triangle", 0.034);
      bgmStep++;
    }, 118);
  }

  /* ロゴの字（1字ずつ少しおくれて出る）・6けたの点 */
  const LOGO = (t) => Array.from(t).map((ch, i) => (ch === " " ? " " : '<span style="animation-delay:' + (i * 0.05).toFixed(2) + 's">' + ch + "</span>")).join("");
  const pad6 = (n) => String(Math.max(0, Math.round(n || 0))).padStart(6, "0");

  window.MCLSAKit = { css, font, SFX, bgmStart, bgmStop, bgmOn, soundOn, LOGO, XI, BI, pad6 };
})();
