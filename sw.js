// XEVARION II — Service Worker（1本だけ）
//
// ★ ここ（src/sw.js）は「ひな形」。tools/release.py が BUILD とファイルの一覧を入れて release/sw.js に書き出す。
//   手元の src（試験用サーバー 8800）では登録しない（core/swc.js：BUILD が 'dev' のときは使わない）
//
// ・一覧 FILES＝{ パス: [中身のハッシュ, 組, 大きさ（バイト・2026-11-28〜）] }。組：
//     shell   … 入れたときに保存する（起動に要るプログラムと、タイトルまでの絵）
//     app:<x> … そのアプリを初めて開いたときに、アプリのファイルをまとめて保存する（次からオフラインで遊べる）
//     lazy    … 表示したときに保存する（大きな絵など）
// ・保存は1つの箱（x2-files）。中身ごとにハッシュの札（x2-h）を付けておき、新しい版ではハッシュが変わったものだけ取り直す
//   （新しい版は、待っているあいだ別の箱に集め、入れかわるときに移す＝遊んでいる途中で古い版と混ざらない）
// ・新しい版は「待機」する。画面で「更新する」を押す（message 'skip'）と入れかわる。初めて入るときだけ、すぐ動く
// ・ほかのサイトで保存するのは Google Fonts と Firebase の SDK（版つきの URL）だけ。データ・サインインの通信はさわらない
const BUILD = '2026-12-07-1';
const FILES = {"apps/chainparty/css/front.css":["9ac5039d8466","app:chainparty",24020],"apps/chainparty/css/style.css":["81226b42aab6","app:chainparty",43826],"apps/chainparty/img/logo.webp":["5a0e87fa4c2a","app:chainparty",47792],"apps/chainparty/index.html":["c40fcb5a4e7a","app:chainparty",13031],"apps/chainparty/js/chain-front.js":["214d43eb7e16","app:chainparty",26209],"apps/chainparty/js/game.js":["258a816f275f","app:chainparty",87423],"apps/chainparty/js/online.js":["2b4e5da86333","app:chainparty",4035],"apps/derby/css/md.css":["273832038772","app:derby",78644],"apps/derby/index.html":["1574d5c5142b","app:derby",6044],"apps/derby/js/md-bet.js":["e82fa4ccd2f0","app:derby",38972],"apps/derby/js/md-data.js":["7146f2ef25df","app:derby",10803],"apps/derby/js/md-help.js":["7a880283baf3","app:derby",17827],"apps/derby/js/md-intro.js":["5c4a58c9a44d","app:derby",25339],"apps/derby/js/md-net.js":["5c270f4c1588","app:derby",18803],"apps/derby/js/md-race.js":["13c2f0d78733","app:derby",32346],"apps/derby/js/md-ui.js":["a02e5797d036","app:derby",115470],"apps/guraplate/css/style.css":["c8fa3f7977fd","app:guraplate",9865],"apps/guraplate/css/xevarion.css":["5c3192bc25ae","app:guraplate",28853],"apps/guraplate/img/logo.webp":["b188470c5663","app:guraplate",45022],"apps/guraplate/index.html":["1ca1b471968f","app:guraplate",6812],"apps/guraplate/js/account.js":["f5976c39805a","app:guraplate",5245],"apps/guraplate/js/audio.js":["67b9050447e4","app:guraplate",5338],"apps/guraplate/js/bgm.js":["859a0a07ef67","app:guraplate",10723],"apps/guraplate/js/game.js":["21ae6a773005","app:guraplate",36278],"apps/guraplate/js/physics.js":["cd8bca61f143","app:guraplate",30128],"apps/guraplate/js/render.js":["78f562474033","app:guraplate",27479],"apps/guraplate/js/setup.js":["c1a090c86c62","app:guraplate",37940],"apps/lex/css/mcl.css":["21167483ed31","app:lex",173612],"apps/lex/index.html":["f3b00fb78005","app:lex",7316],"apps/lex/js/mcl-bingo.js":["fe9b105523f3","app:lex",37276],"apps/lex/js/mcl-core.js":["506f1165290c","app:lex",59513],"apps/lex/js/mcl-data.js":["f5982558ddaa","app:lex",117579],"apps/lex/js/mcl-data10.js":["7c47db3aba21","app:lex",63359],"apps/lex/js/mcl-data11.js":["ad96327ff3e8","app:lex",54439],"apps/lex/js/mcl-data12.js":["012a25b3c03c","app:lex",71425],"apps/lex/js/mcl-data13.js":["37ca0357b2a7","app:lex",164918],"apps/lex/js/mcl-data2.js":["b4f5cea5c21c","app:lex",117622],"apps/lex/js/mcl-data3.js":["926d445c6556","app:lex",110368],"apps/lex/js/mcl-data4.js":["21b3444494bb","app:lex",87644],"apps/lex/js/mcl-data5.js":["5c8e19f3f947","app:lex",92289],"apps/lex/js/mcl-data6.js":["2a62a4517cd3","app:lex",98181],"apps/lex/js/mcl-data7.js":["fd3e640d26d7","app:lex",108461],"apps/lex/js/mcl-data8.js":["2644e5dacf6d","app:lex",104877],"apps/lex/js/mcl-data9.js":["59718e1eaec7","app:lex",95024],"apps/lex/js/mcl-fig.js":["bf8ddfaf38d0","app:lex",25996],"apps/lex/js/mcl-fig2.js":["32c8e53f217c","app:lex",18074],"apps/lex/js/mcl-fig3.js":["3e37a0dc11d7","app:lex",14331],"apps/lex/js/mcl-fig4.js":["a1df08634259","app:lex",18285],"apps/lex/js/mcl-fig5.js":["7a2fbdabd867","app:lex",15740],"apps/lex/js/mcl-fig6.js":["1fb1b6e1b924","app:lex",4709],"apps/lex/js/mcl-gas.js":["80e444e90dea","app:lex",37078],"apps/lex/js/mcl-phy-fig.js":["df9b5c65f2d8","app:lex",12406],"apps/lex/js/mcl-phy.js":["7045d87b4af2","app:lex",78114],"apps/lex/js/mcl-route.js":["84daa8b2b8ff","app:lex",74546],"apps/lex/js/mcl-sa-kit.js":["f3dab64a7756","app:lex",29824],"apps/lex/js/mcl-sa.js":["9edd23ce2c4c","app:lex",38829],"apps/lex/js/mcl-subj.js":["aa98f1766cf6","app:lex",9296],"apps/lex/js/mcl-ui.js":["e8ae159ae3a8","app:lex",211812],"apps/quiz/css/quiz.css":["b45180e1a551","app:quiz",81691],"apps/quiz/index.html":["fc1b73eaf2c3","app:quiz",4501],"apps/quiz/js/quiz-account.js":["0154498e9e6d","app:quiz",6244],"apps/quiz/js/quiz-chem.js":["cbd9ec64f1db","app:quiz",5122],"apps/quiz/js/quiz-data.js":["1fabec11ba17","app:quiz",10462],"apps/quiz/js/quiz-fx.js":["f2b9cac841c6","app:quiz",23754],"apps/quiz/js/quiz-host.js":["d680632d3fcd","app:quiz",27283],"apps/quiz/js/quiz-online.js":["f3b75f666a10","app:quiz",43633],"apps/quiz/js/quiz-pad.js":["e370b433677e","app:quiz",20042],"apps/quiz/js/quiz-play.js":["4ea81ae358a7","app:quiz",58529],"apps/quiz/js/quiz-qdata.js":["19bf090cfc81","app:quiz",304200],"apps/quiz/js/quiz-result.js":["6cd8c4e35542","app:quiz",20462],"apps/quiz/js/quiz-ui.js":["baf140ad535c","app:quiz",53160],"apps/shift/css/front.css":["ec5d48fc2108","app:shift",22481],"apps/shift/css/shift.css":["f8769a5e9537","app:shift",56028],"apps/shift/img/logo.webp":["802fd7023848","app:shift",33834],"apps/shift/index.html":["8a4baba71730","app:shift",9367],"apps/shift/js/shift-account.js":["7b874321c5f2","app:shift",4468],"apps/shift/js/shift-ai.js":["09c009dffcf5","app:shift",12683],"apps/shift/js/shift-core.js":["aae085c32804","app:shift",27195],"apps/shift/js/shift-front.js":["35c554857154","app:shift",26233],"apps/shift/js/shift-ui.js":["18f15fc45194","app:shift",85380],"apps/yacht/css/yacht.css":["71c5f261bd80","app:yacht",68769],"apps/yacht/img/logo.webp":["e8773d090eeb","app:yacht",76310],"apps/yacht/index.html":["38da42848f75","app:yacht",5595],"apps/yacht/js/account.js":["4f14b5f07136","app:yacht",8580],"apps/yacht/js/audio.js":["f1a626c4ba9c","app:yacht",5992],"apps/yacht/js/bgm.js":["cb4e1127da33","app:yacht",11465],"apps/yacht/js/dice3d.js":["8f2b336b16d6","app:yacht",86392],"apps/yacht/js/game.js":["bac82eed42a7","app:yacht",36935],"apps/yacht/js/howto.js":["e51466acdb96","app:yacht",10368],"apps/yacht/js/rules.js":["08d367552cf3","app:yacht",13058],"apps/yacht/js/setup.js":["92a53a56e206","app:yacht",37971],"assets/apps/chain-192.webp":["c5d28091aa43","shell",16204],"assets/apps/chain-96.webp":["e12e6d1192a4","lazy",5034],"assets/apps/derby-192.webp":["7544ebdea210","shell",17290],"assets/apps/derby-96.webp":["4365a8d90f5f","lazy",5224],"assets/apps/gura-192.webp":["44d449381c31","shell",14676],"assets/apps/gura-96.webp":["58f59c96f850","lazy",4786],"assets/apps/ishida-192.webp":["b81f90f48638","shell",2106],"assets/apps/ishida-96.webp":["451d97a0b744","lazy",922],"assets/apps/lex-192.webp":["5b16e9bb67cc","shell",5372],"assets/apps/lex-96.webp":["e02e75b83497","lazy",2052],"assets/apps/ngx-192.webp":["5f3628004818","shell",2448],"assets/apps/ngx-96.webp":["ccc338883c9a","lazy",1006],"assets/apps/quiz-192.webp":["5545f6217910","shell",5754],"assets/apps/quiz-96.webp":["15f70040ff76","lazy",2486],"assets/apps/shift-192.webp":["40779b3fc3bc","shell",11558],"assets/apps/shift-96.webp":["6d110a0d3ac4","lazy",4112],"assets/apps/yacht-192.webp":["d7fdb1d0733f","shell",16114],"assets/apps/yacht-96.webp":["0c0d19c226db","lazy",5200],"assets/brand/app-icon-256.webp":["51e1e04149d4","shell",13946],"assets/brand/icon-180.png":["dc772935ee57","shell",39608],"assets/brand/icon-192.png":["85b47459352c","lazy",46270],"assets/brand/icon-32.png":["7be66e515bf5","lazy",2402],"assets/brand/icon-512.png":["429093f46af9","lazy",272212],"assets/brand/icon-64.png":["5d518b1c4b39","shell",7381],"assets/brand/icon-maskable-512.png":["f05e32b172c1","lazy",191466],"assets/brand/ishida-on-dark-480.webp":["1a0a6dde74d5","shell",24584],"assets/brand/logo-card-640.webp":["35d9653f5309","lazy",20350],"assets/brand/mark-256.webp":["af6928b6057c","shell",17616],"assets/brand/mark-512.webp":["06a3881d57eb","lazy",39950],"assets/brand/ngx-on-dark-480.webp":["c635de09d51e","shell",27050],"assets/brand/wordmark-navy-560.webp":["5c6cc35f2d11","shell",13468],"assets/chara/mana/banner-470.webp":["3eda2d3b155c","lazy",50134],"assets/chara/mana/banner-940.webp":["20a8badc0e01","lazy",145596],"assets/chara/mana/face-256.webp":["fed0081ce14e","shell",15794],"assets/chara/mana/face-96.webp":["2dfa0b818838","shell",2696],"assets/chara/mana/full-1024.webp":["dc7dc39e8f77","shell",62600],"assets/chara/mana/full-1672.webp":["cc1cc40b42e3","lazy",166770],"assets/chara/mana/full-512.webp":["35070bc73694","lazy",21438],"assets/chara/mana-xmas/banner-470.webp":["d415dd973196","lazy",75570],"assets/chara/mana-xmas/banner-940.webp":["6290ac1f5f6c","lazy",222240],"assets/chara/mana-xmas/face-256.webp":["3341b8692c85","lazy",19164],"assets/chara/mana-xmas/face-96.webp":["78bd831d5706","lazy",3228],"assets/chara/mana-xmas/full-1024.webp":["61673cdd53ef","lazy",88940],"assets/chara/mana-xmas/full-1672.webp":["2b2dce817107","lazy",224096],"assets/chara/mana-xmas/full-512.webp":["989d5bb8a904","lazy",30530],"assets/chara/miduki/banner-470.webp":["5f5c6b9c05b0","lazy",69930],"assets/chara/miduki/banner-940.webp":["6f1888c42daf","lazy",209616],"assets/chara/miduki/face-256.webp":["f66d7d823d14","shell",20030],"assets/chara/miduki/face-96.webp":["f09e0433ea34","shell",3382],"assets/chara/miduki/full-1024.webp":["35add0c39d50","shell",87802],"assets/chara/miduki/full-1672.webp":["ef6fd7c52373","lazy",233548],"assets/chara/miduki/full-512.webp":["cb74f0b888f4","lazy",28154],"assets/chara/miduki-xmas/banner-470.webp":["faa85fdd0dce","lazy",70900],"assets/chara/miduki-xmas/banner-940.webp":["f2d45ce4458b","lazy",210236],"assets/chara/miduki-xmas/face-256.webp":["34f6c3daa567","lazy",19922],"assets/chara/miduki-xmas/face-96.webp":["9ff9ccee9884","lazy",3392],"assets/chara/miduki-xmas/full-1024.webp":["11c2cccd2373","lazy",91514],"assets/chara/miduki-xmas/full-1672.webp":["6909e69e0c35","lazy",241532],"assets/chara/miduki-xmas/full-512.webp":["0805ad8771e7","lazy",29426],"assets/chara/minase/banner-470.webp":["c857c390abc8","lazy",56438],"assets/chara/minase/banner-940.webp":["a87dfde7d1ea","lazy",166918],"assets/chara/minase/face-256.webp":["5cbfffd3aa10","shell",17362],"assets/chara/minase/face-96.webp":["90bd3afcdb49","shell",2714],"assets/chara/minase/full-1024.webp":["0d5a0fd398c5","shell",86268],"assets/chara/minase/full-1672.webp":["d1b9c397f788","lazy",232746],"assets/chara/minase/full-512.webp":["d978157a716a","lazy",26926],"assets/chara/rion/banner-470.webp":["32a2594f4fe0","lazy",48746],"assets/chara/rion/banner-940.webp":["0c6cbc8b9726","lazy",149028],"assets/chara/rion/face-256.webp":["248f5ca137e2","shell",13528],"assets/chara/rion/face-96.webp":["ae60eebcbf77","shell",2230],"assets/chara/rion/full-1024.webp":["5518dd0ea70f","shell",85038],"assets/chara/rion/full-1672.webp":["b7ee8e6e47f6","lazy",217114],"assets/chara/rion/full-512.webp":["3eb776b17397","lazy",28658],"assets/chara/sana/banner-470.webp":["aace9bccf4c1","lazy",46738],"assets/chara/sana/banner-940.webp":["ae650052ca6e","lazy",131392],"assets/chara/sana/face-256.webp":["324a4bfc2567","shell",15872],"assets/chara/sana/face-96.webp":["a385db563e03","shell",2826],"assets/chara/sana/full-1024.webp":["1b921214f192","shell",78396],"assets/chara/sana/full-1672.webp":["5a3de58d466c","lazy",201512],"assets/chara/sana/full-512.webp":["4136f48812ba","lazy",25592],"assets/chara/sui/banner-470.webp":["8ae9a1d51e7f","lazy",71342],"assets/chara/sui/banner-940.webp":["1d20e9cf53db","lazy",218640],"assets/chara/sui/face-256.webp":["b3ddddbd7ed3","shell",16952],"assets/chara/sui/face-96.webp":["201251a9bb82","shell",2572],"assets/chara/sui/full-1024.webp":["91dbf7c2fbe0","shell",144964],"assets/chara/sui/full-1672.webp":["4fcd5e0bc0d5","lazy",377106],"assets/chara/sui/full-512.webp":["190157868264","lazy",46454],"assets/chara/yuduki/banner-470.webp":["8e6fffa85798","lazy",47672],"assets/chara/yuduki/banner-940.webp":["f08404b16822","lazy",141902],"assets/chara/yuduki/face-256.webp":["0faefd4ef392","shell",14916],"assets/chara/yuduki/face-96.webp":["2d368a8cadcb","shell",2426],"assets/chara/yuduki/full-1024.webp":["6085d60b807e","shell",88162],"assets/chara/yuduki/full-1672.webp":["f98a37ad1acc","lazy",228640],"assets/chara/yuduki/full-512.webp":["55042a8e08e6","lazy",28476],"assets/chara/yuzuha/banner-470.webp":["c6c5edc085fb","lazy",47186],"assets/chara/yuzuha/banner-940.webp":["72b337edd235","lazy",136748],"assets/chara/yuzuha/face-256.webp":["1217f60c3702","shell",15528],"assets/chara/yuzuha/face-96.webp":["f384f4ad4af5","shell",2428],"assets/chara/yuzuha/full-1024.webp":["497798d37294","shell",61050],"assets/chara/yuzuha/full-1672.webp":["049cbf87e45d","lazy",159256],"assets/chara/yuzuha/full-512.webp":["e88b177de59a","lazy",20572],"assets/gacha/grand-debut-1200.webp":["ec37d99a1579","lazy",213180],"assets/gacha/grand-debut-600.webp":["e10a1961cb3d","lazy",60158],"assets/gacha/holy-night-1200.webp":["731918568976","lazy",239510],"assets/gacha/holy-night-600.webp":["7615d81a72e8","lazy",71860],"assets/lobby/park-940.webp":["3100ce215035","lazy",248480],"assets/lobby/terrace-470.webp":["d078e2450e3a","shell",76804],"assets/lobby/terrace-940.webp":["6f84f7a4bc0b","lazy",215152],"assets/sites/apps/magiabyss-192.webp":["66ebf6f50b11","lazy",18974],"assets/sites/apps/magiarena-192.webp":["c4277b546098","lazy",13496],"assets/sites/apps/magibattle-192.webp":["f5b1e7d8b133","lazy",6258],"assets/sites/apps/magibocciarush-192.webp":["75b9d3c46f09","lazy",15744],"assets/sites/apps/magiburst-192.webp":["880173dd0303","lazy",17294],"assets/sites/apps/magichemlex-192.webp":["725f645eaac7","lazy",8432],"assets/sites/apps/magicounter-192.webp":["301a19878857","lazy",17504],"assets/sites/apps/magicraft-192.webp":["de43563063ac","lazy",16848],"assets/sites/apps/magidominiongrid-192.webp":["e53fad4d298a","lazy",14898],"assets/sites/apps/magiempire-192.webp":["b9ca23fe7470","lazy",7094],"assets/sites/apps/magifocus-192.webp":["bfa1bc638052","lazy",11696],"assets/sites/apps/magijackpot-192.webp":["ea66129e37c0","lazy",18496],"assets/sites/apps/magilink-192.webp":["b1ae6b5f967f","lazy",4644],"assets/sites/apps/magilotto-192.webp":["26f67454a98e","lazy",19392],"assets/sites/apps/magimanor-192.webp":["80e6aae9f0b9","lazy",9438],"assets/sites/apps/magimusic-192.webp":["0607420505b5","lazy",12948],"assets/sites/apps/magiportfolio-192.webp":["535a793908e2","lazy",6078],"assets/sites/apps/magirail-192.webp":["b091f3b198c2","lazy",14352],"assets/sites/apps/magiranking-192.webp":["13950b605194","lazy",5792],"assets/sites/apps/magiscope-192.webp":["f9b00cc7402b","lazy",12922],"assets/sites/apps/magitier-192.webp":["9855d1e32f67","lazy",5694],"assets/sites/apps/ordyxis-192.webp":["60a8e7aa3780","lazy",2628],"assets/sites/apps/ordyxis-512.webp":["e03e4d63a4e4","lazy",8216],"assets/sites/apps/xevarion-192.webp":["153b1b46d2ad","lazy",2732],"assets/sites/apps/xevynar-192.webp":["cefc2b7db6fd","lazy",2554],"assets/sites/brand/ishida-540.webp":["b1c14dd0549b","lazy",6168],"assets/sites/brand/kawagani-540.webp":["6bcf183f9de7","lazy",6322],"assets/sites/brand/magicalfuture-540.webp":["c118a9072e02","lazy",12102],"assets/sites/brand/ngx-540.webp":["07bd4c920355","lazy",6580],"assets/sites/brand/studiodoga-540.webp":["1a07a4cc5179","lazy",6152],"assets/sites/brand/yra-540.webp":["04a3e3ab90aa","lazy",7596],"assets/title/miduki-940.webp":["0b2a20778f75","shell",267976],"assets/title/miduki-blur.webp":["502609aadb97","shell",3184],"assets/ui/gem-128.webp":["a1de73de9142","lazy",8980],"assets/ui/gem-64.webp":["48a86ae1660b","shell",3380],"assets/ui/orbit-128.webp":["004422e44021","shell",11598],"assets/ui/orbit-256.webp":["07b7d7b71f94","shell",29314],"assets/ui/orbit-s.svg":["fec4a3d2894a","lazy",1668],"assets/ui/orbit.svg":["ce679af44474","lazy",2588],"assets/ui/ticket-128.webp":["d4375810a002","shell",6904],"assets/ui/ticket-640.webp":["2dbeecd9d7aa","lazy",62894],"assets/ui/xeva-64.webp":["871d3213ba48","shell",3198],"core/account.js":["b7bb4317687a","shell",5629],"core/achieve-keys.js":["bd0f3147bc54","shell",1393],"core/achieve.js":["158d89028731","shell",16353],"core/admin.js":["9dbb0e7c40cd","shell",4532],"core/appdata.js":["939a4a3a35e0","shell",2903],"core/backend/firebase.js":["030b42e07772","shell",9826],"core/backend/index.js":["18bde72a7c61","shell",525],"core/backend/local.js":["17c1836d2d27","shell",10168],"core/bond-keys.js":["3afd895ebacc","shell",1187],"core/bond.js":["2c85a99e4c24","shell",18337],"core/boot.js":["799c3c177417","shell",7954],"core/chara.js":["361e08fef4bc","shell",14066],"core/clock.js":["09d09ef491f4","shell",1200],"core/config.js":["2883361c99c2","shell",3605],"core/daily.js":["16a75a315833","shell",8857],"core/devnotes.js":["8f7a1b7734f6","shell",810],"core/dir.js":["d7cad304ca1d","shell",3705],"core/gacha.js":["8826e50a9351","shell",11735],"core/i18n.js":["b8ac77193012","shell",4625],"core/install.js":["bf39bad5cea6","shell",2803],"core/lines-data.js":["6451fe4d1d15","shell",38010],"core/mail.js":["49eb8f62fcc9","shell",11465],"core/merge.js":["ef75cea3c426","shell",11338],"core/news.js":["c9c0de8db6cc","shell",787],"core/party.js":["52083adc7b8b","shell",8603],"core/power.js":["c888faa7c727","shell",7300],"core/rooms.js":["ce16be1072a5","shell",10454],"core/router.js":["1b7550d76fff","shell",3373],"core/store.js":["b3a15c223709","shell",7621],"core/swc.js":["5f696f13ca41","shell",10542],"core/sync.js":["801fae0ec1e5","shell",3349],"core/tops.js":["2f3e6a3b587a","shell",4374],"core/veteran.js":["698a18a0004a","shell",5197],"core/viewport.js":["1b6589c1a80c","shell",6328],"core/wallet.js":["b412cd88f9bc","shell",1170],"index.html":["23fcd8dda2f9","shell",1593],"manifest.webmanifest":["a0aafc90a917","shell",590],"portal/admin.css":["ad8b99f2af0d","shell",6501],"portal/admin.js":["9c4dc946cc33","shell",33719],"portal/app-host.js":["1616f603547c","shell",6958],"portal/apps.css":["0a668235fb7f","shell",2206],"portal/apps.js":["b0fdc6d3398b","shell",3157],"portal/auth.js":["90782574a09b","shell",4909],"portal/bond-ui.js":["c8eae9d27ab5","shell",8659],"portal/bond.css":["b273b06e4367","shell",5137],"portal/bridge.js":["02c219c92690","shell",14312],"portal/chara.css":["ee84f5c90270","shell",11125],"portal/chara.js":["d3483f66d2b8","shell",14833],"portal/derby-sign.js":["aec29178e89c","shell",12970],"portal/device.css":["a1193229b853","shell",3821],"portal/device.js":["835a47ed3a36","shell",19219],"portal/devnotes-data.js":["846f1eac9707","shell",50744],"portal/devnotes.css":["6efd2f0adb80","shell",5405],"portal/devnotes.js":["8bf0d0c7ecc9","shell",6654],"portal/empty.js":["9aad2b418a81","shell",5001],"portal/first.js":["22740433ec08","shell",3800],"portal/fx.css":["c7b98f72a7b2","shell",11500],"portal/gacha-result.js":["bce4fd65a126","shell",15894],"portal/gacha.css":["9dd1f92489b7","shell",28014],"portal/gacha.js":["6584f5aaa08a","shell",21588],"portal/home.js":["86bf9b17a289","shell",16564],"portal/idcard.js":["9ccbb55b2708","shell",16171],"portal/install.css":["f859ab27b537","shell",3137],"portal/install.js":["9ae3878bef15","shell",6024],"portal/intro.js":["09dc77922ed7","shell",2427],"portal/live-rigs.js":["5b0f5bcdc6c9","shell",11785],"portal/live.js":["e16a21f559ae","shell",29830],"portal/lobby.css":["d367c7931c50","shell",3436],"portal/lobby.js":["67bd0c39c51b","shell",4864],"portal/lobbyset.js":["996cb6fbe1ef","shell",3586],"portal/logbo.js":["c1d132fc23d8","shell",3307],"portal/mail.css":["34f42450299b","shell",2379],"portal/mail.js":["2235a7fb97ad","shell",7738],"portal/menu.js":["d7bdfd65e031","shell",23155],"portal/missions.css":["ef064231d72e","shell",2879],"portal/missions.js":["be8cf0773d70","shell",4887],"portal/news-data.js":["3b73effdc430","shell",37455],"portal/news.css":["e34c49e3103f","shell",1504],"portal/news.js":["ae048806655b","shell",9139],"portal/portal.css":["059500ca85ec","shell",34853],"portal/profile.css":["e1c8c2e4da6e","shell",12827],"portal/profile.js":["b5a252f960d0","shell",16498],"portal/routes.js":["6ef4526db836","shell",3246],"portal/shell.js":["3a7a9e5c21f9","shell",10778],"portal/start.css":["56ce73c4d2d6","shell",3438],"portal/title.js":["80c57e0d6f6d","shell",6378],"portal/veteran.css":["6c09cc15d23f","shell",1995],"portal/veteran.js":["d9796e0cebbe","shell",5590],"portal/wallet-sheet.js":["4638abc9700b","shell",9000],"portal/wallet.css":["1f0806a6829f","shell",3936],"sites/embed.js":["c578d5ded8d6","lazy",2252],"sites/ishida/css/style.css":["b47ec5dc9ced","lazy",23268],"sites/ishida/index.html":["1bdb477ee835","lazy",41199],"sites/ishida/js/main.js":["bfecf3637426","lazy",4833],"sites/ngx/index.html":["2fdd7fbd0fbe","lazy",49567],"ui/app.css":["5f70ae723249","shell",3761],"ui/base.css":["235923097633","shell",4355],"ui/components.css":["ace00bab84f3","shell",23297],"ui/dom.js":["b85ababa534d","shell",1779],"ui/earn.js":["a2a9d67fdd2b","shell",6639],"ui/feel.js":["048eaef2e761","shell",2389],"ui/fx.js":["fb48f46ddba4","shell",4969],"ui/icons.js":["f59d8ccee755","shell",7858],"ui/loading.js":["911eaace79b6","shell",1592],"ui/sheet.js":["e755fb7a60df","shell",3393],"ui/toast.js":["b580dc2809b3","shell",439],"ui/tokens.css":["6c453da9f77c","shell",6362]};

