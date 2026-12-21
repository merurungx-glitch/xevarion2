// XEVARION II — ログインボーナスの板（7日で1周・2026-11-24 第5回で決定）
// ・その日はじめてホームを開いたときに出る（受け取ると GET! のカード → お財布へ）。メニューからも見られる
// ・何日目か・中身は core/daily.js（休んでも次の日はつづきから）
import { t, addWords } from '../core/i18n.js';
import * as daily from '../core/daily.js';
import * as chara from '../core/chara.js';
import { ICON, cls, GROW } from '../core/wallet.js';
import { openSheet } from '../ui/sheet.js';
import { earnCard } from '../ui/earn.js';
import { esc, fmt } from '../ui/dom.js';

// この画面だけの言葉（起動で読む core/i18n.js には入れない＝開いたときに読む）
addWords({
  'logbo.day': '{n}日目',
  'logbo.gem': '×{n}',
  'logbo.ticket': '×{n}',
  'logbo.each': '各{n}',
  'logbo.recv': '受け取る',
  'logbo.from': '{name}からのログインボーナス',
  'logbo.note': '1日1回・7日で1周します。休んでも、次の日はつづきから。',
  'logbo.done': '今日のぶんは受け取りました。また明日！',
  'logbo.sub': 'ログインボーナス {n}日目',
});

const label = (k, n) => (k === 'xeva' ? fmt(n) : k === 'gem' ? t('logbo.gem', { n }) : t('logbo.ticket', { n }));

let autoDay = '';
let open = null;

/** 板を開く。auto＝ホームから自動で（受け取りずみ・この日にもう出した なら出さない）
 *  返す板の done は、閉じたとき（受け取ったなら GET! のカードが終わったとき）に終わる＝このあとにデベロッパーノートを出す（portal/home.js） */
export function openLogbo({ auto = false } = {}) {
  const s0 = daily.logbo();
  if (auto && (s0.claimed || autoDay === s0.today)) return null;
  if (open) return open;
  let finish;
  const done = new Promise((r) => (finish = r));
  autoDay = s0.today;
  const p = chara.partner();
  const tiles = daily.LOGBO.map((it, i) => {
    const [[k, n], two] = Object.entries(it).filter(([x]) => !GROW.includes(x));   // 7日目はチケットが2種類
    const st = i < s0.idx || (s0.claimed && i === s0.idx) ? 'got' : i === s0.idx ? 'now' : '';
    return `<div class="lg-d ${st}${i === 6 ? ' d7' : ''}"><small>${t('logbo.day', { n: i + 1 })}</small><span class="lg-im${two ? ' two' : ''}"><img class="${cls(k)}" src="${ICON[k]}" alt="${t('cur.' + k)}">${two ? `<img class="${cls(two[0])}" src="${ICON[two[0]]}" alt="${t('cur.' + two[0])}">` : ''}</span><b>${two ? t('logbo.each', { n }) : label(k, n)}</b><span class="lg-lv">${GROW.filter((x) => it[x]).map((x) => `<span><img src="${ICON[x]}" alt="${t('cur.' + x)}">×${it[x]}</span>`).join('')}</span></div>`;
  }).join('');
  const body = `<div class="lg">
      ${p ? `<div class="lg-p"><img src="${chara.art(p.id, 'face-96')}" alt=""><p>${esc(t('logbo.from', { name: p.name }))}</p></div>` : ''}
      <div class="lg-wk">${tiles}</div>
      <p class="lg-note">${s0.claimed ? t('logbo.done') : t('logbo.note')}</p>
    </div>`;
  open = openSheet({
    title: t('logbo.title'),
    body,
    actions: s0.claimed ? [] : [{ label: t('logbo.recv'), kind: 'primary', value: 'recv' }],
    onAction: async (a, api) => {
      api.el.querySelectorAll('.x-sheet-f button').forEach((b) => { b.disabled = true; });
      try {
        const got = await daily.claimLogbo();
        api.close('recv');
        if (got) await earnCard(got.items, { sub: t('logbo.sub', { n: got.idx + 1 }) });
      } finally { api.close('recv'); finish(); }
    },
  });
  open.done = done;
  open.closed.then((v) => { open = null; if (v !== 'recv') finish(); });
  return open;
}
