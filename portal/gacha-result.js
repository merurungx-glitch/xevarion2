// XEVARION II — ガチャの演出
// ★ 2026-11-30 第8回で C グランド・カード に作り直した（前は A オービット・サモン＝軌道の輪が回る）
// ・カードが舞台に並ぶ（10連＝5×2・1回＝1枚）→ キャラ以外のカードが順にめくれる（中はジェムか育成のアイテム。★ 2026-12-21 前は天井のチケットの絵。チケットは毎回＋1 で、下のまとめに出す）
// ・レア度の色（昇格）：舞台の光とカードの裏はいつも青から。キャラがいると、めくっている途中で金、2人以上か完凸なら虹に変わる（光の輪＋ゆれ）
// ・キャラのカードはふるえて光る → 前へ飛び出して回り → くだけて、キャラが登場（第3回：出るたびに毎回・タップで次へ・4秒で自動）
//   ★ 2026-11-25 ご指定：キャラの絵は LD なしの絵（banner-940）
// ・「スキップ」で結果まで。省電力・「演出を短く」では演出も登場もとばして結果へ
// ・動きは Web Animations だけ（毎コマ描くループは使わない＝電池にやさしく、動作モードのコマ落ちの判定にもかからない）
// ★ 2026-12-22 ご指示：ふだんは3Dの演出「星と音楽の大劇場」（portal/gacha3d.js → src/gacha3d/・音つき）。
//   ここの演出（C グランド・カード）は、3Dを使えない端末のとき・途中で3Dが止まったとき・天井の交換で使う
import { t, addWords } from '../core/i18n.js';
import * as power from '../core/power.js';
import * as gacha from '../core/gacha.js';
import { byId, art, ELEMENTS } from '../core/chara.js';
import { fmt, esc, loadCSS } from '../ui/dom.js';
import { anim, runner, preloadAll, short, SKIP, STOP } from '../ui/fx.js';
import * as g3 from './gacha3d.js';

// この画面だけの言葉（起動で読む core/i18n.js には入れない＝開いたときに読む）
addWords({
  'gacha.result': 'RESULT',
  'gacha.sumTk': '{name} +{n}',
  'gacha.itemGem': 'ジェム +{n}',
  'gacha.sumGem': 'ジェム +{n}',
  'gacha.it.lvup': 'レベルアップ<br>クリスタル', 'gacha.it.skup': 'スキル<br>アップの書', 'gacha.it.limsh': '限界突破の<br>かけら',
  'gacha.skip': 'スキップ ›',
  'gacha.tapNext': 'タップで次へ',
});

const GEM = 'assets/ui/gem-128.webp';     // ★ 2026-12-02 キャラ以外で低い確率のジェム（1・3・5個）
/** 育成のアイテムの絵（128・大きいのは 360） */
const itImg = (k, s = 360) => `assets/ui/${k}-${s}.webp`;
/** その結果でもらった天井のチケット（r.g＝ひいたガチャ） */
const tkOf = (r) => gacha.TICKETS[gacha.ticketOf(gacha.byId(r.g) || gacha.GRAND_DEBUT)];
const EL = { flare: ['#ff5b4a', '#ffc3a0'], tide: ['#2e9bff', '#b6e8ff'], terra: ['#25b871', '#d4f7b0'], nova: ['#f0a91c', '#ffeaa8'], void: ['#8e5cff', '#dccbff'] };
const RB = ['#ff6b9e', '#ffd56a', '#5df0ff', '#9a7bff', '#ffffff'];

/** 1＝キャラなし（青）・2＝キャラ1人（金）・3＝2人以上か完凸（虹） */
export function level(results) {
  const chars = results.filter((r) => r.type === 'char');
  if (chars.length >= 2 || chars.some((r) => r.max)) return 3;
  return chars.length ? 2 : 1;
}
const tagOf = (r) => (r.over ? gacha.overText(r) : r.max ? t('gacha.max') : r.isNew ? t('gacha.new') : t('gacha.awk', { n: r.awk }));
const rnd = (a, b) => a + Math.random() * (b - a);
/** 光の粒・かけらの数（高画質 1・バランス 0.5） */
const many = (n) => Math.max(4, Math.round(n * power.profile().particles));

function add(host, cls, html = '') {
  const e = document.createElement('div');
  e.className = cls;
  if (html) e.innerHTML = html;
  host.appendChild(e);
  return e;
}