const LIVE = 'x2-files';
const STAGE = 'x2-stage-' + BUILD;
const EXT = 'x2-ext';
const EXT_MAX = 60;
const BASE = new URL('./', self.location).href;
const BASE_PATH = new URL(BASE).pathname;

/** URL → 一覧のパス（? と # は見ない。「…/」は「…/index.html」） */
function rel(href) {
  const u = new URL(href);
  let p = decodeURIComponent(u.pathname);
  if (!p.startsWith(BASE_PATH)) return null;
  p = p.slice(BASE_PATH.length);
  if (p === '' || p.endsWith('/')) p += 'index.html';
  return p;
}
const hashOf = (res) => (res ? res.headers.get('x2-h') : null);
const groupOf = (p) => (FILES[p] ? FILES[p][1] : '');

/** 同時に n 本まで */
async function pool(list, n, fn) {
  let i = 0;
  const run = async () => { while (i < list.length) { const k = i++; try { await fn(list[k]); } catch (e) { /* 1つ失敗してもほかは続ける */ } } };
  await Promise.all(Array.from({ length: Math.min(n, list.length) }, run));
}

/** 取ってきて、ハッシュの札を付ける（★ GitHub Pages の10分のキャッシュは使わない＝いつも確かめる） */
async function fetchFile(p) {
  const res = await fetch(BASE + p, { cache: 'no-cache' });
  if (!res.ok) throw new Error(p + ' ' + res.status);
  const headers = new Headers(res.headers);
  headers.set('x2-h', FILES[p][0]);
  return new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers });
}

