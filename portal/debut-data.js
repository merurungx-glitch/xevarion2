// XEVARION II — 新キャラの登場の演出（portal/debut.js）の台帳（★ 2026-12-30 ご依頼「新キャラを実装したときに、ホームに豪華な演出を」）
// ・from〜until のあいだに、はじめてホームを開いたとき、アカウントごとに1回だけ流れる。終わったあとは、メニューの「思い出」でいつでも見られる（memory-data.js）
// ・新しい子を足すとき：① DEBUTS の先頭に1つ書く ② `python -X utf8 tools/build_debut.py`（横長の絵 art/chara/<id>/wide.png から、演出に使う絵を作る）。ほかの画像は要らない
//   eye … 横長の絵の中の、両目のまん中（左・上からの割合）と、両目のあいだの長さ（絵の幅に対する割合）→ 目もとのカットインと、カメラの動きが決まる
//   face … 立ち絵（941×1672）の中の、顔のまん中（px）／copy … うたい文句／cry … カットインのひとこと／line … 登場のセリフ（{name}＝その子からの呼び方）
//   背景・粒・色は、属性（core/chara.js の el）で自動で変わる
import * as store from '../core/store.js';
import { serverNow } from '../core/clock.js';

const jst = (s) => Date.parse(s + ':00+09:00');
export const DEBUTS = [
  {
    id: 'plum27', from: jst('2027-01-01T00:00'), until: jst('2027-02-01T00:00'), gacha: 'plum-blossom', theme: 'petal',
    chars: [
      { id: 'takina', eye: [0.654, 0.335, 0.0857], face: [418, 200], copy: ['風より先に、', '会いにいく。'], cry: 'いきますっ！', line: '{name}の背中、すぐに追いついてみせますからっ！' },
      { id: 'chihiro', eye: [0.698, 0.199, 0.054], face: [481, 177], copy: ['あなたの毎日に、', '色をのせて。'], cry: 'そのまま、ね。', line: 'あなたの見ている景色を、となりで描かせてくれるかしら。' },
    ],
  },
];
export const byId = (id) => DEBUTS.find((d) => d.id === id) || null;
const key = (d) => 'debut:' + d.id;
/** ホームで流すもの（まだ見ていない・期間の中）。なければ null */
export const nextDebut = (now = serverNow()) => DEBUTS.find((d) => now >= d.from && now < d.until && !store.get('evGot')[key(d)]) || null;
export const markSeen = (d) => store.flag('evGot', key(d));

/** 縦の画面で使う絵（<id>-p.webp）は、横長の絵から高さの 0.8 倍の幅を、目が まん中に来るように切り出す（tools/build_debut.py と同じ決まり）→ その絵の中の目の場所 [x, y, 両目のあいだ]（割合） */
export const CROP = 0.8;
export function eyeIn(c, tall, ratio = 16 / 9) {
  if (!tall) return c.eye;
  const w = CROP / ratio, x0 = Math.max(0, Math.min(1 - w, c.eye[0] - w / 2));
  return [(c.eye[0] - x0) / w, c.eye[1], c.eye[2] / w];
}