/** 演出 → 登場 → 結果。結果の OK で閉じたら終わる */
export async function showResult(results, { okLabel } = {}) {
  await loadCSS('portal/gacha.css');   // ★ 2026-12-01 段階5：演出の見た目（最初の10連から開くときも）
  const host = add(document.body, 'gx', '<div class="p-stars"></div>');
  const chars = results.filter((r) => r.type === 'char');
  let broke = false;
  if (!short() && !results.every((r) => r.pity)) {   // ★ 2026-12-22 3Dの演出
    const cards = results.map(cardOf);
    const how = await g3.show(host, cards, { foot: sumOf(results), ok: okLabel || t('btn.ok'), say: cards.map((c) => (c.type === 'char' ? `${c.name.join(' ')}（${c.tag}）` : `${c.name.join('')} ×${c.n}`)).join('、') });
    if (how === 'done') { host.remove(); return; }
    broke = how === 'grid';   // 途中で止まった：もう一度はじめからは見せないで、結果の一覧へ
  }
  await preloadAll([...new Set(results.filter((r) => r.type === 'item').map((r) => itImg(r.k))), 'assets/brand/mark-256.webp', ...chars.flatMap((r) => [art(r.id, 'face-256'), art(r.id, 'banner-940')])], 1500);
  let played = false;
  if (!short() && !broke) {
    const R = runner();
    const skip = document.createElement('button');
    skip.type = 'button';
    skip.className = 'gx-skip';
    skip.textContent = t('gacha.skip');
    skip.addEventListener('click', (e) => {
      e.stopPropagation();
      R.skip();
      host.getAnimations?.({ subtree: true }).forEach((a) => a.cancel()); // 動いている途中のものもすぐ止める
    });
    host.appendChild(skip);
    try {
      if (results.every((r) => r.pity)) {   // 天井の交換：カードは並べず、すぐ登場
        flash(host);
        for (const r of chars) await reveal(host, R, r);
      } else {
        await deal(host, R, results, level(results));
      }
      played = true;
    } catch (e) {
      if (e !== SKIP && e !== STOP) console.error(e);
    }
    R.stop();
  }
  host.getAnimations?.({ subtree: true }).forEach((a) => a.cancel());
  // ★ 2026-12-02 夜 ご指定「リザルト一覧表示になったときに、少しズレる」：前は台を消してから、結果を別の並べ方（まん中・すき間 8px）で出していた
  //   → 演出の台（.gx-deck）のカードと同じ位置・大きさに結果のカードを置き、台は結果と入れかわりに消す（カードが動かない）
  const dk = host.querySelector('.gx-deck');
  const fit = dk ? deckFit(host, dk) : null;
  host.querySelector('.gx-skip')?.remove();
  await grid(host, results, okLabel, played, fit);
  host.remove();
}

/** 3Dの演出に渡す、カード1枚の中身（形は gacha3d/stage.js のはじめに書いてある） */
function cardOf(r) {
  if (r.type === 'char') {
    const c = byId(r.id);
    return { type: 'char', name: c.name.split(':'), en: c.en, el: c.el, elName: ELEMENTS[c.el].en, tag: tagOf(r), max: !!r.max, art: art(c.id, 'banner-940') };
  }
  if (r.type === 'item') return { type: 'item', k: r.k, name: t('gacha.it.' + r.k).split('<br>'), n: r.n, art: itImg(r.k) };
  return { type: 'item', k: 'gem', name: [t('cur.gem')], n: r.n, art: GEM };
}

/** 演出の台のカードの並び（.gx の中の位置・幅・すき間）。結果のカードを同じ所に置くため。測れなければ null */
function deckFit(host, dk) {
  const r = dk.getBoundingClientRect(), h = host.getBoundingClientRect();
  if (!r.width || !r.height) return null;
  return { left: r.left - h.left, top: r.top - h.top, width: r.width, gap: parseFloat(getComputedStyle(dk).columnGap) || 0 };
}

