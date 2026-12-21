// XEVARION II — キャラ詳細の「育成」：スキルレベルと限界突破（★ 2026-12-21 ご指定）
// ・しくみと数字は core/level.js（SK_AT・SK_COST・SK_MUL・SHARDS）。レベルの欄は portal/chara.js
import { addWords, t } from '../core/i18n.js';
import * as chara from '../core/chara.js';
import * as level from '../core/level.js';
import * as wallet from '../core/wallet.js';
import { ico } from '../ui/icons.js';
import { esc, fmt } from '../ui/dom.js';
import { ask } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';

addWords({
  'sk.t': 'スキルレベル', 'sk.now': '技や回復の数字が {n}%', 'sk.max': 'スキルレベル最大です',
  'sk.need': 'Lv.{n} で上げられます', 'sk.have': '持っている数 {n}冊', 'sk.go': '{n}冊使って Sk.{s} に上げる', 'sk.short': 'スキルアップの書が あと {n}冊',
  'sk.done': 'スキルレベルが {n} になりました！', 'sk.note': 'アビリティの回復やバリア、LINK SKILL、FULL BURST（MagiBurst II）と、技・必殺技（MagiCadenza）に効きます。',
  'lb.t': '限界突破', 'lb.now': 'HP・攻撃などが ＋{n}%', 'lb.next': 'つぎは ＋{n}%', 'lb.max': '完凸です', 'lb.have': '持っている数 {n}個', 'lb.go': '1個使って {n}凸にする', 'lb.short': '限界突破の星がありません',
  'lb.sh': 'かけら {n} / {m}', 'lb.fuse': 'ショップで合成', 'lb.done': '{name} が {n}凸になりました！', 'lb.doneMax': '{name} が完凸しました！',
  'lb.askT': '凸を1つ上げますか？', 'lb.askB': '<b>{name}</b> を {a}凸 から <b>{b}</b> にします。<br>限界突破の星を1個使います。あとからもどせません。',
});

const pc = (s) => Math.round(level.SK_MUL[s - 1] * 100);

export function html(id) {
  const w = wallet.get(), sk = level.skill(id), nx = level.skillNext(id), lv = level.level(id);
  const pips = Array.from({ length: level.SK_MAX }, (_, i) => `<i class="${i < sk ? 'on' : ''}"><small>${i ? 'Lv' + level.SK_AT[i] : ''}</small></i>`).join('');
  const low = nx && lv < nx.at, btn = !nx ? t('sk.max') : low ? t('sk.need', { n: nx.at }) : nx.ok ? t('sk.go', { n: nx.cost, s: nx.sk }) : t('sk.short', { n: nx.cost - w.skup });
  const a = chara.awk(id), mx = chara.isMax(id), sh = Math.min(level.SHARDS, w.limsh), can = w.limsh >= level.SHARDS;
  return `<div class="cd-card cdg sk">
      <div class="cdg-h"><b>${t('sk.t')}</b><strong>${sk}<small>/${level.SK_MAX}</small></strong></div>
      <div class="cdg-pip" aria-hidden="true">${pips}</div>
      <p class="cdg-n">${t('sk.now', { n: pc(sk) })}${nx ? `${ico('next')}<b>${pc(nx.sk)}%</b>` : ''}</p>
      <div class="cdg-r"><img src="assets/ui/skup-128.webp" alt=""><span><b>${t('cur.skup')}</b><small>${t('sk.have', { n: fmt(w.skup) })}</small></span></div>
      <button type="button" class="x-btn ${nx && nx.ok ? 'primary' : 'secondary'} block" data-act="skUp"${nx && nx.ok ? '' : ' disabled'}>${btn}</button>
      <p class="ch-note">${t('sk.note')}</p>
    </div>
    <div class="cd-card cdg lb">
      <div class="cdg-h"><b>${t('lb.t')}</b><strong>${a}<small>/${chara.MAX_AWK}凸</small></strong></div>
      <p class="cdg-n">${t('lb.now', { n: a * 10 })}${mx ? '' : `${ico('next')}<b>＋${(a + 1) * 10}%</b>`}</p>
      <div class="cdg-r"><img src="assets/ui/limup-128.webp" alt=""><span><b>${t('cur.limup')}</b><small>${t('lb.have', { n: fmt(w.limup) })}</small></span></div>
      <div class="cdg-r"><img src="assets/ui/limsh-128.webp" alt=""><span><b>${t('lb.sh', { n: fmt(w.limsh), m: level.SHARDS })}</b><u class="cdg-sh">${Array.from({ length: level.SHARDS }, (_, i) => `<i class="${i < sh ? 'on' : ''}"></i>`).join('')}</u></span>
        <button type="button" class="x-btn ${can ? 'primary' : 'secondary'} small" data-act="lbFuse">${t('lb.fuse')}</button></div>
      <button type="button" class="x-btn ${!mx && w.limup ? 'primary' : 'secondary'} block" data-act="lbUp"${!mx && w.limup ? '' : ' disabled'}>${mx ? t('lb.max') : w.limup ? t('lb.go', { n: a + 1 }) : t('lb.short')}</button>
    </div>`;
}

/** 押したとき：skUp・lbFuse（ショップへ）・lbUp（paint＝描きなおす・pop(sel)＝その場所を光らせる） */
export const acts = (id, paint, pop, go) => ({
  skUp() {
    const n = level.skillUp(id);
    paint();
    if (!n) return;
    toast(t('sk.done', { n }));
    pop('.cdg.sk strong');
  },
  lbFuse: () => go('shop/fuse'),   // ★ 2026-12-21 ご指定：合成はショップだけ
  async lbUp() {
    const c = chara.byId(id), a = chara.awk(id), b = a + 1 >= chara.MAX_AWK ? '完凸' : `${a + 1}凸`;
    if (!(await ask({ title: t('lb.askT'), text: t('lb.askB', { name: esc(c.name), a, b }), ok: '凸を上げる' }))) return;
    const n = level.limitUp(id);
    paint();
    if (!n) return;
    toast(chara.isMax(id) ? t('lb.doneMax', { name: c.name }) : t('lb.done', { name: c.name, n }));
    pop('.cdg.lb strong');
  },
});
