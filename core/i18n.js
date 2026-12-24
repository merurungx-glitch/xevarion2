// XEVARION II — 画面の言葉。使い方: t('home.lobby') / t('gacha.toPity', { n: 73 })
// ★ ここ（起動で読む）には、起動で読むファイルが使う言葉と、2つ以上の画面で使う言葉だけを置く。
//   1つの画面だけの言葉は、その画面のファイルの頭の addWords({...})＝開いたときに読む（2026-12-03・docs/decisions.md）

const ja = {
  'tab.home': 'ホーム', 'tab.apps': 'アプリ', 'tab.gacha': 'ガチャ', 'tab.chara': 'キャラ', 'tab.menu': 'メニュー', 'tab.shop': 'ショップ',
  'cur.xeva': 'XEVA', 'cur.gem': 'ジェム', 'cur.ticket': '限定ガチャチケット', 'cur.ticketS': '恒常ガチャチケット', 'cur.lvup': 'レベルアップクリスタル', 'cur.skup': 'スキルアップの書', 'cur.limup': '限界突破の星', 'cur.limsh': '限界突破のかけら', 'cur.dtk': '馬券チケット',
  'btn.cancel': 'やめる', 'btn.ok': 'OK', 'btn.back': 'もどる',
  'dev.bar': '手元の試験モード',
  'soon': '{name} は準備中です',
  'party.got': '賞金 +{n} XEVA が届きました（{apps}）',
  // アカウント（core/account.js）・表示名（auth.js・menu.js）
  'auth.name': '表示名', 'auth.nameHint': 'みんなに見える名前（1〜12文字）。あとで変えられます',
  'err.idFormat': 'ID は半角の英小文字・数字・_ で3〜16文字にしてください', 'err.idTaken': 'その ID はもう使われています', 'err.passShort': '合言葉は6文字以上にしてください', 'err.passMismatch': '合言葉が1回目と合いません',
  'err.nameLen': '表示名は1〜12文字にしてください', 'err.badLogin': 'ID か合言葉がちがいます', 'err.network': '通信できません。電波のよいところでもう一度ためしてください', 'err.notEnabled': 'サインインの方式がまだ有効になっていません（運営の設定待ち）',
  'err.tooMany': '何度も失敗したので、少し待ってからためしてください', 'err.unknown': 'うまくいきませんでした（{code}）', 'err.passOld': '今の合言葉がちがいます', 'err.passOldEmpty': '今の合言葉を入れてください',
  'err.passSame': '新しい合言葉が今と同じです',
  // いくつかの画面で使う見出しなど
  'news.title': 'お知らせ', 'news.empty': 'まだありません', 'news.new': 'NEW',
  'dn.title': 'デベロッパーノート',
  'pf.title': 'プロフィール',
  'vet.title': 'はじまり特典', 'vet.badge': '初代',
  'ml.title': 'メール', 'ml.homeN': '受け取れるもの {n}件', 'ml.homeNone': 'いまはありません',
  'ls.title': 'ロビー設定', 'ls.cant': 'メインの子は、サブにほかの子を選んでから入れかえてください',
  'logbo.title': 'ログインボーナス',
  'ms.title': 'ミッション',
  'menu.instGo': '入れ方',
  'wallet.exchangeLead': 'XEVA をジェムに両替します（200 XEVA → ジェム 1・ジェムから XEVA には戻せません）',
  // アプリのひとこと（home.js・apps.js が t('app.' + id)）
  'app.lex': '化学・物理・英語・国語の問題集','app.quiz': '見えない爆弾・早押しバトルほか', 'app.derby': '実際の GⅠ を XEVA で予想', 'app.shift': 'コマを押し出す対戦ボードゲーム', 'app.chain': '2〜5人の連鎖の陣取り',
  'app.gura': '1台を囲むパーティーゲーム', 'app.yacht': 'サイコロで役をそろえる', 'app.cadenza': 'キャラをはじいて戦う音楽RPG', 'app.burst': '引っぱってはじくアクションRPG', 'app.trial': '試用版', 'home.more': 'ほかのアプリ','app.ngx': 'NGX の公式サイト', 'app.ishida': 'ISHIDA Production の公式サイト',
  // ガチャ・図鑑・最初の10連で使うもの
  'gacha.toPity': '交換まで あと {n}枚', 'gacha.pityReady': 'ショップで好きな子と交換できます', 'gacha.short': 'ジェムが足りません（あと {n}）', 'gacha.new': 'NEW', 'gacha.awk': '{n}凸', 'gacha.max': '完凸',
  'gacha.over': 'ジェム +{n}', 'gacha.overS': '突破の星 +{n}',
  'chara.notOwned': '未所持', 'chara.lobby': 'ロビーで会う', 'chara.no': 'No.{n}', 'chara.awk': '{n}凸', 'chara.max': '完凸',
  // ロード画面のヒント（ui/loading.js・「見出し|本文」。数を変えたら loading.js の N も）
  'tip.1': '10連の10回目|10連の10回目は、キャラがとても出やすくなっています。',
  'tip.2': 'ゴールドチケット|期間限定ガチャを1回ひくごとに1枚。100枚で、期間限定のピックアップの子と交換できます。',
  'tip.3': 'シルバーチケット|GRAND DEBUT GACHA を1回ひくごとに1枚。100枚で、好きな子と交換できます。',
  'tip.4': 'ホームのショップ|チケットの交換・今日のガチャチケット・両替は、ホームの「ショップ」にまとまっています。',
  'tip.5': '完凸のかがやき|4人目をむかえると完凸。図鑑やアイコンの子が、金色に光ります。',
  'tip.6': 'なかよし度|ホームやロビーで話しかけたり、メインの子といっしょにアプリで遊んだりすると上がります。',
  'tip.7': 'XEVA とジェム|XEVA は 200 でジェム 1 に両替できます。ためた XEVA で、ガチャにちょうせん！',
  'tip.8': '今日のガチャチケット|ショップでは、限定と恒常のガチャチケットを1日1枚ずつ 800 XEVA で買えます。0時に入れかわります。',
  'tip.9': '電波がなくても|通信できるときに全部ダウンロードしておくので、オフラインでも遊べます。',
  'tip.10': '時間のあいさつ|朝・昼・夕方・夜で、ホームの子のあいさつが変わります。季節の日は特別なひとことも。',
  'tip.11': 'あなたの誕生日|メニューで誕生日を入れておくと、その日はメインの子がお祝いしてくれます。',
  'tip.12': '動作モード|メニューの設定で「省電力」にすると、電池のもちがよくなります。',
};

let dict = ja;

/** 画面のファイルが、その画面だけの言葉を足す（英語版を作るときは en も足せるようにする） */
export function addWords(words) {
  Object.assign(ja, words);
}

export function t(key, vars) {
  let s = dict[key] ?? ja[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`));
  return s;
}
