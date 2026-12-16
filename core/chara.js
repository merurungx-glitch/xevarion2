// XEVARION II — キャラの台帳と、持っている数（凸）・ホームに出す子（メイン・サブ）・アイコンの子
// キャラを足すとき：CHARS に1件（no＝図鑑の番号）＋ art/chara/<id>/ に絵 ＋ tools/build_assets.py の CHARS ＋ core/gacha.js のどれかのガチャの chars
//   ＋ portal/live-rigs.js（動かす骨組み・胸の位置は絵に円を重ねて確かめる）＋ LINES（セリフ）＋ MagiQuiz の司会（apps/quiz/js/quiz-host.js）
//   ＋ core/lines-data.js（あいさつ・季節・誕生日・なかよし度・手紙・応援）＋ core/bond.js の BIRTHDAY ＋ portal/empty.js ＋ portal/gacha.js の PROF ＋ 公式サイトの列（★ 2026-12-02 紗奈・結月で足した）
// ★ 2026-11-25 ご指定：完凸は 3凸（4人目）／凸で見た目は変えない（完凸の子はアイコンが光るだけ＝portal.css の .p-mx）
//   絵の使い分け：LD（全身・背景なし＝full-*）はホームのメインを動かすとき（とロビー・一部のゲーム）だけ。ほかは LD なしの絵（banner-*・face-*）
import * as store from './store.js';

store.define('copies', { kind: 'counter' }); // 出た回数（1人目＝0凸 … 4人目＝3凸＝完凸）
store.define('partner', { kind: 'lww', def: null }); // メイン（ホームのいちばん大きな板で動く子・MY PARTNER）
store.define('subs', { kind: 'lww', def: null });    // サブ2人 [id|null, id|null]（null＝おまかせ）★ 2026-11-25 ロビー設定
store.define('icon', { kind: 'lww', def: null });    // プロフィールのアイコンの子（null＝メイン）★ 2026-11-25 図鑑の「アイコンにする」
store.define('liveB', { kind: 'lww', def: null });   // ★ 2026-12-15 LIVE β（新しい動き）を使う：null／true＝使う・false＝使わない（ロビー設定）

export const ELEMENTS = {
  flare: { en: 'FLARE', ja: '火' },
  tide: { en: 'TIDE', ja: '水' },
  terra: { en: 'TERRA', ja: '木' },
  nova: { en: 'NOVA', ja: '光' },
  void: { en: 'VOID', ja: '闇' },
};

// 並びは図鑑の番号順（no）。★ 2026-11-25 ご指定：No.1 は美月
export const CHARS = [
  { no: 1, id: 'miduki', name: '美月', kana: 'みづき', en: 'MIDUKI', el: 'terra' },
  { no: 2, id: 'yuzuha', name: '柚葉', kana: 'ゆずは', en: 'YUZUHA', el: 'flare' },
  { no: 3, id: 'minase', name: '水瀬', kana: 'みなせ', en: 'MINASE', el: 'tide' },
  // ★ 2026-11-25 第7回：まだ使っていなかった属性を1人ずつ（案B＝絵の色で決める形）
  { no: 4, id: 'sui', name: '翠', kana: 'すい', en: 'SUI', el: 'void' },
  { no: 5, id: 'mana', name: '愛菜', kana: 'まな', en: 'MANA', el: 'nova' },
  // ★ 2026-11-29 ご指定：HOLY NIGHT FEST（期間限定ガチャ・core/gacha.js）の「別仕様」の2人。もとの子とは別のキャラ（凸・ロビー・アイコンも別）
  //   属性はもとの子と変える（美月＝TERRA → NOVA〔聖なる夜の光・星の髪かざり〕／愛菜＝NOVA → FLARE〔赤いリボン〕）
  //   base＝もとの子・ver＝衣装の名前・alias＝検索の言葉
  { no: 6, id: 'miduki-xmas', name: '美月:Christmas', kana: 'みづき', en: 'MIDUKI', el: 'nova', base: 'miduki', ver: 'Christmas', alias: 'クリスマス' },
  { no: 7, id: 'mana-xmas', name: '愛菜:Christmas', kana: 'まな', en: 'MANA', el: 'flare', base: 'mana', ver: 'Christmas', alias: 'クリスマス' },
  // ★ 2026-12-02 ご指定：GRAND DEBUT GACHA に足した2人（Downloads の Sana.png・SanaLD.png／Yuduki.png・YudukiLD.png）
  //   ご回答：属性＝絵の色（紗奈＝ラベンダーの服で VOID・結月＝青い羽根と青みの銀髪で TIDE）・性格＝案B・誕生日 紗奈 10/10・結月 11/22
  { no: 8, id: 'sana', name: '紗奈', kana: 'さな', en: 'SANA', el: 'void' },
  { no: 9, id: 'yuduki', name: '結月', kana: 'ゆづき', en: 'YUDUKI', el: 'tide' },
  // ★ 2026-12-02 夜 ご指定：GRAND DEBUT に莉音（ご回答：TERRA・案C 明るいギャル・誕生日 7/24）
  { no: 10, id: 'rion', name: '莉音', kana: 'りおん', en: 'RION', el: 'terra' },
  // ★ 2026-12-17 ご指定：新キャラ 結月:Christmas（Downloads の Yuduki(Xmas)・HOLY NIGHT FEST に追加）。
  //   属性はもとの子（TIDE）と変える＝絵の色（ラベンダーがかった銀の髪・夜の雪）で VOID。性格と話し方・誕生日はもとの結月のまま
  { no: 11, id: 'yuduki-xmas', name: '結月:Christmas', kana: 'ゆづき', en: 'YUDUKI', el: 'void', base: 'yuduki', ver: 'Christmas', alias: 'クリスマス' },
];

