// XEVARION II — キャラ詳細の「性能」（★ 2026-12-18 ご提案「MagiBurst と MagiCadenza のそれぞれの性能をキャラ詳細からも見えるように」）
// ・数字と文は、ゲームの js/data.js をそのまま読む（ここには写さない＝ゲームで直せば、ここも変わる）。開いたときに読む
// ・いまの Lv と凸の数字。まだの子は Lv.1・凸なし
import { addWords, t } from '../core/i18n.js';
import * as chara from '../core/chara.js';
import * as level from '../core/level.js';
import { esc, fmt, loadCSS } from '../ui/dom.js';
import { appById } from './routes.js';

addWords({
  'kt.lb': 'リンクブースト・ROLE こみ',
  'kt.at': 'Lv.{lv}・スキル{s}・{n}凸 のとき', 'kt.at0': 'Lv.1・凸なし のとき', 'kt.hp': 'HP', 'kt.atk': '攻撃', 'kt.def': '防御', 'kt.spd': '時速', 'kt.spdC': '速さ', 'kt.crit': '会心',
  'kt.pw': '威力', 'kt.pwN': 'ふつうの相手に1回あたる数字。LINK SKILL と SUB LINK は、庭園では 1.5倍・蓬莱では半分', 'kt.ab': 'アビリティ', 'kt.link': 'LINK SKILL', 'kt.linkS': '味方が当たると出る', 'kt.subS': 'LINK SKILL といっしょに出る', 'kt.fb': 'FULL BURST', 'kt.fbS': '{n}ターンでたまる',
  'kt.sp': '必殺技', 'kt.spS': 'ノーツ {n}つ', 'kt.tech': '技', 'kt.role': '役わり', 'kt.trait': '特性', 'kt.ct': '待ち{n}', 'kt.any': 'いつでも',
  'kt.play': '{name} で遊ぶ', 'kt.none': 'このゲームの性能は、まだありません', 'kt.err': '読みこめませんでした。通信を確かめて、もう一度開いてください',
});

const GAMES = [['burst', 'MB'], ['cadenza', 'MC']];
let game = 'burst';
const got = new Map();
/** ゲームの data.js（window.MB・window.MC に表を置くだけのファイル）を1回だけ読む */
function data(id, g) {
  if (window[g]?.byId) return Promise.resolve(window[g]);
  if (!got.has(id)) got.set(id, new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = `apps/${id}/js/data.js?v=3`;
    s.onload = () => res(window[g]);
    s.onerror = () => { got.delete(id); s.remove(); rej(new Error('data')); };
    document.head.append(s);
  }));
  return got.get(id);
}

const stat = (v, label) => `<div><small>${label}</small><b>${v}</b></div>`;
const head = (a, b) => `<div class="ch-h">${a}${b ? `<em>${b}</em>` : ''}</div>`;
const KIND = { anti: 'アンチ', killer: 'キラー', other: '' };

function burstHTML(MB, id, lv, awk, sl) {
  const c = MB.byId(id);
  if (!c) return '';
  const s = MB.stats(id, lv, awk), T = MB.TYPE[c.type], pow = (sk) => (sk.pw ? `<p class="kt-pw">${t('kt.pw')} ${MB.powText(sk, s.atk, MB.skMul(sl) * (sk === c.link || sk === c.sub ? MB.linkUp(id) : 1))}${(sk === c.link || sk === c.sub) && MB.linkUp(id) > 1 ? `<small>（${t('kt.lb')}）</small>` : ''}</p>` : ''), chip = (sk) => { const q = MB.linkEl(id, sk); return `<i class="kt-elc" style="background:${q.col}">${q.t}</i>`; };
  return `<p class="kt-ty"><b class="${c.type}">${T.en}</b>${esc(T.text)}</p><p class="kt-aim">${esc(c.aim)}</p>
    <div class="cd-card kt-st">${stat(fmt(s.hp), t('kt.hp'))}${stat(fmt(s.atk), t('kt.atk'))}${stat(MB.kmh(s.spd) + '<small>km</small>', t('kt.spd'))}</div>
    ${head('ROLE', '役わり')}<div class="cd-card kt-sk"><b>${MB.ROLE[c.role].en}</b><p>${esc(MB.ROLE[c.role].t)}</p></div>
    ${head(t('kt.ab'))}<ul class="kt-ab">${c.ab.map((k) => `<li class="${MB.AB[k].k}"><b>${esc(MB.AB[k].n)}</b>${KIND[MB.AB[k].k] ? `<small>${KIND[MB.AB[k].k]}</small>` : ''}<span>${esc(MB.abText(k, lv, sl))}</span></li>`).join('')}</ul>
    ${head(t('kt.link'), t('kt.linkS'))}<div class="cd-card kt-sk"><b>${MB.linkSvg(id)}${esc(c.link.n)}</b>${pow(c.link)}<p>${esc(MB.skText(c.link, lv, sl))}</p>${chip(c.link)}</div>
    ${head('SUB LINK', t('kt.subS'))}<div class="cd-card kt-sk"><b>${esc(c.sub.n)}</b>${pow(c.sub)}<p>${esc(MB.skText(c.sub, lv, sl))}</p>${chip(c.sub)}</div>
    ${head(t('kt.fb'), t('kt.fbS', { n: c.fb.turn }))}<div class="cd-card kt-sk big"><b>${esc(c.fb.n)}</b>${pow(c.fb)}<p>${esc(MB.skText(c.fb, lv, sl))}</p></div><p class="ch-note">${t('kt.pw')}＝${t('kt.pwN')}</p>`;
}

