// XEVARION II — 画面の言葉（ぜんぶここに置く。英語版はあとで en を足す）
// 使い方: t('home.lobby') / t('gacha.toPity', { n: 73 })

const ja = {
  'app.name': 'XEVARION II',
  'tab.home': 'ホーム', 'tab.apps': 'アプリ', 'tab.gacha': 'ガチャ', 'tab.chara': 'キャラ', 'tab.menu': 'メニュー',
  'cur.xeva': 'XEVA', 'cur.gem': 'ジェム', 'cur.ticket': 'ガチャチケット',
  'btn.close': 'とじる', 'btn.cancel': 'やめる', 'btn.ok': 'OK', 'btn.back': 'もどる', 'btn.next': 'つぎへ',
  'dev.bar': '手元の試験モード',
  'soon': '{name} は準備中です',

  'title.tap': 'TAP TO START',
  'title.credit': 'NGX × ISHIDA PRODUCTION',
  'title.loading': '準備しています…',

  'auth.signin': 'サインイン', 'auth.signup': 'アカウントを作る',
  'auth.id': 'ID', 'auth.idHint': '半角の英小文字・数字・_（3〜16文字）。あとから変えられません',
  'auth.pass': '合言葉', 'auth.passHint': '6文字以上。人に教えないでください',
  'auth.pass2': '合言葉（もう一度）',
  'auth.name': '表示名', 'auth.nameHint': 'みんなに見える名前（1〜12文字）。あとで変えられます',
  'auth.go': 'サインイン', 'auth.create': 'アカウントを作る',
  'auth.forgot': '合言葉を忘れたときは運営に連絡してください（メールアドレスは使いません）。',
  'auth.toSignup': 'はじめての方は「アカウントを作る」から',
  'err.idFormat': 'ID は半角の英小文字・数字・_ で3〜16文字にしてください',
  'err.idTaken': 'その ID はもう使われています',
  'err.passShort': '合言葉は6文字以上にしてください',
  'err.passMismatch': '合言葉が1回目と合いません',
  'err.nameLen': '表示名は1〜12文字にしてください',
  'err.badLogin': 'ID か合言葉がちがいます',
  'err.network': '通信できません。電波のよいところでもう一度ためしてください',
  'err.notEnabled': 'サインインの方式がまだ有効になっていません（運営の設定待ち）',
  'err.tooMany': '何度も失敗したので、少し待ってからためしてください',
  'err.unknown': 'うまくいきませんでした（{code}）',

  'first.kick': 'WELCOME',
  'first.title': 'ようこそ XEVARION II へ',
  'first.gift': 'リリース記念として ガチャチケット10枚 をプレゼント！',
  'first.lead': '最初の10連では、キャラが1人かならず出ます。出た子があなたのパートナーになります。',
  'first.pull': '最初の10連をひく',
  'first.partner': '{name} があなたのパートナーになりました',
  'first.toHome': 'ホームへ',

  'home.apps': 'APPS', 'home.sites': '公式サイト',
  'home.lobby': 'ロビーへ',
  'home.partner': 'PARTNER', 'home.maxBanner': 'MAX BANNER',
  'home.noPartner': 'ガチャでパートナーを迎えよう',
  // 第6回の刷新（2026-11-24）：日本語が先
  'home.play': 'あそぶ', 'home.partnerJa': 'パートナー', 'home.notYet': '未所持', 'home.sitesSub': 'NGX・ISHIDA',   // ★ 2026-12-02 ご指定「まだ」→「未所持」
  'home.evOn': '開催中', 'home.evLimited': '期間限定', 'home.evSubFest': '{t} まで　{c}', 'home.evSub': '{n}人そろって登場・10回目はキャラが出やすい', 'home.evSubNew': '{names}が新しく参戦！', 'home.evNew': 'NEW', 'home.talk': '{name} と話す',

  // お知らせ（portal/news.js）・はじまり特典（portal/veteran.js・core/veteran.js）＝2026-11-24
  'news.title': 'お知らせ', 'news.tab.news': 'お知らせ', 'news.tab.update': '更新内容',
  'news.empty': 'まだありません', 'news.new': 'NEW',
  // デベロッパーノート（portal/devnotes.js）＝2026-11-25 第7回 DN1
  'dn.title': 'デベロッパーノート', 'dn.note': '開発チームからの手紙（版ごとに1通）', 'dn.ver': '版 {v}', 'dn.why': 'なぜ？',
  'dn.sign': 'これからも XEVARION II をよろしくお願いします。', 'dn.from': 'XEVARION II 開発チーム（NGX × ISHIDA Production）',
  'news.act.gacha': 'ガチャへ', 'news.act.missions': 'ミッションを見る', 'news.act.logbo': 'ログインボーナス', 'news.act.veteran': '受け取る', 'news.act.vetDone': '受け取りずみ', 'news.act.install': '入れ方を見る', 'news.act.mail': 'メールを見る', 'news.act.profile': 'ID カードを見る',
  // ★ 2026-11-30 段階3：なかよし度・誕生日
  'bond.bdChip': '今日は{name}の誕生日', 'bond.pbChip': 'あなたの誕生日', 'bond.myBd': 'あなたの誕生日',
  'bond.myBdNote': '入れておくと、その日にメインの子がお祝いしてくれます', 'bond.myBdIs': '{d}（その日にメインの子がお祝い・メールで 🎫5）', 'bond.myBdGo': '入れる',
  // ★ 2026-12-01 段階4：ID カード・称号と実績（プロフィール画面だけの言葉は portal/profile.js の T＝起動を軽く）
  'pf.title': 'プロフィール', 'pf.idRow': 'ID カード', 'pf.achRow': '称号と実績', 'pf.achRowNote': 'アプリをまたいだやりこみ。段に届くとごほうびと称号', 'pf.achRowReady': '受け取れる実績が {n} つあります',
  'vet.title': 'はじまり特典', 'vet.badge': '初代',
  'vet.lead': '初代 XEVARION のアカウントをお持ちの方へ。初代の表示名と4桁の PIN を確かめると、次のものをお渡しします。',
  'vet.markShort': '「初代」の印', 'vet.markNote': 'プロフィールに付く',
  'vet.once': '初代のアカウント1つにつき1回・XEVARION II のアカウント1つにつき1回です。',
  'vet.name': '初代の表示名', 'vet.pin': '4桁の PIN', 'vet.go': '確かめて受け取る', 'vet.busy': '確かめています…',
  'vet.note': '初代のアカウントは読むだけで、書きかえません。PIN は送らず、この端末の中で照らし合わせます。',
  'vet.done': '初代のアカウント「{name}」で受け取りました', 'vet.gotMark': 'プロフィールに「初代」の印が付きました',
  'vet.errName': '初代の表示名を入れてください', 'vet.errPin': 'PIN は4桁の数字です',
  'vet.already': 'このアカウントは、もう受け取っています',
  'vet.notfound': 'その表示名の初代のアカウントが見つかりません',
  'vet.nopin': 'その初代のアカウントには、4桁の PIN が決まっていません（初代で PIN を決めてから、もう一度ためしてください）',
  'vet.badpin': 'PIN がちがいます',
  'vet.taken': 'この初代のアカウントは、ほかの XEVARION II のアカウントで受け取りずみです',
  // メール（portal/mail.js・core/mail.js）・コード入力＝2026-11-24 段階2（管理画面 portal/admin.js の言葉は、運営だけが見るので admin.js の中）
  'ml.title': 'メール', 'ml.recv': '受け取る', 'ml.got': '受け取りずみ', 'ml.recvAll': 'まとめて受け取る（{n}）',
  'ml.empty': 'いまはメールはありません', 'ml.note': '受け取り期限を過ぎたメールは消えます。',
  'ml.left': 'あと{n}日', 'ml.leftH': 'あと{n}時間', 'ml.noLimit': '期限なし', 'ml.toYou': 'あなたへ',
  'ml.gone': '受け取れませんでした（受け取りずみか、期限が過ぎています）',
  'ml.homeN': '受け取れるもの {n}件', 'ml.homeNone': 'いまはありません',
  'code.title': 'コード入力', 'code.lead': '運営からお知らせしたコードを入れると、プレゼントを受け取れます（1つのアカウントで1回）。',
  'code.label': 'コード', 'code.go': '受け取る', 'code.busy': '確かめています…',
  'code.errFormat': 'コードは英字と数字の4〜16文字です', 'code.done': 'このコードは、もう受け取っています',
  'code.notfound': 'そのコードは見つかりません', 'code.expired': 'このコードは期限が過ぎています',

  'apps.title': 'APPS', 'apps.games': 'あそぶ', 'apps.sitesTitle': '公式サイト', 'apps.soon': '準備中', 'apps.play': 'あそぶ', 'apps.site': 'ひらく',
  'party.got': '賞金 +{n} XEVA が届きました（{apps}）',
  'upd.title': '新しい版があります', 'upd.body': '更新すると、最新の XEVARION II になります（数秒で終わります）。古い版のままだと、アプリや記録がうまく動かないことがあります。',
  'upd.go': '更新する', 'upd.later': 'あとで',
  // ★ 2026-12-01 更新のときに、アプリもまとめてダウンロード（portal/device.js）
  'upd.apps': 'アプリも{n}本まとめてダウンロード', 'upd.appsNote': '更新のあと裏で入れます。電波がなくても遊べます',
  'upd.appsSize': '更新のあと裏で入れます（あと {mb}）。電波がなくても遊べます', 'upd.appsIn': 'アプリはもう新しい版のまま入っています',
  'upd.dlBusy': 'アプリ{n}本をダウンロード中', 'upd.dlDone': 'アプリ{n}本が入りました（電波がなくても遊べます）', 'upd.dlFail': 'ダウンロードできなかったものがあります（押して、もう一度）',
  'app.lex': '化学の問題集', 'app.quiz': '見えない爆弾・早押しバトルほか', 'app.derby': '実際の GⅠ を XEVA で予想',
  'app.shift': 'コマを押し出す対戦ボードゲーム', 'app.chain': '2〜5人の連鎖の陣取り', 'app.gura': '1台を囲むパーティーゲーム',
  'app.yacht': 'サイコロで役をそろえる', 'app.ngx': 'NGX の公式サイト', 'app.ishida': 'ISHIDA Production の公式サイト',
  // MagiDerby の札（portal/derby-sign.js）
  'derby.sale': '発売中', 'derby.left': 'あと{t}', 'derby.res': '結果 {n}',
  'derby.rowSale': '{name} 発売中', 'derby.rowSoon': '{name} 締切間近・あと{t}', 'derby.rowRes': '結果 {n}枚・押して確認',

  'gacha.title': 'GACHA',
  'gacha.always': 'いつでも', 'gacha.limited': '期間限定', 'gacha.until': '{t} まで', 'gacha.list': 'ガチャの一覧', 'gacha.ended': '{name} は終了しました',
  'gacha.one': '1回ひく', 'gacha.ten': '10回ひく',
  'gacha.rates': '提供割合', 'gacha.pity': '天井で交換', 'gacha.log': 'ひいた記録',
  'gacha.orbit': 'オービット {n} / {max}', 'gacha.toPity': '天井まで あと {n}回', 'gacha.pityReady': '天井で好きな子と交換できます',
  // ★ 2026-11-30 第8回 案1 ショーケース：確率はピックアップの見出しと10回ひくの札に・天井は丸いメーター
  'gacha.puRate': '1人 {p}（10回目 {q}）', 'gacha.tenBadge': '10回目 キャラ{p}%', 'gacha.toPityLong': '天井まで あと{n}回・好きな子と交換',
  // ★ 2026-11-30 ピックアップの子（持っているか・絵を大きく）
  'gacha.pickup': 'ピックアップ', 'gacha.puOwn': '持っている・{n}凸', 'gacha.puHave': '持っている',
  'gacha.puMaxNote': '完凸しています（これから出ると、ジェムに変わります）。', 'gacha.puToMax': '完凸まで、あと{n}人。', 'gacha.puNotNote': 'まだ会っていません。このガチャで出会えます。', 'gacha.puDex': '図鑑で見る',
  'gacha.confirmT': '{n}回ひきますか？',
  'gacha.payTicket': 'ガチャチケット {n}枚', 'gacha.payGem': 'ジェム {n}',
  'gacha.short': 'ジェムが足りません（あと {n}）', 'gacha.toExchange': '両替する',
  'gacha.result': 'RESULT', 'gacha.new': 'NEW', 'gacha.awk': '{n}凸', 'gacha.max': '完凸', 'gacha.over': 'ジェム +{n}',
  'gacha.pickT': '天井で交換', 'gacha.pickLead': '好きなキャラを1人選んでください（オービット {n} を使います）',
  'gacha.maxed': '完凸ずみ',
  'gacha.logEmpty': 'まだひいていません',
  'gacha.ratesLead': '{n}人とも同じ確率です。10連の10回目はキャラの確率が上がります。', 'gacha.ratesFest': '期間限定のガチャです（{t} まで）。', 'gacha.newJoin': '{names}が参戦！',
  'gacha.itemXeva': '{n} XEVA', 'gacha.itemOrbit': 'オービット +1', 'gacha.missRow': 'キャラ以外（オービット＋1 だけ）', 'gacha.missRowGem': 'キャラ・ジェム以外（オービット＋1 だけ）', 'gacha.sumOrbit': 'オービット +{n}',
  'gacha.puPrev': 'ピックアップの前へ', 'gacha.puNext': 'ピックアップの次へ', 'gacha.gemRow': 'ジェム {n}個（＋オービット＋1）', 'gacha.itemGem': 'ジェム +{n}', 'gacha.sumGem': 'ジェム +{n}',   // ★ 2026-12-02
  'gacha.skip': 'スキップ ›',
  'gacha.tapNext': 'タップで次へ',

  'first.receive': '受け取る',
  'first.received': '受け取りました',
  'earn.release': 'リリース記念',
  'earn.veteran': 'はじまり特典',
  'earn.dev': '試験用',

  'tip.1': '完凸（4人目）すると、図鑑やアイコンのキャラが金色に光ります',
  'tip.2': 'オービットが100たまると、好きなキャラと交換できます',
  'tip.3': '設定の「動作モード」で、電池のもちをよくできます',
  'tip.4': 'XEVA は 200 でジェム 1 に両替できます',
  'tip.5': '10連の10回目は、キャラが出やすくなっています',

  'chara.title': 'CHARACTERS',
  'chara.notOwned': '未所持', 'chara.partner': 'パートナー',
  'chara.setPartner': 'メインにする', 'chara.festOver': '期間限定のガチャで出会える子です（いまは開催していません）', 'chara.lobby': 'ロビーで会う',
  // ★ 2026-11-25 図鑑（番号・検索・絞り込み・並び替え・アイコン・ロビー設定）＝初代の図鑑の II 版
  'chara.no': 'No.{n}', 'chara.search': 'キャラの名前で検索', 'chara.none': '見つかりませんでした',
  'chara.f.all': 'すべて', 'chara.f.own': '持っている', 'chara.f.not': 'まだ', 'chara.f.max': '完凸',
  'chara.s.no': '番号順', 'chara.s.name': '名前順', 'chara.s.awk': '凸の多い順', 'chara.s.label': '並び替え',
  'chara.count': '{n}人 / {all}人',
  // ★ 2026-11-30 絞り込みはボタン＋板に
  'chara.filter': '絞り込み・並び替え', 'chara.fOwn': '持っているか', 'chara.fEl': '属性', 'chara.fReset': 'リセット', 'chara.fShow': '{n}人を見る',
  'chara.icon': 'アイコンにする', 'chara.iconOn': 'アイコン', 'chara.iconNow': 'アイコンに設定中', 'chara.iconSet': '{name} をアイコンにしました',
  'chara.main': 'メイン', 'chara.sub': 'サブ{n}', 'chara.lobbySet': 'ロビー設定', 'chara.toSub': 'サブ{n}にする',
  'chara.mainSet': '{name} をホームのメインにしました', 'chara.subSet': '{name} をホームのサブ{n}にしました',
  'chara.lsNote': 'ホームに出す子（メインは動く・サブは右の2枚）',
  'chara.awk': '{n}凸', 'chara.max': '完凸', 'chara.toMax': '完凸まで あと {n}人',

  'lobby.tap': 'タップで話す', 'lobby.lock': 'まだ会っていない子です（ガチャで会えます）',
  // ロビー設定（portal/lobbyset.js）＝2026-11-25 ご指定
  'ls.title': 'ロビー設定', 'ls.lead': 'ホームに出すキャラを選べます。メインはいちばん大きな板で動き、サブは右の2枚に出ます。',
  'ls.main': 'メイン', 'ls.mainNote': 'MY PARTNER・ログボもこの子から', 'ls.sub': 'サブ{n}', 'ls.subNote': 'おまかせ＝新しい子・日替わり',
  'ls.auto': 'おまかせ', 'ls.cant': 'メインの子は、サブにほかの子を選んでから入れかえてください',

  'menu.title': 'MENU',
  'menu.account': 'アカウント', 'menu.signout': 'サインアウト', 'menu.signoutAsk': 'サインアウトしますか？ この端末に残ったデータは、次にサインインしたときに使われます。',
  'menu.wallet': 'お財布', 'menu.exchange': '両替・今日のチケット',
  'menu.daily': '毎日', 'menu.open': 'ひらく', 'menu.msNote': '今日の3つ・今週の3つ', 'menu.lbNote': '7日で1周（休んでもつづきから）',
  'menu.newsNote': 'お知らせ・更新内容', 'menu.newsCard': 'お知らせ・メール',
  'menu.code': 'コード入力', 'menu.codeNote': 'コードを入れてプレゼントを受け取る', 'menu.codeGo': '入れる',
  'menu.admin': '運営', 'menu.adminRow': '管理画面', 'menu.adminNote': 'お知らせ・メール・コード・合言葉の再設定',
  'menu.devAdmin': 'このアカウントを運営にする', 'menu.devAdminOff': '運営をやめる',
  'menu.vetNote': '初代 XEVARION のアカウントをお持ちの方へ', 'menu.vetDone': '初代のアカウント「{name}」', 'menu.vetGo': '受け取る', 'menu.vetSee': '見る',
  // ログインボーナス（portal/logbo.js）・ミッション（portal/missions.js）・ショップの今日のチケット（portal/wallet-sheet.js）＝2026-11-24 第5回
  'logbo.title': 'ログインボーナス', 'logbo.day': '{n}日目', 'logbo.gem': '×{n}', 'logbo.ticket': '×{n}', 'logbo.recv': '受け取る',
  'logbo.from': '{name}からのログインボーナス', 'logbo.note': '1日1回・7日で1周します。休んでも、次の日はつづきから。', 'logbo.done': '今日のぶんは受け取りました。また明日！',
  'logbo.sub': 'ログインボーナス {n}日目',
  'ms.title': 'ミッション', 'ms.today': '今日のミッション', 'ms.todayNote': '0:00 に入れかわる', 'ms.week': '今週のミッション', 'ms.weekNote': '月曜 0:00 に入れかわる',
  'ms.dailyAll': '今日の3つとも達成', 'ms.weeklyAll': '今週の3つとも達成', 'ms.recv': '受け取る', 'ms.got': '受け取りずみ', 'ms.recvAll': 'まとめて受け取る（{n}）',
  'ms.homeSub': '今日 {d}/{dn}・今週 {w}/{wn}',
  // ★ 2026-11-28 今週のミッションは1つずつには受け取るものがない（3つとも達成で 🎫1）→ 達成した行は「達成」の印・下の行で受け取る
  'ms.clear': '達成', 'ms.weekHint': '3つとも達成すると、下の「今週の3つとも達成」で受け取れます', 'ms.weekLeft': 'あと{n}つ',
  'shop.dt': '今日のガチャチケット', 'shop.dtNote': '1日1枚まで・0:00 に入れかわる', 'shop.dtBuy': '{n} XEVA', 'shop.dtDone': '今日は買いました', 'shop.dtOk': 'ガチャチケットを1枚買いました',
  'menu.settings': '設定',
  'menu.power': '動作モード', 'menu.power.auto': '自動', 'menu.power.high': '高画質', 'menu.power.balanced': 'バランス', 'menu.power.saver': '省電力',
  'menu.power.autoNote': 'いまは「{mode}」で動いています（{why}）',
  // ★ 2026-12-01 ご指定：自動以外の説明が同じだった → えらんでいるモードの説明を出す（ちがいは core/power.js の PROFILES ほか）
  'menu.power.note.auto': 'ふだんは「バランス」。端末の性能が低いとき・電池が 20% 以下で充電していないとき・動きがカクついたとき（5分だけ）は「省電力」に自動で切りかえます。',
  'menu.power.note.high': '高画質：いちばん豪華に。1秒60コマ・ガチャの光の粒をすべて出し、ホームのパートナーとロビーのキャラも動きます。電池は多めに使います。',
  'menu.power.note.balanced': 'バランス：1秒60コマのなめらかさと、パートナー・ロビーの動きはそのままに、ガチャの光の粒を半分にして電池を少し節約します。',
  'menu.power.note.saver': '省電力：1秒30コマに・演出を短く（ガチャはすぐ結果へ）・画面の切りかわりや光の輪をなくし、パートナーとロビーは止めた絵に。アプリの中も1秒30コマ・細かさを下げて、電池を長持ちさせます。',
  'menu.theme': '中身の色', 'menu.theme.auto': '自動', 'menu.theme.light': '明るい', 'menu.theme.dark': '暗い',
  'menu.shortFx': '演出を短くする', 'menu.shortFxNote': 'ガチャなどの演出を短い版にします',
  'menu.device': 'この端末の状態',
  'menu.fps': 'コマ数', 'menu.load': '起動の読み込み', 'menu.saved': '保存', 'menu.version': '版', 'menu.sync': '同期',
  'menu.sync.idle': '同期ずみ', 'menu.sync.busy': '同期中…', 'menu.sync.offline': '通信なし（あとで送ります）', 'menu.sync.local': '手元の試験モード',
  'menu.dev': '試験用（手元だけに出ます）', 'menu.devGive': 'XEVA +10,000・ジェム +100', 'menu.devReset': 'このアカウントの試験データを消す',
  'menu.devResetAsk': '手元の試験用のアカウントとデータを消します。本物のデータには影響しません。',
  // ★ 2026-11-28 メニューに足したもの：合言葉を変える・この端末（アプリとして入れる・更新とダウンロード）
  'menu.pass': '合言葉を変える', 'menu.passNote': '今の合言葉を入れてから変えます', 'menu.passGo': '変える',
  'menu.inst': 'アプリとして入れる', 'menu.instNote': 'ホーム画面のアイコンから、全画面で開けます', 'menu.instOn': 'アプリとして開いています', 'menu.instOnNote': 'ホーム画面から開いた XEVARION II です', 'menu.instGo': '入れ方',
  'menu.upd': '更新とダウンロード', 'menu.updNote': '版・新しい版の確認・オフラインで使えるもの', 'menu.updGo': '見る', 'menu.updReady': '新しい版があります',

  // 合言葉を変える（portal/menu.js の板・core/account.js の changePass）
  'pw.title': '合言葉を変える', 'pw.old': '今の合言葉', 'pw.new': '新しい合言葉', 'pw.new2': '新しい合言葉（もう一度）',
  'pw.lead': 'まず今の合言葉を入れてください。合っていれば、新しい合言葉に変わります。',
  'pw.note': 'ほかの端末やブラウザでは、次に開いたときに新しい合言葉でサインインし直すことがあります。パーティーの連携も新しい合言葉になります。',
  'pw.go': '変える', 'pw.done': '合言葉を変えました',
  'err.passOld': '今の合言葉がちがいます', 'err.passOldEmpty': '今の合言葉を入れてください', 'err.passSame': '新しい合言葉が今と同じです',

  // アプリとして入れる（portal/install.js）
  'ia.title': 'アプリとして入れる', 'ia.pill': 'アプリとして入れる', 'ia.free': '無料・ストア不要',
  'ia.lead': 'XEVARION II は、アプリとしてホーム画面に入れられます。',
  'ia.already': 'いま、アプリとして開いています',
  'ia.why1': 'ホーム画面のアイコンから、すぐ開ける', 'ia.why2': '画面いっぱいで遊べる', 'ia.why3': '一度ひらけば、電波がなくても起動できる',
  'ia.go': 'インストール', 'ia.goNote': '出てきた確認で「インストール」を押すと、ホーム画面（パソコンはアプリの一覧）に入ります。', 'ia.done': 'アプリとして入れました',
  'ia.ios1': '共有ボタンを押す', 'ia.ios1s': 'iPhone は画面の下・iPad は右上。見つからないときは「…」の中にあります',
  'ia.ios2': '「ホーム画面に追加」を押す', 'ia.ios2s': '見つからないときは、出てきた一覧を下へ動かします',
  'ia.ios3': '右上の「追加」を押す → ホーム画面に XEVARION II のアイコンができます',
  'ia.inApp': 'LINE などのアプリの中で開いているときは入れられません。右下（または右上）のメニューから「Safari で開く」を選んでから、次の手順へ。',
  'ia.notSafari': 'Safari で開くと、いちばん確実に入れられます。',
  'ia.inAppA': 'LINE などのアプリの中で開いているときは入れられません。メニューから「ブラウザで開く」を選んでから、次の手順へ。',
  'ia.and1': '右上のメニュー（︙）を押す', 'ia.and2': '「アプリをインストール」を押す', 'ia.and2s': '「ホーム画面に追加」と出ることもあります', 'ia.and3': '「インストール」を押す → ホーム画面にアイコンができます',
  'ia.pc1': 'アドレスバーの右の「インストール」のボタンを押す', 'ia.pc1s': 'Chrome・Edge。見つからないときは、メニューの「アプリをインストール」（Edge は「アプリ」の中）', 'ia.pc2': '「インストール」を押す → アプリの一覧から開けます',
  'ia.note': '入れたアプリでは、同じ ID と合言葉でサインインしてください。記録とお財布はアカウントに入っているので、そのまま続きから遊べます。',

  // 更新とダウンロード（portal/device.js）
  'dv.title': '更新とダウンロード',
  'dv.ver': '版', 'dv.here': 'この端末', 'dv.latest': 'いちばん新しい版', 'dv.checked': '{t} に確かめました', 'dv.check': '新しい版を確かめる', 'dv.checking': '確かめています…',
  'dv.st.latest': 'いちばん新しい版です', 'dv.st.waiting': '新しい版の準備ができました', 'dv.st.installing': '新しい版を受け取っています…', 'dv.st.offline': '通信できないので確かめられません',
  'dv.st.dev': '手元の試験モード（直したものがいつもそのまま出ます）', 'dv.st.none': 'このブラウザは、更新とオフラインのしくみ（Service Worker）が使えません',
  'dv.st.behind': '新しい版 {b} があります。もう少しで受け取ります', 'dv.go': '更新する',
  'dv.app': 'アプリとして', 'dv.appOn': 'ホーム画面から開いています', 'dv.appOff': 'ブラウザで開いています',
  'dv.dl': 'この端末に入っているもの', 'dv.dlNote': 'アプリは、はじめて開いたときに自動で入ります。先にダウンロードしておくと、電波のないところでも遊べます。',
  'dv.g.shell': '本体（ホーム・ガチャ・キャラなど）', 'dv.g.lazy': 'キャラの大きな絵・公式サイトなど',
  'dv.in': '入っています', 'dv.part': '{n}% 入っています', 'dv.notyet': 'まだ', 'dv.get': 'ダウンロード', 'dv.getting': 'ダウンロード中… {p}%', 'dv.all': 'すべてダウンロード（あと {mb}）', 'dv.allDone': 'すべて入っています',
  'dv.fail': 'ダウンロードできなかったものがあります。電波のよいところでもう一度ためしてください',
  'dv.use': '保存に使っている大きさ {u}（この端末で使える {q}）',
  'dv.devNote': '手元の試験モードでは、オフラインの保存を使いません（公開版で見られます）。',
  'dv.noCtl': 'もう一度ひらくと、この端末に入っているものを見られます（更新のしくみが動き始めたところです）',
  'wallet.title': 'お財布', 'wallet.exchangeLead': 'XEVA をジェムに両替します（200 XEVA → ジェム 1・ジェムから XEVA には戻せません）',
  'wallet.exDone': 'ジェム {n} に両替しました', 'wallet.exShort': 'XEVA が足りません',
  // ★ 2026-12-02 両替の数を自分で選ぶ・両替する前に確かめる
  'wallet.pick': '両替するジェムの数', 'wallet.unit': '個', 'wallet.less': '1つへらす', 'wallet.more': '1つふやす', 'wallet.max': '最大',
  'wallet.maxNote': 'いまは最大 {n} 個', 'wallet.none': 'XEVA が足りません（{n} XEVA でジェム 1）', 'wallet.gemN': 'ジェム {n}',
  'wallet.after': '両替したあとの XEVA：{n}', 'wallet.go': '両替する', 'wallet.askTitle': '両替しますか？',
  'wallet.askText': '<b>{x} XEVA</b> を <b>ジェム {n}</b> に両替します。<br>両替したあとの XEVA は {left} です。ジェムから XEVA には戻せません。',
};

let dict = ja;

export function t(key, vars) {
  let s = dict[key] ?? ja[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`));
  return s;
}