/** 完凸に必要な人数（4人目で完凸＝3凸）。★ 2026-11-25 ご指定で 4凸→3凸（前に5人目まで出ていた子も完凸のまま） */
export const MAX_COPIES = 4;
export const MAX_AWK = MAX_COPIES - 1;

export const byId = (id) => CHARS.find((c) => c.id === id) || null;
export const copies = (id) => Math.max(0, store.get('copies')[id] || 0);
export const owned = (id) => copies(id) > 0;
/** 凸の数（0〜3） */
export const awk = (id) => Math.min(MAX_AWK, Math.max(0, copies(id) - 1));
export const isMax = (id) => copies(id) >= MAX_COPIES;
/** 絵の場所：kind = full-1024 / full-512（LD＝動かすときだけ）／ banner-940 / banner-470 / face-256 / face-96（LD なし＝ふだんはこちら） */
export const art = (id, kind) => `assets/chara/${id}/${kind}.webp`;

/** メイン（パートナー）。選んでいなければ、持っている子のうち番号のいちばん若い子 */
export function partner() {
  const p = store.get('partner');
  if (p && owned(p)) return byId(p);
  return CHARS.find((c) => owned(c.id)) || null;
}
/** メインにする。その子がサブにいたら、そのサブの枠には前のメインが入る（入れかえ） */
export function setPartner(id) {
  if (!owned(id)) return;
  const old = partner()?.id;
  const s = subsChosen();
  const k = s.indexOf(id);
  if (k >= 0) { s[k] = old && old !== id ? old : null; store.set('subs', s); }
  store.set('partner', id);
}

/** サブに選んだ子（[サブ1, サブ2]・null＝おまかせ）。持っていない子・メインと同じ子は null にして返す */
export function subsChosen() {
  const v = store.get('subs');
  const main = partner()?.id;
  const a = Array.isArray(v) ? [v[0] || null, v[1] || null] : [null, null];
  return a.map((id, i) => (id && owned(id) && id !== main && a.indexOf(id) === i ? id : null));
}
/** サブ（slot 0 か 1）に id を入れる（null＝おまかせ）。メインを選んだら入れかえ（前のサブがメインに）・もう一方のサブと同じなら入れかえ */
export function setSub(slot, id) {
  if (slot !== 0 && slot !== 1) return false;
  if (id && !owned(id)) return false;
  const s = subsChosen();
  const main = partner()?.id;
  if (id && id === main) {
    if (!s[slot]) return false;                 // メインの代わりがいない（おまかせの枠）ときは入れかえない
    store.set('partner', s[slot]);
  }
  const o = 1 - slot;
  if (id && s[o] === id) s[o] = s[slot];
  s[slot] = id || null;
  store.set('subs', s);
  return true;
}

/** アイコンの子（選んでいなければメイン） */
export function iconChar() {
  const v = store.get('icon');
  return (v && owned(v) && byId(v)) || partner();
}
export function setIcon(id) {
  if (owned(id)) store.set('icon', id);
}

