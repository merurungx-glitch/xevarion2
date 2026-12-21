// XEVARION II — たきな・千尋・愛菜（クリスマス）・結月（クリスマス）・結月の LIVE β の橋（★ 2026-12-22 ご指定「完凸 LD の LIVE β を反映」）
// ・エンジンは live-sport-engine.js・live-festive-engine.js・live-yuduki-engine.js（tools/build_live.py が作る）・橋の中身は live-rich.js
// ・仕草：おかえり・ほほえみ・ウインク・海風（冬の風）・照れる（押すたびに順に）。セリフは、いただいたもの
import { makeCreate } from './live-rich.js';

const ORDER = ['laugh', 'wink', 'breeze', 'shy'];
// 子 → [部品, 1人目か, 顔のまん中（元の絵の座標・目線の起点）, 仕草5つのセリフ]
const WHO = {
  takina: ['sport', true, [418, 200], ['おかえり。走る準備、できた？', 'ふふっ。いいペースだね。', '最後の坂、勝負しよっか。', 'あ、海風。少しだけ休んでいこう。', '……そんなに褒められると、照れるよ。']],
  chihiro: ['sport', false, [481, 177], ['おかえり。一緒に歩こう。', 'ふふっ。今日はよく笑うね。', '二人だけの秘密だよ。', '風が気持ちいいね。海まで行こうか。', '……私も、会えてうれしいよ。']],
  'mana-xmas': ['festive', true, [454, 165], ['おかえり。メリークリスマス！', 'ふふっ。ケーキ、焼いたんだ。', 'プレゼントは……まだ秘密。', 'あ、雪！　ほら、手のひらに乗ったよ。', '……そんなに見たら、照れるでしょ。']],
  'yuduki-xmas': ['festive', false, [574, 249], ['おかえり。……遅かったね。', 'ふふ。あんた、髪に雪がついてる。', '今日だけ、特別だからね。', '風、冷たいね。もう少し、そばに来て。', '……似合う？　そっか。ありがと。']],
  yuduki: ['yuduki', true, [489, 192], ['……おかえり。待ってたよ。', 'ふふっ。今の顔、もう一回見せて。', '今のは、二人だけの秘密ね。', 'あ、海風。髪が、ほどけちゃう。', '……そんなに、見つめないでよ。']],
};
const PART = { sport: () => import('./live-sport-engine.js'), festive: () => import('./live-festive-engine.js'), yuduki: () => import('./live-yuduki-engine.js') };

/** その子の部品だけを読んで、live.js が使う形（{ create }）にする */
export async function load(id) {
  const [part, first, face, lines] = WHO[id];
  const { engine } = await PART[part]();
  return { create: makeCreate(engine(first, lines), ORDER, face) };
}
