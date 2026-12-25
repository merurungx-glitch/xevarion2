// XEVARION II — ID カードに描く数（プロフィール＝portal/profile.js と、MagiLink で友だちに見せるカード＝portal/link-api.js の両方で使う）
import * as account from '../core/account.js';
import * as chara from '../core/chara.js';
import * as vet from '../core/veteran.js';
import * as A from '../core/achieve.js';
import { fmt } from '../ui/dom.js';

/** いまの数から、portal/idcard.js の draw() に渡す形を作る */
export async function cardData() {
  const S = A.stats();
  const u = account.current();
  const p = chara.partner();
  const ic = chara.iconChar();
  const tt = A.current();
  const joined = await A.joinedAt();
  return {
    name: account.profile().name,
    id: u ? u.id : '',
    vet: !!vet.mark(),
    title: tt && { name: tt.name, r: tt.r },
    rank: A.rank(),
    partner: p && { id: p.id, name: p.name, el: p.el },
    icon: ic && { id: ic.id, max: chara.isMax(ic.id) },
    joined: A.dateStr(joined),
    login: S.login,
    chars: [S.meet, S.charsAll],
    ach: [A.gotCount(), A.TOTAL],
    recs: [
      { app: 'lex', label: 'MagiLex', value: fmt(S.lexQ) + '問' },
      { app: 'burst', label: 'MagiBurst II', value: '★ ' + fmt(S.burstS) },   // ★ 2026-12-26 ご指定：MagiYacht の最高点 → 集めた星
      { app: 'derby', label: 'MagiDerby 的中', value: fmt(S.derbyHit) + '枚' },
    ],
    coll: chara.list().map((c) => ({ id: c.id, own: chara.owned(c.id), max: chara.isMax(c.id) })),
  };
}

const s = (x, n) => (typeof x === 'string' ? x.slice(0, n) : '');
const num = (x) => (Number.isFinite(x) ? Math.max(0, Math.min(1e9, Math.floor(x))) : 0);
const two = (a) => (Array.isArray(a) ? [num(a[0]), num(a[1])] : [0, 0]);
/** ★ 人から届いたカードの中身を、描いてよい形だけにする（知らないキャラ・アプリ・長すぎる文字は捨てる）。名前と ID は、本人しか書けない pf のほうを使う */
export function safeCard(d, who) {
  d = d && typeof d === 'object' ? d : {};
  const ch = (c) => (c && chara.byId(c.id) ? chara.byId(c.id) : null);
  const p = ch(d.partner), ic = ch(d.icon);
  const rk = A.RANKS.find((r) => r.id === d.rank?.id) || A.RANKS[0];
  return {
    name: who.real || who.id, id: who.id, vet: d.vet === true,
    title: d.title && s(d.title.name, 24) ? { name: s(d.title.name, 24), r: /^[bsgrhve]$/.test(d.title.r) ? d.title.r : 'b' } : null,
    rank: rk, partner: p && { id: p.id, name: p.name, el: p.el }, icon: ic && { id: ic.id, max: d.icon.max === true },
    joined: /^[\d.\/-]{4,12}$/.test(d.joined) ? d.joined : '—', login: num(d.login), chars: two(d.chars), ach: two(d.ach),
    recs: (Array.isArray(d.recs) ? d.recs : []).filter((r) => r && ['lex', 'burst', 'yacht', 'derby'].includes(r.app)).slice(0, 3).map((r) => ({ app: r.app, label: s(r.label, 20), value: s(r.value, 14) })),
    coll: (Array.isArray(d.coll) ? d.coll : []).filter(ch).slice(0, 40).map((c) => ({ id: c.id, own: c.own === true, max: c.max === true })),
  };
}