function cadenzaHTML(MC, id, lv, awk, sl) {
  const c = MC.skilled(id, sl);
  if (!c) return '';
  const s = MC.stats(id, lv, awk), T = MC.TYPE[c.type], R = MC.ROLE[c.role];
  const notes = MC.needList(c).map((k) => `<i style="--n:${MC.NOTE[k].col}"></i>`).join('');
  return `<p class="kt-ty"><b class="${c.type}">${T.en}</b>${esc(T.note.split('：')[1] || T.ja)}</p>
    <div class="cd-card kt-st five">${stat(fmt(s.hp), t('kt.hp'))}${stat(fmt(s.atk), t('kt.atk'))}${stat(fmt(s.def), t('kt.def'))}${stat(s.spd, t('kt.spdC'))}${stat(s.crit + '%', t('kt.crit'))}</div>
    ${head(t('kt.sp'), t('kt.spS', { n: MC.needTotal(c) }))}<div class="cd-card kt-sk big"><b>${esc(c.skill.name)}<span class="kt-nt">${notes}</span></b><p>${esc(c.skill.text)}</p></div>
    ${head(t('kt.tech'))}<ul class="kt-ab">${c.techs.map((x) => { const K = MC.TECH[x.t]; return `<li style="--k:${MC.NOTE[K.note].col}"><b>${esc(K.ja)}</b><small>${x.ct ? t('kt.ct', { n: x.ct }) : t('kt.any')}</small><span>${esc(x.text)}</span></li>`; }).join('')}</ul>
    ${head(t('kt.role'), R.en)}<div class="cd-card kt-sk"><b>${esc(R.ja)}</b><p>${esc(R.pass)}</p></div>
    ${head(t('kt.trait'))}<ul class="kt-tr">${c.traits.map((x) => `<li>${esc(x.text)}</li>`).join('')}</ul>`;
}

/** 箱 el に、キャラ id の性能を出す（alive()＝まだこの画面を見ているか） */
export async function paintKit(el, id, go, alive) {
  await loadCSS('portal/kit.css');
  if (!alive()) return;
  const draw = async () => {
    const own = chara.owned(id), lv = own ? level.get(id).lv : 1, awk = own ? chara.awk(id) : 0, sl = own ? level.skill(id) : 1;
    let body = '';
    const [, g] = GAMES.find((x) => x[0] === game);
    try { const D = await data(game, g); body = (game === 'burst' ? burstHTML : cadenzaHTML)(D, id, lv, awk, sl) || `<p class="ch-note">${t('kt.none')}</p>`; } catch (e) { body = `<p class="ch-note">${t('kt.err')}</p>`; }
    if (!alive()) return;
    const a = appById(game);
    el.innerHTML = `<div class="cd-sec kt">
      <div class="kt-sw" role="tablist">${GAMES.map(([k]) => { const x = appById(k); return `<button type="button" role="tab" aria-selected="${k === game}" class="${k === game ? 'on' : ''}" data-g="${k}"><img src="assets/apps/${k}-96.webp" alt="">${esc(x.name)}</button>`; }).join('')}</div>
      <p class="kt-at">${own ? t('kt.at', { lv, n: awk, s: sl }) : t('kt.at0')}</p>
      ${body}
      <button type="button" class="x-btn secondary block kt-go" data-play>${t('kt.play', { name: esc(a.name) })}</button></div>`;
    el.querySelectorAll('[data-g]').forEach((b) => b.addEventListener('click', () => { if (game === b.dataset.g) return; game = b.dataset.g; draw(); }));
    el.querySelector('[data-play]').addEventListener('click', () => go('app/' + game));
  };
  await draw();
}