// ★ 2026-12-15 ご指定：LIVE β（新しい動き）は完凸の子だけ・ロビー設定で ON／OFF。LIVE β がある子には図鑑で札
export const LIVE_BETA = new Set(['miduki', 'miduki-xmas']);
// ★ 2026-12-17 ご指定「今回変更した3体のキャラの画像は未完成版であることを表記」：絵がまだ仕上がっていない子（図鑑・キャラの画面・ホーム・ロビー・ガチャに「未完成版」の札）。
//   仕上がった絵に入れかえたら、ここから外す
export const ART_WIP = new Set(['yuzuha', 'mana-xmas', 'yuduki-xmas']);
export const WIP_LABEL = '試用版';   // ★ 12-17 ご指定「未完成版ではなく、試用版の表記に」
export const liveBetaOn = () => store.get('liveB') !== false;
export const setLiveBeta = (on) => store.set('liveB', !!on);
/** この子をいま LIVE β で動かす？（LIVE β がある・完凸・設定が ON） */
export const liveBetaOk = (id) => LIVE_BETA.has(id) && isMax(id) && liveBetaOn();

export const onChange = (fn) => {
  const offs = ['copies', 'partner', 'subs', 'icon', 'liveB'].map((k) => store.on(k, fn));
  return () => offs.forEach((f) => f());
};