/** C グランド・カード：並べる → めくる（とちゅうで昇格）→ キャラのカードを1枚ずつ */
async function deal(host, R, results, lv) {
  const one = results.length === 1;
  const st = add(host, 'gx-st lv1', '<i class="gx-spot l"></i><i class="gx-spot r"></i><i class="gx-floor"></i>');
  const deck = add(st, 'gx-deck' + (one ? ' one' : ''));
  const cards = results.map((r, i) => {
    const c = add(deck, 'gx-c' + (r.type === 'char' ? ' char ' + (byId(r.id)?.el || '') : ''), `<div class="f bk"></div><div class="f fr">${front(r)}</div>`);
    anim(c, [{ transform: `translateY(${one ? 180 : 260}px) rotate(${rnd(-30, 30).toFixed(1)}deg) scale(.6)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { d: 420, delay: i * 55 });
    return c;
  });
  await R.wait(420 + results.length * 55 + 220);

  let now = 1;
  const promote = async (to) => {   // 昇格：舞台の光とカードの裏の色が変わる（光の輪＋ゆれ）
    if (to <= now) return;
    now = to;
    st.classList.remove('lv1', 'lv2', 'lv3');
    st.classList.add('lv' + to);
    const p = add(st, 'gx-pulse');
    p.style.setProperty('--pc', to === 3 ? '#ffffff' : '#ffd56a');
    anim(p, [{ scale: 1, opacity: 1 }, { scale: 12, opacity: 0 }], { d: 700, ease: 'ease-out' }).then(() => p.remove());
    anim(deck, [{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], { d: 380 });
    await R.wait(540);
  };

  // キャラ以外を順にめくる。10連は3枚めくったら金・6枚めくったら虹（その色まで上がるときだけ）
  const miss = results.map((r, i) => i).filter((i) => results[i].type !== 'char');
  if (one) { if (lv >= 2) await promote(2); if (lv >= 3) await promote(3); }
  for (let k = 0; k < miss.length; k++) {
    if (k === 3 && lv >= 2) await promote(2);
    if (k === 6 && lv >= 3) await promote(3);
    cards[miss[k]].classList.add('flip');
    await R.wait(one ? 380 : 120);
  }
  await promote(lv);   // めくるカードが少ないとき（キャラが多いとき）も、ここまでに上げる

  // キャラのカード（出た順に1枚ずつ）
  for (let i = 0; i < results.length; i++) {
    if (results[i].type === 'char') await burst(host, deck, cards[i], R, results[i], lv);
  }
  await R.wait(results.some((r) => r.type === 'char') ? 380 : 700);
}

/** カードの表（めくったときに見えるもの） */
function front(r) {
  if (r.type === 'char') return `<img class="who" src="${art(r.id, 'face-256')}" alt="">`;
  if (r.type === 'item') return `<img class="gm it ${r.k}" src="${itImg(r.k)}" alt=""><b class="gmn">×${r.n}</b>`;
  if (r.type === 'gem') return `<img class="gm" src="${GEM}" alt=""><b class="gmn">×${r.n}</b>`;   // ★ 2026-12-02 キャラ以外で低い確率のジェム
  return '<i class="x-cur xeva"></i>';
}

/** 光るカード：ふるえる → 前へ飛び出して回る → くだける → キャラの登場 → 舞台にもどる（表になったカード） */
async function burst(host, deck, card, R, r, lv) {
  card.classList.add('glow');
  card.classList.toggle('rb', lv === 3);
  deck.classList.add('dim');
  await anim(card, [{ transform: 'none' }, { transform: 'rotate(-5deg) scale(1.04)' }, { transform: 'rotate(5deg) scale(1.07)' }, { transform: 'rotate(-4deg) scale(1.07)' }, { transform: 'rotate(4deg) scale(1.04)' }, { transform: 'none' }], { d: 720, ease: 'ease-in-out', fill: 'none' });
  await R.wait(0);   // スキップされていたらここで止まる
  const hr = host.getBoundingClientRect();
  const cr = card.getBoundingClientRect();
  const ghost = card.cloneNode(true);
  ghost.classList.add('ghost');
  host.appendChild(ghost);
  Object.assign(ghost.style, { left: cr.left - hr.left + 'px', top: cr.top - hr.top + 'px', width: cr.width + 'px', height: cr.height + 'px' });
  card.style.visibility = 'hidden';
  const dx = hr.width / 2 - (cr.left - hr.left) - cr.width / 2;
  const dy = hr.height * 0.45 - (cr.top - hr.top) - cr.height / 2;
  const sc = Math.max(1.2, Math.min(2.8, (hr.height * 0.3) / cr.height));
  await anim(ghost, [{ transform: 'perspective(900px)' }, { transform: `perspective(900px) translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${sc.toFixed(2)}) rotateY(360deg)` }], { d: 880, ease: 'cubic-bezier(.5,0,.2,1)' });
  await R.wait(0);
  // くだける（かけらが飛び散る）＋白い光
  const n = many(16);
  for (let i = 0; i < n; i++) {
    const sh = add(host, 'gx-shard' + (lv === 3 ? ' rb' : ''));
    const a = (i / n) * Math.PI * 2 + rnd(-0.2, 0.2);
    anim(sh, [{ transform: 'translate(-50%, -50%) rotate(0deg)', opacity: 1 }, { transform: `translate(calc(-50% + ${(Math.cos(a) * rnd(120, 210)).toFixed(0)}px), calc(-50% + ${(Math.sin(a) * rnd(120, 230)).toFixed(0)}px)) rotate(${rnd(-320, 320).toFixed(0)}deg)`, opacity: 0 }], { d: 820 }).then(() => sh.remove());
  }
  flash(host);
  ghost.remove();
  await reveal(host, R, r);
  // 舞台にもどる：そのカードは表（キャラの顔）に
  card.style.visibility = '';
  card.classList.remove('glow', 'rb');
  card.classList.add('flip');
  deck.classList.remove('dim');
  await R.wait(260);
}

function flash(host) {
  const fl = add(host, 'gx-flash');
  anim(fl, [{ opacity: 1 }, { opacity: 0 }], { d: 520 }).then(() => fl.remove());
}

/** 光の粒が降る（虹のときは5色） */
function sparkles(host, n, col) {
  for (let i = 0; i < n; i++) {
    const s = add(host, 'gx-sp');
    s.style.left = rnd(4, 96).toFixed(1) + '%';
    s.style.background = col === 'rb' ? RB[i % RB.length] : col;
    anim(s, [{ transform: 'translateY(-20px) rotate(45deg) scale(.4)', opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: `translateY(${rnd(380, 640).toFixed(0)}px) rotate(45deg) scale(1)`, opacity: 0 }], { d: rnd(1400, 2600), delay: rnd(0, 900), ease: 'linear' }).then(() => s.remove());
  }
}

/** キャラの登場：まん中の大きなカード（LD なしの絵・名前の板・NEW／凸／完凸の印）。タップで次へ・4秒で自動 */
async function reveal(host, R, r) {
  const c = byId(r.id);
  if (!c) return;
  const [c1, c2] = EL[c.el] || EL.void;
  const ov = add(host, 'gx-rv');
  ov.style.setProperty('--c', c1);
  ov.style.setProperty('--c2', c2);
  const tag = tagOf(r);
  const hero = add(ov, 'gx-hero' + (r.max ? ' rb' : ''), `<img src="${art(r.id, 'banner-940')}" alt="${esc(c.name)}">
    <div class="gx-plate"><small>${c.en}</small><b>${esc(c.name)}</b><i>${ELEMENTS[c.el].en}</i></div>
    <span class="gx-stamp${/[^\x00-\x7F]/.test(tag) ? ' jp' : ''}">${esc(tag)}</span><i class="gx-hshine"></i>`);
  anim(ov, [{ opacity: 0 }, { opacity: 1 }], { d: 220 });
  await anim(hero, [{ scale: 1.35, opacity: 0 }, { scale: 1, opacity: 1 }], { d: 560 });
  await R.wait(0);
  hero.classList.add('on');
  sparkles(ov, many(30), r.max ? 'rb' : c2);
  add(ov, 'gx-hint', t('gacha.tapNext'));
  await R.tapOr(ov, 4000);
  await anim(ov, [{ opacity: 1 }, { opacity: 0 }], { d: 220 });
  ov.remove();
}

function card(r) {
  if (r.type === 'char') {
    const c = byId(r.id);
    return `<div class="gx-card char ${c.el}"><img src="${art(c.id, 'face-256')}" alt=""><span class="tag">${esc(tagOf(r))}</span><span class="lab">${esc(c.name).replace(':', '<br>')}</span></div>`;
  }
  if (r.type === 'item') return `<div class="gx-card it ${r.k}"><img src="${itImg(r.k)}" alt=""><b>${t('gacha.it.' + r.k)}</b><i>×${r.n}</i></div>`;   // ★ 2026-12-21 育成のアイテム
  if (r.type === 'gem') return `<div class="gx-card gem"><img src="${GEM}" alt=""><b>${t('gacha.itemGem', { n: r.n })}</b></div>`;   // ★ 2026-12-02
  return `<div class="gx-card xeva"><i class="x-cur xeva"></i><b>${fmt(r.n)}</b></div>`;
}

/** 結果のまとめ（天井のチケット・ジェム・育成のアイテム・交換まであと何枚） */
function sumOf(results) {
  const tks = results.filter((r) => !r.pity);   // 天井のチケットは1回ひくごとに +1（キャラが出た回も・core/gacha.js の pull）。ショップの交換（pity）ではふえない
  const K = tks.length ? tkOf(tks[0]) : null;
  const left = K ? gacha.GRAND_DEBUT.pity - gacha.tickets(K.id) : 0;   // 交換に要る枚数は、どのガチャも同じ
  const gems = results.reduce((s, r) => s + (r.type === 'gem' ? r.n : r.ok === 'gem' ? r.over : 0), 0);   // ★ 2026-12-02 ジェムのまとめ
  const its = ['limup', ...gacha.ITEMS.map((x) => x.k)].filter((k, i, a) => a.indexOf(k) === i).map((k) => [k, results.reduce((s, r) => s + (r.k === k ? r.n : r.ok === k ? r.over : 0), 0)]).filter((x) => x[1]);   // アイテムのまとめ
  return K ? `<p class="gx-sum"><img class="tk" src="${K.img}" alt=""><b>${esc(t('gacha.sumTk', { name: K.name, n: tks.length }))}</b>${gems ? `<img src="${GEM}" alt=""><b>${t('gacha.sumGem', { n: gems })}</b>` : ''}${its.length ? `<span class="its">${its.map(([k, n]) => `<img src="${itImg(k, 128)}" alt="${t('cur.' + k)}"><b>+${n}</b>`).join('')}</span>` : ''}<small>${left <= 0 ? t('gacha.pityReady') : t('gacha.toPity', { n: left })}</small></p>` : '';
}

/** 結果の一覧。played＝カードの演出を最後まで見たとき（もうめくったので、ふわっと出すだけ） */
async function grid(host, results, okLabel, played, fit) {
  const box = add(host, 'gx-res', `<h2>${t('gacha.result')}</h2>
    <div class="gx-grid ${results.length === 1 ? 'one' : ''}">${results.map(card).join('')}</div>${sumOf(results)}
    <div class="gx-foot"><button type="button" class="x-btn primary" data-ok>${esc(okLabel || t('btn.ok'))}</button></div>`);
  const olds = [...host.children].filter((c) => c !== box && !c.classList.contains('p-stars'));   // 演出の台など（結果と入れかわりに消す）
  if (fit) {
    const g = box.querySelector('.gx-grid');
    box.classList.add('fit');
    g.style.cssText = `left:${fit.left}px;top:${fit.top}px;width:${fit.width}px;gap:${fit.gap}px`;
    // 横向きのスマホなど、まとめ・OK と重なるほど低い画面では、前の並べ方（まん中）にもどす
    const low = box.querySelector('.gx-sum') || box.querySelector('.gx-foot');
    if (g.getBoundingClientRect().bottom + 8 > low.getBoundingClientRect().top) { box.classList.remove('fit'); g.style.cssText = ''; }
  }
  const fast = short();
  if (played) {
    anim(box, [{ opacity: 0 }, { opacity: 1 }], { d: 260 });
    Promise.all(olds.map((c) => anim(c, [{ opacity: 1 }, { opacity: 0 }], { d: 260 }))).then(() => olds.forEach((c) => c.remove()));
  } else {
    olds.forEach((c) => c.remove());
    box.querySelectorAll('.gx-card').forEach((c, i) => anim(c, [{ opacity: 0, transform: 'perspective(500px) rotateY(90deg)' }, { opacity: 1, transform: 'none' }], { d: fast ? 120 : 380, delay: fast ? 0 : i * 70 }));
  }
  const ok = box.querySelector('[data-ok]');
  await new Promise((res) => ok.addEventListener('click', res, { once: true }));
}
