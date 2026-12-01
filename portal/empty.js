// XEVARION II — 中身が空のとき：メインの子のひとこと（★ 2026-12-01 段階5・第7回 Q3「中身が空のときはキャラのひとこと」）
// ・emptyHTML(kind, note) → メインの子の顔＋吹き出し（その子の話し方）＋下に小さく説明。メインがいなければ説明だけ
// ・話し方は第7回で決めた性格（柚葉＝元気・水瀬＝おっとり照れ屋・美月＝大人のお姉さん・翠＝ていねいなお嬢さま・愛菜＝面倒見のいいしっかり者）
//   美月:Christmas・愛菜:Christmas はもとの子の話し方
import * as chara from '../core/chara.js';
import { esc } from '../ui/dom.js';

const LINES = {
  mail: {
    yuzuha: 'メール、いまは来てないみたい。届いたら一番に教えるね！',
    minase: '……メールは、まだみたい。届いたら……知らせるね。',
    miduki: 'メールはまだ空っぽかな。ふふ、届くのが楽しみだね。',
    sui: 'メールはまだ届いていないようです。楽しみに待ちましょう。',
    mana: 'メールはまだ来てないよ。来たら、ちゃんと受け取るのよ？',
  },
  news: {
    yuzuha: 'お知らせはまだないよ。新しいのが来たら、いっしょに見ようね！',
    minase: '新しいお知らせは……まだ、ないみたい。',
    miduki: 'いまは静かな時間かな。新しいお知らせを待とうか。',
    sui: 'お知らせはまだありません。続報が待ち遠しいですね。',
    mana: 'お知らせはまだないみたい。見落とさないように、わたしも見ておくね。',
  },
  none: {
    yuzuha: 'あれれ、見つからないよ？ ちがう言葉でさがしてみよっ！',
    minase: '……見つからない、みたい。条件を変えてみる？',
    miduki: 'うーん、見つからないかな。絞り込みを少しゆるめてみて。',
    sui: '見つかりませんでした。ほかの言葉でお探しになりますか？',
    mana: '見つからないね。もう、条件を変えてもう一回さがそ？',
  },
  log: {
    yuzuha: 'まだガチャの記録はないよ。最初の1回、どきどきするね！',
    minase: '記録は……まだ、ないみたい。',
    miduki: 'まだ記録はないかな。最初の出会い、楽しみにしてるね。',
    sui: 'まだ記録はありません。どなたに出会えるのでしょう。',
    mana: 'まだ何もひいてないでしょ？ 無理はしないでね。',
  },
  off: {
    yuzuha: 'うーん、電波が届かないみたい。つながったら、もう一回ためそっ！',
    minase: '……電波が、届かないみたい。少し待ってみよう？',
    miduki: '電波が届かないかな。つながるところで、もう一度ためしてみて。',
    sui: '通信ができないようです。電波のよいところで、もう一度お試しください。',
    mana: '電波がないみたい。もう、あわてないで。つながったらもう一回ね。',
  },
};

/** 空のときの見せ方（kind＝mail・news・none・log・off） */
export function emptyHTML(kind, note = '') {
  const p = chara.partner();
  const base = p ? p.base || p.id : '';
  const line = (LINES[kind] || {})[base];
  const t = note ? `<p class="x-empty-t">${esc(note)}</p>` : '';
  if (!p || !line) return t || '';
  return `<div class="x-empty" role="status"><img src="${chara.art(p.id, 'face-96')}" alt=""><div><small>${esc(p.name)}</small><p>${esc(line)}</p></div></div>${t}`;
}