// ★ 2026-11-25 第7回で決めた性格と話し方（docs/decisions.md）。0凸で2つ・凸が進むと1つずつ増え、完凸（3凸）で全部（最後の1つは完凸のセリフ）
//   柚葉＝すねやすいダウナー系・本当は甘えたがり（あたし・きみ・「……むぅ」「〜だし」「かまってよ」）★ 2026-12-17 ご回答「絵に合わせて直す」：新しい絵（すねた顔・黒いパーカー・毛先の青）に合わせて・前は元気いっぱいのムードメーカー
//   水瀬＝おっとりした照れ屋（わたし・あなた・「〜ね」「……」）
//   美月＝落ち着いた大人のお姉さん・少しからかう（わたし・きみ・「〜かな」「ふふ」）
//   翠＝好奇心いっぱいの夏のお嬢さま（わたし・あなた・ていねい語）
//   愛菜＝面倒見のいいしっかり者・料理が得意・心配性（わたし・きみ・「〜でしょ」「もう」）
//   ★ 2026-12-02 案B：紗奈＝クールで落ちついた聞き上手・ときどき天然（わたし・きみ・「〜だね」「ふーん」）
//                    結月＝すなおになれないツンデレ（わたし・あんた・「べつに」「〜なんだから」）
//   ★ 2026-12-02 夜 案C：莉音＝ノリがよくてポジティブな明るいギャル・ジム通いが日課（うち・キミ・「〜じゃん」「マジ？」）
const LINES = {
  yuzuha: ['おかえり。……おそいんだけど。', '……つつかないで。むぅ。……もう一回なら、いいけど。', 'ガチャ？ ……いいよ。あたしの勘、けっこう当たるし。', 'このパーカー、ぶかぶかで落ちつくの。……きみも着てみる？', 'ゲームは勝つまでやる。……負けたら、すねるからね。', 'ずっといっしょにいてくれて、ありがと。……ね、もうちょっとだけ、くっついてていい？'],
  minase: ['おかえりなさい。……海の音、聞こえる？', 'ひゃっ……！ び、びっくりした……。', 'ゆっくりしていってね。……わたしも、となりにいるから。', 'このはおり、風が通って気持ちいいの。……似合ってる、かな。', '言葉にするのは、ちょっと苦手。……でも、あなたのことは、ちゃんと見てるよ。', 'あなたといると、時間がゆっくりになるの。……ずっと、このままがいいな。'],
  miduki: ['おかえり。待ってたよ。', 'ふふ、くすぐったいな。……もう一回？', '今日はどのアプリにしようかな。……きみが決めていいよ。', 'お花の世話って、けっこう好きなんだ。きみも水やり、手伝ってくれる？', 'たよりにしてくれるのはうれしいな。……たまには、わたしにも甘えさせてね。', 'ここまで来てくれたきみに、いちばんの笑顔をあげる。'],
  sui: ['ごきげんよう。今日はどこへ連れていってくれますか？', 'まあ……！ 帽子が飛んでしまいそうです。', '潮風が気持ちいいですね。ここ、わたしのお気に入りなんです。', 'ガチャ、というものですか？ ……ふふ、少しだけ、わくわくします。', '知らないことばかりですけれど、あなたといっしょなら、こわくありません。', 'あなたと見た景色は、ぜんぶ宝物です。'],
  mana: ['おかえり。ごはん、ちゃんと食べた？', 'もう、くすぐったいってば。', '無理してない？ 休むのも大事なんだからね。', '今日はなに作ろうかな。……リクエスト、ある？', 'え、わたしのこと、ほめてくれるの？ ……もう、照れるでしょ。', 'きみが笑ってると、わたしもうれしいな。……これからも、そばにいさせてね。'],
  // ★ 2026-11-29 HOLY NIGHT FEST の2人（性格と話し方はもとの子のまま・クリスマスの話）
  'miduki-xmas': ['メリークリスマス。……ふふ、この服、似合ってるかな？', 'くすぐったいよ。……サンタさんに言いつけちゃおうかな。', '外は雪だって。今夜は、あったかくして過ごそうね。', 'プレゼント、なにがいいかな。……きみが選んでくれたものなら、なんでもうれしいよ。', 'ツリーのてっぺんの星、いっしょに飾ろうか。……背伸びするきみを見てるのも、悪くないかな。', '聖なる夜に、きみのとなりにいられる。……それがいちばんのプレゼントだよ。'],
  sana: ['おかえり。……ふーん、今日はちょっと楽しそうだね。', 'つついた？ ……くすぐったいよ。ふふ。', '屋上、風が気持ちいいんだ。いっしょに空、見る？', 'きみの話、もっと聞かせてよ。……あ、ごめん。いま何の話だっけ。', 'この赤いピアス、けっこう気に入ってるんだ。……似合ってる、かな。', '静かなのが好きだったけど、きみの声なら、ずっと聞いていられるね。'],
  yuduki: ['べつに、待ってたわけじゃないんだから。……おかえり。', 'ちょ、ちょっと！ 勝手にさわらないでよ。……もう。', 'この羽根の髪かざり？ ……あんたが「似合う」って言うなら、つけてあげてもいいけど。', 'セーターがぶかぶかなのは……べつに、あったかいからなんだから。', 'あんたといると、調子くるうのよ。……いやじゃ、ないけど。', '……ありがと。ずっと言えなかったけど、あんたがいてくれて、よかった。'],
  rion: ['おかえり〜！ キミのこと待ってたんだけど！ 今日なにする？', 'ちょ、つっつくのナシ〜！ ……ま、キミならいっか。', 'いまジム帰り！ 汗かくのって、マジ気持ちいいじゃん？', 'このネイル、新色なんだ〜。キミ的にどう？ かわいくない？', 'うち、落ちこむのとか苦手なんだよね。だからキミも笑っててよ。', 'キミといると、テンション上がりっぱなし。……これ、ナイショね？'],
  // ★ 2026-12-17 結月:Christmas（ツンデレのまま・クリスマスの話）
  'yuduki-xmas': ['……メリークリスマス。べつに、あんたに見せるために着たんじゃないんだから。', 'ちょっと！ 帽子がずれるでしょ。……もう。', 'ソファ、あったかいわよ。……となり、あいてるけど。', 'プレゼント？ ……用意してないわけ、ないじゃない。あとで渡すんだから。', '雪、きれいね。……あんたと見てるから、かも。……い、いまのなし！', '来年のクリスマスも、あんたといたい。……すなおに言うの、今日だけなんだからね。'],
  'mana-xmas': ['メリークリスマス。……ちょっと、そんなにじっと見ないでよ。', 'もう、リボンがほどけちゃうでしょ。', 'ケーキ焼いたの。……ちゃんと残さず食べてくれるよね？', '寒いんだから、薄着で出歩いちゃだめだからね。……わたしは、いいの。', 'プレゼントは……わたし、なんて。……もう、笑わないでよ。', 'きみと過ごすクリスマス、ずっと楽しみにしてたんだ。……来年も、そのつぎも、いっしょにいてね。'],
};
/** いま話せる会話（0凸で2つ・1凸ごとに1つ増える・完凸で全部） */
export function lines(id) {
  const L = LINES[id] || [];
  return isMax(id) ? L.slice() : L.slice(0, Math.min(L.length, 2 + awk(id)));
}
export function randomLine(id) {
  const L = lines(id);
  return L[Math.floor(Math.random() * L.length)] || '';
}