// ---- 入れる：shell のうち、変わったものだけを待機の箱へ ----
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const live = await caches.open(LIVE);
    const stage = await caches.open(STAGE);
    const want = Object.keys(FILES).filter((p) => groupOf(p) === 'shell');
    let bad = 0;
    await pool(want, 6, async (p) => {
      const old = await live.match(BASE + p);
      if (old && hashOf(old) === FILES[p][0]) return;
      const st = await stage.match(BASE + p);
      if (st && hashOf(st) === FILES[p][0]) return;
      try { await stage.put(BASE + p, await fetchFile(p)); } catch (err) { bad++; throw err; }
    });
    if (bad) throw new Error('shell: ' + bad + ' 件を取れませんでした');   // 足りないまま入らない（次の機会にやり直す）
    if (!self.registration.active) self.skipWaiting();   // 初めて入るときは、すぐ動く
  })());
});

// ---- 入れかわる：待機の箱を移して、古いものを消す ----
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const live = await caches.open(LIVE);
    const stage = await caches.open(STAGE);
    for (const req of await stage.keys()) await live.put(req, await stage.match(req));
    for (const req of await live.keys()) {
      const p = rel(req.url);
      const f = p && FILES[p];
      if (!f) { await live.delete(req); continue; }
      if (hashOf(await live.match(req)) !== f[0]) await live.delete(req);
    }
    for (const k of await caches.keys()) if (k.startsWith('x2-stage-')) await caches.delete(k);
    await self.clients.claim();
  })());
});

