// XEVYNAR — できることの一覧（★ 2026-12-31）。
// 新しいことを足すとき：ここに1行足して、load() で読むファイルに次の2つを書くだけ
//   card(el)     入口の画面の札の中身を描く（el＝空の箱。いまのようすを短く。押したら open を呼ぶ）
//   open(param)  その画面をひらく（param＝#/app/xevynar/<id>/… の「…」の並び）
export const FEATURES = [
  { id: 'keiba', nm: '競馬予想', lead: '重賞で勝つ馬を、これまでのレースの記録から予想します。', art: 'img/keiba.webp', load: () => import('../keiba/keiba.js') },
];