// ---- 画面からの知らせ ----
//   'skip'   … 「更新する」：待っている新しい版に入れかわる
//   'status' … この端末に入っているもの（★ 2026-11-28 メニューの「更新とダウンロード」）→ { t:'status', build, groups: { 組: { n, have, bytes, haveBytes } } }
//   'get'    … 組（groups: ['app:lex', 'lazy', …]）をまとめてダウンロード → 途中 { t:'progress', done, total }・終わり { t:'done', bad, …status }
//   ★ 答えは e.ports[0]（MessageChannel）へ。core/swc.js の ask()
self.addEventListener('message', (e) => {
  const d = e.data || {};
  if (d.t === 'skip') { self.skipWaiting(); return; }
  const port = e.ports && e.ports[0];
  if (!port) return;
  if (d.t === 'status') e.waitUntil(status().then((s) => port.postMessage(s)).catch(() => port.postMessage({ t: 'error' })));
  if (d.t === 'get') {
    e.waitUntil((async () => {
      const want = new Set(Array.isArray(d.groups) ? d.groups : []);
      const r = await fill(Object.keys(FILES).filter((p) => want.has(FILES[p][1])), (done, total) => port.postMessage({ t: 'progress', done, total }));
      for (const g of want) if (g.startsWith('app:')) warmed.add(g);
      port.postMessage({ ...(await status()), t: 'done', bad: r.bad });
    })().catch(() => port.postMessage({ t: 'error' })));
  }
});

/** この端末に入っているもの（組ごとの数と大きさ）。一覧のハッシュと同じものだけを「入っている」と数える */
async function status() {
  const live = await caches.open(LIVE);
  const groups = {};
  await pool(Object.keys(FILES), 8, async (p) => {
    const [h, g, size] = FILES[p];
    const s = (groups[g] ||= { n: 0, have: 0, bytes: 0, haveBytes: 0 });
    s.n++;
    s.bytes += size || 0;
    const hit = await live.match(BASE + p);
    if (hit && hashOf(hit) === h) { s.have++; s.haveBytes += size || 0; }
  });
  return { t: 'status', build: BUILD, groups };
}

/** list のうち、入っていない（または古い）ものを取ってくる。1つ終わるたびに progress(done, total) */
async function fill(list, progress) {
  const live = await caches.open(LIVE);
  const need = [];
  for (const p of list) {
    const old = await live.match(BASE + p);
    if (!(old && hashOf(old) === FILES[p][0])) need.push(p);
  }
  let done = 0;
  let bad = 0;
  progress(0, need.length);
  await pool(need, 4, async (p) => {
    try { await live.put(BASE + p, await fetchFile(p)); } catch (err) { bad++; }
    progress(++done, need.length);
  });
  return { bad, total: need.length };
}

// ---- 出す ----
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    const p = rel(url.href);
    if (!p || !FILES[p]) return;   // 一覧に無いもの（sw.js など）は SW を通さない
    e.respondWith(serve(p, e));
    return;
  }
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com' || /^https:\/\/www\.gstatic\.com\/firebasejs\//.test(url.href)) {
    e.respondWith(ext(e, url));
  }
});

async function serve(p, e) {
  const f = FILES[p];
  const live = await caches.open(LIVE);
  const hit = await live.match(BASE + p);
  const app = f[1].startsWith('app:') ? f[1] : '';
  if (hit && hashOf(hit) === f[0]) {
    if (app) e.waitUntil(warm(app));
    return hit;
  }
  try {
    const res = await fetchFile(p);
    await live.put(BASE + p, res.clone());
    if (app) e.waitUntil(warm(app));
    return res;
  } catch (err) {
    if (hit) return hit;   // 古い版のものでも、無いよりは出す
    if (e.request.mode === 'navigate') return offlinePage(p);
    return Response.error();
  }
}

/** アプリを初めて開いたとき：そのアプリのファイルをまとめて保存（この SW が動いているあいだに1回） */
const warmed = new Set();
async function warm(g) {
  if (warmed.has(g)) return;
  warmed.add(g);
  const live = await caches.open(LIVE);
  const list = Object.keys(FILES).filter((p) => FILES[p][1] === g);
  await pool(list, 4, async (p) => {
    const old = await live.match(BASE + p);
    if (old && hashOf(old) === FILES[p][0]) return;
    await live.put(BASE + p, await fetchFile(p));
  });
}

/** Google Fonts・Firebase の SDK：フォントの本体と SDK は版つき＝保存したものをそのまま。フォントの CSS は保存したものを出して裏で新しく */
async function ext(e, url) {
  const c = await caches.open(EXT);
  const hit = await c.match(e.request);
  const keep = url.hostname !== 'fonts.googleapis.com';
  if (hit && keep) return hit;
  const net = fetch(e.request).then(async (res) => {
    if (res && (res.ok || res.type === 'opaque')) {
      await c.put(e.request, res.clone());
      const keys = await c.keys();
      for (let i = 0; i < keys.length - EXT_MAX; i++) await c.delete(keys[i]);
    }
    return res;
  }).catch(() => null);
  if (hit) { e.waitUntil(net); return hit; }
  return (await net) || Response.error();
}

/** 通信できないうえに保存も無いとき（まだ開いたことのないアプリなど） */
function offlinePage(p) {
  const inApp = p.startsWith('apps/');
  const html = '<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>オフライン</title><style>html,body{margin:0;height:100%;background:#0b0e1f;color:#eef1ff;font-family:system-ui,-apple-system,"Hiragino Sans",sans-serif}' +
    'main{min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;box-sizing:border-box;text-align:center}' +
    'b{font-size:18px}p{margin:0;color:#aab2d6;font-size:14px;line-height:1.8;max-width:420px}' +
    'button{margin-top:6px;padding:12px 26px;border:0;border-radius:99px;background:linear-gradient(90deg,#3a6bff,#9a3dff 62%,#e35bff);color:#fff;font:inherit;font-weight:800;font-size:15px}</style></head><body><main>' +
    '<b>オフラインです</b>' +
    (inApp
      ? '<p>このアプリは、まだこの端末に入っていません。通信できるときに一度ひらくと、次からはオフラインでも遊べます。</p><button onclick="try{parent.X2.exit()}catch(e){history.back()}">もどる</button>'
      : '<p>通信できるときに、もう一度ひらいてください。一度ひらくと、次からはオフラインでも起動できます。</p><button onclick="location.reload()">もう一度ためす</button>') +
    '</main></body></html>';
  return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
