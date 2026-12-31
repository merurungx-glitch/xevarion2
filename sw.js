// XEVARION II — Service Worker（1本だけ）
//
// ★ ここ（src/sw.js）は「ひな形」。tools/release.py が BUILD とファイルの一覧を入れて release/sw.js に書き出す。
//   手元の src（試験用サーバー 8800）では登録しない（core/swc.js：BUILD が 'dev' のときは使わない）
//
// ★★ 2026-12-09 ご指定「更新がうまくいっていないと、オフラインで開けない。オンラインのときに全部ダウンロードする形に」で作り直した：
//   **その版のファイルが全部そろってから、はじめて入れかわる**（前は本体だけを受け取って入れかわり、アプリの古いファイルを消していた
//   ＝入れかわったあと通信が切れると、アプリが開けない・一部だけ新しいアプリが途中で止まる。アプリを閉じて開くだけでも入れかわるので、知らないうちに起きた）
//   ① 受け取る（install）：変わったファイルを**全部**（本体・アプリ・公式サイト・絵）。1つでも足りなければ入れかわらない（前の版がそのまま動く・次に続きから）
//     はじめて入るときだけは本体だけで動きはじめ、残りは画面（portal/device.js の downloadAll）が裏で取る
//   ② 中身を確かめる：取ったファイルのハッシュが一覧と同じかを見る。配った直後は、GitHub Pages の途中の置き場から古いファイルが来ることがある
//     （前はそれを「新しい」と札を付けて保存していた）→ 取るときの URL にハッシュを付ける（?x2h=…＝途中の置き場の古いものに当たらない）
//   ③ 保存の鍵＝パス＋ハッシュ：前の版と新しい版のファイルが、同じ箱の中で混ざらない（入れかえで移す・消すの途中で止まっても壊れない）
//   ④ アプリ・公式サイトは、全部そろっていないのに通信できないときは「まだ入っていません」を出す（半分だけで開いて止まらないように）
//
// ・一覧 FILES＝{ パス: [中身のハッシュ（SHA-256 の先頭12けた）, 組, 大きさ] }。組：
//     shell   … 起動に要るプログラムと、タイトルまでの絵（はじめて入れるときに保存する）
//     app:<x> … アプリ
//     sites   … 公式サイト（NGX・ISHIDA Production）と、サイトが使う絵
//     lazy    … 大きな絵など
// ・新しい版は「待機」する。画面で「更新する」を押す（message 'skip'）か、ぜんぶ閉じて開き直すと入れかわる
// ★★ 2026-12-15 ご指摘「更新するを押す前にダウンロードが始まっている」：新しい版の受け取り（install）は、画面で「更新する」を押してから。
//   押すと画面（core/swc.js の beginUpdate）が箱 x2-go に go（押した時刻）を書く → この SW はそれを見てから全部を受け取り、終わると入れかわる。
//   go が無いのに受け取りが始まった（ブラウザが自分で新しい sw.js を見つけた）ときは、何も取らずにやめる（'install' held を知らせる）。
//   ただし x2-go に aware（この決まりを知っている画面＝1.11.0 から）が無い端末＝古い画面のままの端末は、前のとおり受け取る（でないと古い画面がずっと更新できない）
// ・ほかのサイトで保存するのは Google Fonts と Firebase の SDK（版つきの URL）だけ。データ・サインインの通信はさわらない
//   ★ 2026-12-07：SDK（サインインと記録のプログラム）は別の箱（x2-sdk）。前はフォントと同じ箱（60件まで）で、フォントが増えると押し出され、
//   通信できないところで起動したときにサインインできなくなることがあった。新しい版を受け取るときに、先に入れておく
const BUILD = '2026-12-31-2';
const FILES = {"apps/burst/css/burst.css":["b1947d5ec662","app:burst",90222],"apps/burst/img/bn/ex.webp":["c5602feaeab2","app:burst",109878],"apps/burst/img/bn/garden.webp":["ea2dbf3f8439","app:burst",69868],"apps/burst/img/bn/guren.webp":["17ebae80136a","app:burst",108666],"apps/burst/img/bn/hourai.webp":["8d1029bd2897","app:burst",92114],"apps/burst/img/bn/judge.webp":["3258bd476c5d","app:burst",76994],"apps/burst/img/bn/ryugu.webp":["3fa731be868f","app:burst",122338],"apps/burst/img/board/ex-aira.webp":["4c1085b6b1be","app:burst",137588],"apps/burst/img/board/ex-shion.webp":["bace18aa06fc","app:burst",153410],"apps/burst/img/board/ex-viola.webp":["83cebbf8a426","app:burst",172892],"apps/burst/img/board/garden.webp":["63bb60b78ec6","app:burst",256118],"apps/burst/img/board/guren.webp":["67bcacf478a6","app:burst",250334],"apps/burst/img/board/hourai.webp":["38a59bf2c561","app:burst",236924],"apps/burst/img/board/judge.webp":["585fe18a5234","app:burst",156396],"apps/burst/img/board/ryugu.webp":["6c1aa524b800","app:burst",194782],"apps/burst/img/boss/aira-face.webp":["69d3cb2cae97","app:burst",9768],"apps/burst/img/boss/aira-l.webp":["74110aef117d","app:burst",414810],"apps/burst/img/boss/aira.webp":["17534e341c36","app:burst",111724],"apps/burst/img/boss/astraea-face.webp":["7c0efd5dfb13","app:burst",9028],"apps/burst/img/boss/astraea-l.webp":["9c0ee523185a","app:burst",334482],"apps/burst/img/boss/astraea.webp":["d0620d53964b","app:burst",93850],"apps/burst/img/boss/gyoku-face.webp":["c6a0c01bbe9a","app:burst",9696],"apps/burst/img/boss/gyoku-l.webp":["ef2c4cf02ef5","app:burst",351110],"apps/burst/img/boss/gyoku.webp":["91002c698df5","app:burst",98302],"apps/burst/img/boss/hibana-face.webp":["056a6bc46a39","app:burst",10300],"apps/burst/img/boss/hibana-l.webp":["ead7378ce6d6","app:burst",326298],"apps/burst/img/boss/hibana.webp":["ffc849770d91","app:burst",103620],"apps/burst/img/boss/kagari-face.webp":["f17546b6351a","app:burst",9492],"apps/burst/img/boss/kagari-l.webp":["4923f1a3e461","app:burst",270280],"apps/burst/img/boss/kagari.webp":["ff8856cbaef1","app:burst",82878],"apps/burst/img/boss/mio-face.webp":["33d79b144db4","app:burst",10280],"apps/burst/img/boss/mio-l.webp":["c5c27b13123f","app:burst",358360],"apps/burst/img/boss/mio.webp":["57c8fc13108f","app:burst",112788],"apps/burst/img/boss/noctilia-face.webp":["340a4f24959b","app:burst",11174],"apps/burst/img/boss/noctilia-l.webp":["99f96d713412","app:burst",531692],"apps/burst/img/boss/noctilia.webp":["3921ad36a914","app:burst",141126],"apps/burst/img/boss/ruka-face.webp":["7e9ac69c65a0","app:burst",9368],"apps/burst/img/boss/ruka-l.webp":["978f6fcfa88e","app:burst",323076],"apps/burst/img/boss/ruka.webp":["61c6fd317591","app:burst",104386],"apps/burst/img/boss/shien-face.webp":["a617473a825e","app:burst",10296],"apps/burst/img/boss/shien-l.webp":["20d32217ca04","app:burst",453860],"apps/burst/img/boss/shien.webp":["5ac44f5d67d6","app:burst",124472],"apps/burst/img/boss/shion-face.webp":["6fa65fc9bca9","app:burst",10184],"apps/burst/img/boss/shion-l.webp":["dbb34dd935a6","app:burst",441166],"apps/burst/img/boss/shion.webp":["cbe00926fe16","app:burst",116326],"apps/burst/img/boss/viola-face.webp":["a0a42a6eff62","app:burst",11258],"apps/burst/img/boss/viola-l.webp":["c8e8a636948f","app:burst",391918],"apps/burst/img/boss/viola.webp":["d477d1ae4c71","app:burst",102092],"apps/burst/img/boss/youhi-face.webp":["87881cac5504","app:burst",10822],"apps/burst/img/boss/youhi-l.webp":["75ca9110f90e","app:burst",444224],"apps/burst/img/boss/youhi.webp":["8c77a11f1bec","app:burst",121464],"apps/burst/img/boss/youka-face.webp":["990fdaee17a1","app:burst",11350],"apps/burst/img/boss/youka-l.webp":["0e92033ed1f7","app:burst",493828],"apps/burst/img/boss/youka.webp":["75bee9d21fd4","app:burst",130254],"apps/burst/img/enemy/bell-flare.webp":["d0517ccf135a","app:burst",30358],"apps/burst/img/enemy/bell-nova.webp":["e138ca6c9d3e","app:burst",33656],"apps/burst/img/enemy/bell-terra.webp":["09b89cb59f2e","app:burst",30406],"apps/burst/img/enemy/bell-tide.webp":["617e922b7fd9","app:burst",32638],"apps/burst/img/enemy/bell-void.webp":["f2167d82aab4","app:burst",30426],"apps/burst/img/enemy/bud-flare.webp":["dadab2e59f30","app:burst",19772],"apps/burst/img/enemy/bud-nova.webp":["498037636189","app:burst",22078],"apps/burst/img/enemy/bud-terra.webp":["0c2b57eb6791","app:burst",20298],"apps/burst/img/enemy/bud-tide.webp":["37c940fb7acd","app:burst",21896],"apps/burst/img/enemy/bud-void.webp":["cc31f8f473a2","app:burst",20348],"apps/burst/img/enemy/chochin-flare.webp":["e924b60ebf57","app:burst",24868],"apps/burst/img/enemy/chochin-nova.webp":["51c53bdf6a8f","app:burst",24704],"apps/burst/img/enemy/chochin-terra.webp":["374d3797393a","app:burst",24846],"apps/burst/img/enemy/chochin-tide.webp":["8bfe54ebe818","app:burst",30036],"apps/burst/img/enemy/chochin-void.webp":["7a286c8cc535","app:burst",24202],"apps/burst/img/enemy/cloud-flare.webp":["23e837c5a3ed","app:burst",30556],"apps/burst/img/enemy/cloud-nova.webp":["27617ea06608","app:burst",31316],"apps/burst/img/enemy/cloud-terra.webp":["20f938d5bee6","app:burst",32188],"apps/burst/img/enemy/cloud-tide.webp":["208c96d25509","app:burst",33674],"apps/burst/img/enemy/cloud-void.webp":["1dc9affd5f2d","app:burst",31034],"apps/burst/img/enemy/golem-flare.webp":["f0e2fb94a116","app:burst",26472],"apps/burst/img/enemy/golem-nova.webp":["4576f8b537f3","app:burst",30630],"apps/burst/img/enemy/golem-terra.webp":["579e04c5a3f1","app:burst",28052],"apps/burst/img/enemy/golem-tide.webp":["e334ded1d345","app:burst",30226],"apps/burst/img/enemy/golem-void.webp":["a8c1aab5f410","app:burst",26948],"apps/burst/img/enemy/hidane-flare.webp":["6fae21a817ea","app:burst",14876],"apps/burst/img/enemy/hidane-nova.webp":["03390a1601ac","app:burst",18540],"apps/burst/img/enemy/hidane-terra.webp":["d7ba19e84372","app:burst",16862],"apps/burst/img/enemy/hidane-tide.webp":["758af7081bbc","app:burst",16334],"apps/burst/img/enemy/hidane-void.webp":["8d1755b93783","app:burst",16656],"apps/burst/img/enemy/hinoko-flare.webp":["512dbbfe5fd0","app:burst",22710],"apps/burst/img/enemy/hinoko-nova.webp":["2071a9562174","app:burst",26926],"apps/burst/img/enemy/hinoko-terra.webp":["112b0a969560","app:burst",25356],"apps/burst/img/enemy/hinoko-tide.webp":["cc40d690a31b","app:burst",24398],"apps/burst/img/enemy/hinoko-void.webp":["83aeaa961e1c","app:burst",24150],"apps/burst/img/enemy/kaja-flare.webp":["d9fbddd3ecc9","app:burst",22480],"apps/burst/img/enemy/kaja-nova.webp":["1a626476a7f1","app:burst",28476],"apps/burst/img/enemy/kaja-terra.webp":["da212a465ef6","app:burst",26062],"apps/burst/img/enemy/kaja-tide.webp":["201717e4dcc9","app:burst",25868],"apps/burst/img/enemy/kaja-void.webp":["3e5cf2faa710","app:burst",25980],"apps/burst/img/enemy/kamen-flare.webp":["511cdc01479d","app:burst",25262],"apps/burst/img/enemy/kamen-nova.webp":["9c279c4c79cb","app:burst",31204],"apps/burst/img/enemy/kamen-terra.webp":["448a9f6772da","app:burst",31964],"apps/burst/img/enemy/kamen-tide.webp":["1e74dfb5a691","app:burst",26826],"apps/burst/img/enemy/kamen-void.webp":["3373862c2649","app:burst",27458],"apps/burst/img/enemy/kani-flare.webp":["72e3c6b65e11","app:burst",33068],"apps/burst/img/enemy/kani-nova.webp":["35975b3953bf","app:burst",36192],"apps/burst/img/enemy/kani-terra.webp":["f090b0405f1b","app:burst",34230],"apps/burst/img/enemy/kani-tide.webp":["e2d6221e3af7","app:burst",38850],"apps/burst/img/enemy/kani-void.webp":["c6fde7e7764c","app:burst",33552],"apps/burst/img/enemy/kouro-flare.webp":["b4e6b2c45198","app:burst",24314],"apps/burst/img/enemy/kouro-nova.webp":["e7aaafa3cdf8","app:burst",29944],"apps/burst/img/enemy/kouro-terra.webp":["6c78eda78b3f","app:burst",28384],"apps/burst/img/enemy/kouro-tide.webp":["802a03822ae7","app:burst",27994],"apps/burst/img/enemy/kouro-void.webp":["420841ec75fb","app:burst",27688],"apps/burst/img/enemy/kurage-flare.webp":["71113f69db5f","app:burst",30690],"apps/burst/img/enemy/kurage-nova.webp":["b9348919fc29","app:burst",29822],"apps/burst/img/enemy/kurage-terra.webp":["51d94da1a2d4","app:burst",31142],"apps/burst/img/enemy/kurage-tide.webp":["b1d0de9c8e56","app:burst",37658],"apps/burst/img/enemy/kurage-void.webp":["05fc20814168","app:burst",29190],"apps/burst/img/enemy/lamp-flare.webp":["6b65948ccb3b","app:burst",21368],"apps/burst/img/enemy/lamp-nova.webp":["86da8cb7bedc","app:burst",23434],"apps/burst/img/enemy/lamp-terra.webp":["29ee3b8e6030","app:burst",21742],"apps/burst/img/enemy/lamp-tide.webp":["c5c1be622289","app:burst",23174],"apps/burst/img/enemy/lamp-void.webp":["81772fc0b367","app:burst",23072],"apps/burst/img/enemy/moth-flare.webp":["94acbb764fd3","app:burst",24678],"apps/burst/img/enemy/moth-nova.webp":["7d846e4e6647","app:burst",26298],"apps/burst/img/enemy/moth-terra.webp":["276a72b0fc91","app:burst",24860],"apps/burst/img/enemy/moth-tide.webp":["8f36df51667c","app:burst",27180],"apps/burst/img/enemy/moth-void.webp":["8b635f76f693","app:burst",25330],"apps/burst/img/enemy/shinju-flare.webp":["51de8de14163","app:burst",25756],"apps/burst/img/enemy/shinju-nova.webp":["086ec94deb2a","app:burst",25506],"apps/burst/img/enemy/shinju-terra.webp":["4db22c534c99","app:burst",25578],"apps/burst/img/enemy/shinju-tide.webp":["7301d164e496","app:burst",29406],"apps/burst/img/enemy/shinju-void.webp":["d27c3f5ce37d","app:burst",24738],"apps/burst/img/enemy/tako-flare.webp":["4fbb7a05ee20","app:burst",26690],"apps/burst/img/enemy/tako-nova.webp":["63242444e685","app:burst",26930],"apps/burst/img/enemy/tako-terra.webp":["c14cd9f9e454","app:burst",26770],"apps/burst/img/enemy/tako-tide.webp":["cb0728fcbd14","app:burst",32588],"apps/burst/img/enemy/tako-void.webp":["b1d763f52bb8","app:burst",26804],"apps/burst/img/enemy/tatsu-flare.webp":["af2c9130f8c6","app:burst",28650],"apps/burst/img/enemy/tatsu-nova.webp":["0dfc93ecd7fd","app:burst",28768],"apps/burst/img/enemy/tatsu-terra.webp":["f3bfc9712f9a","app:burst",28756],"apps/burst/img/enemy/tatsu-tide.webp":["a128ed06ffd6","app:burst",34094],"apps/burst/img/enemy/tatsu-void.webp":["16b470685013","app:burst",28242],"apps/burst/img/enemy/yougan-flare.webp":["b2e11cad068f","app:burst",20968],"apps/burst/img/enemy/yougan-nova.webp":["893f598c7896","app:burst",25646],"apps/burst/img/enemy/yougan-terra.webp":["6465bace4fcf","app:burst",23036],"apps/burst/img/enemy/yougan-tide.webp":["4af6bf31dd10","app:burst",22354],"apps/burst/img/enemy/yougan-void.webp":["781125c750c5","app:burst",22572],"apps/burst/img/icon/el-flare.webp":["ef94dd171fe3","app:burst",4266],"apps/burst/img/icon/el-nova.webp":["cf3a23a3f031","app:burst",4370],"apps/burst/img/icon/el-terra.webp":["9af0fc041247","app:burst",4392],"apps/burst/img/icon/el-tide.webp":["1e6c0e1c2472","app:burst",4334],"apps/burst/img/icon/el-void.webp":["70229bdd631d","app:burst",4128],"apps/burst/img/logo.webp":["d4bc4f236922","app:burst",207054],"apps/burst/img/title-720.mp4":["db9ef343a4b7","app:burst",3472951],"apps/burst/index.html":["ae3b0016b929","app:burst",8310],"apps/burst/js/data.js":["fb831567afb1","app:burst",25334],"apps/burst/js/draw.js":["0928c8a2ba55","app:burst",98090],"apps/burst/js/engine.js":["949385f96dc3","app:burst",71781],"apps/burst/js/find.js":["4e2d7a434fca","app:burst",8715],"apps/burst/js/hud.js":["78614a700892","app:burst",25913],"apps/burst/js/intro.js":["ed53d02392ea","app:burst",6345],"apps/burst/js/main.js":["96073ea52f2f","app:burst",1736],"apps/burst/js/multi.js":["b9229aa8d608","app:burst",32584],"apps/burst/js/save.js":["a5f73b7c9b0b","app:burst",16962],"apps/burst/js/screens.js":["3a7e8a7f9b69","app:burst",55022],"apps/burst/js/sound.js":["511ce630932f","app:burst",32384],"apps/burst/js/stages.js":["75226d4e2f14","app:burst",76280],"apps/cadenza/css/cadenza.css":["3560974e25db","app:cadenza",60047],"apps/cadenza/img/block/flare-0.webp":["8f92c42f5d0e","app:cadenza",3278],"apps/cadenza/img/block/flare-1.webp":["f2ac747b54df","app:cadenza",3338],"apps/cadenza/img/block/flare-2.webp":["3e488ace4c9f","app:cadenza",3736],"apps/cadenza/img/block/nova-0.webp":["2b1ce43f4dd2","app:cadenza",3572],"apps/cadenza/img/block/nova-1.webp":["b731b4ea72f6","app:cadenza",3620],"apps/cadenza/img/block/nova-2.webp":["481659ce8cf5","app:cadenza",3936],"apps/cadenza/img/block/terra-0.webp":["443bf1491d32","app:cadenza",3280],"apps/cadenza/img/block/terra-1.webp":["09e26a70d02f","app:cadenza",3410],"apps/cadenza/img/block/terra-2.webp":["0e2e633f5b12","app:cadenza",3632],"apps/cadenza/img/block/tide-0.webp":["3316723eb8e2","app:cadenza",3348],"apps/cadenza/img/block/tide-1.webp":["b5637d68252f","app:cadenza",3452],"apps/cadenza/img/block/tide-2.webp":["622110116cb1","app:cadenza",3736],"apps/cadenza/img/block/void-0.webp":["d15add2a7360","app:cadenza",3204],"apps/cadenza/img/block/void-1.webp":["32a729a715b5","app:cadenza",3352],"apps/cadenza/img/block/void-2.webp":["e342395d50be","app:cadenza",3566],"apps/cadenza/img/boss/musicbox-a.webp":["308faeb3d6fb","app:cadenza",89602],"apps/cadenza/img/boss/musicbox-ko.webp":["afe83466d364","app:cadenza",78624],"apps/cadenza/img/boss/musicbox-n.webp":["0325cb3213d3","app:cadenza",70984],"apps/cadenza/img/chibi/chihiro-fly.webp":["9f0a535d2088","app:cadenza",8660],"apps/cadenza/img/chibi/chihiro-ko.webp":["a0fa4167fcaa","app:cadenza",15642],"apps/cadenza/img/chibi/chihiro-ready.webp":["d60d2767e564","app:cadenza",9340],"apps/cadenza/img/chibi/chihiro-win.webp":["b630dc5b6d7f","app:cadenza",15024],"apps/cadenza/img/chibi/mana-fly.webp":["e026ee81af3b","app:cadenza",11070],"apps/cadenza/img/chibi/mana-ko.webp":["1235a232b128","app:cadenza",13862],"apps/cadenza/img/chibi/mana-ready.webp":["9398d5e1ac92","app:cadenza",11668],"apps/cadenza/img/chibi/mana-win.webp":["d59b28db5ca0","app:cadenza",12770],"apps/cadenza/img/chibi/mana-xmas-fly.webp":["f9d3bb6754fc","app:cadenza",13054],"apps/cadenza/img/chibi/mana-xmas-ko.webp":["e4f9665def07","app:cadenza",15396],"apps/cadenza/img/chibi/mana-xmas-ready.webp":["1a780152534f","app:cadenza",13528],"apps/cadenza/img/chibi/mana-xmas-win.webp":["c722afcab3a5","app:cadenza",15478],"apps/cadenza/img/chibi/miduki-fly.webp":["d9ac0a4ef7d4","app:cadenza",11588],"apps/cadenza/img/chibi/miduki-ko.webp":["0c6c26e10ec3","app:cadenza",14422],"apps/cadenza/img/chibi/miduki-ready.webp":["e4767d29f6f1","app:cadenza",11890],"apps/cadenza/img/chibi/miduki-win.webp":["73872e2d6502","app:cadenza",14294],"apps/cadenza/img/chibi/miduki-xmas-fly.webp":["77061becd3f1","app:cadenza",11478],"apps/cadenza/img/chibi/miduki-xmas-ko.webp":["6aad80bf83de","app:cadenza",14636],"apps/cadenza/img/chibi/miduki-xmas-ready.webp":["641cdc9185b3","app:cadenza",11704],"apps/cadenza/img/chibi/miduki-xmas-win.webp":["e9af8c0274f0","app:cadenza",13834],"apps/cadenza/img/chibi/minase-fly.webp":["99de3d31645c","app:cadenza",11986],"apps/cadenza/img/chibi/minase-ko.webp":["3d65a3bc2427","app:cadenza",15714],"apps/cadenza/img/chibi/minase-ready.webp":["8f1feed23ff7","app:cadenza",14292],"apps/cadenza/img/chibi/minase-win.webp":["9dbc3ec69a59","app:cadenza",14688],"apps/cadenza/img/chibi/rion-fly.webp":["5b47affb8ba6","app:cadenza",13852],"apps/cadenza/img/chibi/rion-ko.webp":["0759ae7543e1","app:cadenza",16286],"apps/cadenza/img/chibi/rion-ready.webp":["4dcec3000d7e","app:cadenza",14026],"apps/cadenza/img/chibi/rion-win.webp":["beb674cb71d5","app:cadenza",16502],"apps/cadenza/img/chibi/sana-fly.webp":["a95f477bbc14","app:cadenza",11770],"apps/cadenza/img/chibi/sana-ko.webp":["e8f76fe2bba5","app:cadenza",14338],"apps/cadenza/img/chibi/sana-ready.webp":["2df0f333113d","app:cadenza",11670],"apps/cadenza/img/chibi/sana-win.webp":["d5f492475d6f","app:cadenza",14226],"apps/cadenza/img/chibi/sui-fly.webp":["fbdba4b335f8","app:cadenza",14266],"apps/cadenza/img/chibi/sui-ko.webp":["e3f303f1d281","app:cadenza",19164],"apps/cadenza/img/chibi/sui-ready.webp":["978854ef66fc","app:cadenza",15774],"apps/cadenza/img/chibi/sui-win.webp":["5d075686778d","app:cadenza",18638],"apps/cadenza/img/chibi/takina-fly.webp":["deb2b679b4fd","app:cadenza",7452],"apps/cadenza/img/chibi/takina-ko.webp":["88745de13b7b","app:cadenza",14988],"apps/cadenza/img/chibi/takina-ready.webp":["43f98a9db738","app:cadenza",10498],"apps/cadenza/img/chibi/takina-win.webp":["066b2b122a55","app:cadenza",15382],"apps/cadenza/img/chibi/yuduki-fly.webp":["05d437266c4c","app:cadenza",12868],"apps/cadenza/img/chibi/yuduki-ko.webp":["d37e6d6ebf95","app:cadenza",15928],"apps/cadenza/img/chibi/yuduki-ready.webp":["602c31dae56a","app:cadenza",13684],"apps/cadenza/img/chibi/yuduki-win.webp":["410c5bac5ca5","app:cadenza",16820],"apps/cadenza/img/chibi/yuduki-xmas-fly.webp":["c3388fa49911","app:cadenza",13246],"apps/cadenza/img/chibi/yuduki-xmas-ko.webp":["cb5bdb59a8b6","app:cadenza",16442],"apps/cadenza/img/chibi/yuduki-xmas-ready.webp":["ed4f322f03c4","app:cadenza",14070],"apps/cadenza/img/chibi/yuduki-xmas-win.webp":["2b47d3ab15cf","app:cadenza",17016],"apps/cadenza/img/chibi/yuzuha-fly.webp":["7139e1f9414c","app:cadenza",10224],"apps/cadenza/img/chibi/yuzuha-ko.webp":["76b614ea698e","app:cadenza",14058],"apps/cadenza/img/chibi/yuzuha-ready.webp":["2edd4f857f10","app:cadenza",10876],"apps/cadenza/img/chibi/yuzuha-win.webp":["63fea9cd9185","app:cadenza",11906],"apps/cadenza/img/enemy/bat-a.webp":["f720d12a894b","app:cadenza",10416],"apps/cadenza/img/enemy/bat-ko.webp":["c6c284437144","app:cadenza",6230],"apps/cadenza/img/enemy/bat-n.webp":["d51b06e5ce51","app:cadenza",7522],"apps/cadenza/img/enemy/cymbal-a.webp":["92615f2e9393","app:cadenza",13814],"apps/cadenza/img/enemy/cymbal-ko.webp":["e4e2191a062b","app:cadenza",9262],"apps/cadenza/img/enemy/cymbal-n.webp":["060c2b6fe275","app:cadenza",10744],"apps/cadenza/img/enemy/metro-a.webp":["4cfb00433383","app:cadenza",11526],"apps/cadenza/img/enemy/metro-ko.webp":["ff2286828e38","app:cadenza",6850],"apps/cadenza/img/enemy/metro-n.webp":["77ef6a72a14c","app:cadenza",9434],"apps/cadenza/img/enemy/onpu-a.webp":["af39467b9c18","app:cadenza",10016],"apps/cadenza/img/enemy/onpu-ko.webp":["2dc2c9ca99de","app:cadenza",6550],"apps/cadenza/img/enemy/onpu-n.webp":["52c3201e3b22","app:cadenza",7000],"apps/cadenza/img/floor-boss.webp":["1afd72c64a01","app:cadenza",53592],"apps/cadenza/img/floor-pop.webp":["04662982af17","app:cadenza",22136],"apps/cadenza/img/icon/cmd-atk.webp":["e386f0bc11f5","app:cadenza",4794],"apps/cadenza/img/icon/cmd-clr.webp":["9278174412c8","app:cadenza",4332],"apps/cadenza/img/icon/cmd-def.webp":["135f0884df73","app:cadenza",4880],"apps/cadenza/img/icon/cmd-heal.webp":["f2a0b3d38ce8","app:cadenza",4522],"apps/cadenza/img/icon/el-flare.webp":["ef94dd171fe3","app:cadenza",4266],"apps/cadenza/img/icon/el-nova.webp":["cf3a23a3f031","app:cadenza",4370],"apps/cadenza/img/icon/el-terra.webp":["9af0fc041247","app:cadenza",4392],"apps/cadenza/img/icon/el-tide.webp":["1e6c0e1c2472","app:cadenza",4334],"apps/cadenza/img/icon/el-void.webp":["70229bdd631d","app:cadenza",4128],"apps/cadenza/img/icon/role-atk.webp":["be23d1f91f19","app:cadenza",4368],"apps/cadenza/img/icon/role-def.webp":["3c95d59dee21","app:cadenza",4550],"apps/cadenza/img/icon/role-heal.webp":["923a56678893","app:cadenza",4330],"apps/cadenza/img/icon/role-sht.webp":["ff555b0b2fb4","app:cadenza",6106],"apps/cadenza/img/icon/role-sup.webp":["e27110c61427","app:cadenza",4472],"apps/cadenza/img/icon/type-pie.webp":["61bb9ea60376","app:cadenza",4228],"apps/cadenza/img/icon/type-ref.webp":["fa83fd788eaf","app:cadenza",4220],"apps/cadenza/img/icon/ult.webp":["faf4dedce966","app:cadenza",18924],"apps/cadenza/img/logo.webp":["dbf9c553fcd1","app:cadenza",111486],"apps/cadenza/index.html":["690147e15d6f","app:cadenza",8138],"apps/cadenza/js/battle.js":["faa68ff0f9f6","app:cadenza",55553],"apps/cadenza/js/data.js":["55823bebac9e","app:cadenza",36442],"apps/cadenza/js/draw.js":["8bd0d1c6a817","app:cadenza",21496],"apps/cadenza/js/hud.js":["ac65d2a86ec0","app:cadenza",20445],"apps/cadenza/js/main.js":["1be8aed74aa5","app:cadenza",1174],"apps/cadenza/js/save.js":["ef7be4755371","app:cadenza",8638],"apps/cadenza/js/screens.js":["db8673ee655e","app:cadenza",41346],"apps/cadenza/js/sound.js":["aa2a789af9e4","app:cadenza",17637],"apps/chainparty/css/front.css":["9ac5039d8466","app:chainparty",24020],"apps/chainparty/css/style.css":["81226b42aab6","app:chainparty",43826],"apps/chainparty/img/logo.webp":["5a0e87fa4c2a","app:chainparty",47792],"apps/chainparty/index.html":["c40fcb5a4e7a","app:chainparty",13031],"apps/chainparty/js/chain-front.js":["214d43eb7e16","app:chainparty",26209],"apps/chainparty/js/game.js":["258a816f275f","app:chainparty",87423],"apps/chainparty/js/online.js":["2b4e5da86333","app:chainparty",4035],"apps/derby/css/md-buy.css":["cbe79519f81d","app:derby",24584],"apps/derby/css/md.css":["3774458cc176","app:derby",83447],"apps/derby/img/dirt-day.webp":["528eefc49445","app:derby",57368],"apps/derby/img/dirt-eve.webp":["96e6748c6b0a","app:derby",60606],"apps/derby/img/night.webp":["c1e4e59c444b","app:derby",52244],"apps/derby/img/paddock.webp":["a4684d5fe20e","app:derby",132820],"apps/derby/img/turf-day.webp":["0daad6292569","app:derby",69698],"apps/derby/img/turf-eve.webp":["865b636578d6","app:derby",80690],"apps/derby/index.html":["906c95c53276","app:derby",7004],"apps/derby/js/g1-horse.bin":["1b09de76b68f","app:derby",293550],"apps/derby/js/g1-horse.js":["eb695c141362","app:derby",14809],"apps/derby/js/g1-stage.js":["96c7622b372b","app:derby",76757],"apps/derby/js/g1-star.js":["bc00e2fc997f","app:derby",45568],"apps/derby/js/md-ai.js":["57224652bcd2","app:derby",7926],"apps/derby/js/md-bet.js":["4e1d0f633773","app:derby",40856],"apps/derby/js/md-buy.js":["bdc6de2ead03","app:derby",45674],"apps/derby/js/md-data.js":["506d261cd203","app:derby",12172],"apps/derby/js/md-g2.js":["3f781dcd6719","app:derby",6644],"apps/derby/js/md-help.js":["d1ace080472f","app:derby",19214],"apps/derby/js/md-intro.js":["074311751acf","app:derby",46420],"apps/derby/js/md-net.js":["3c67f279ef56","app:derby",25337],"apps/derby/js/md-race.js":["13c2f0d78733","app:derby",32346],"apps/derby/js/md-ui.js":["55eadd4df4d0","app:derby",120159],"apps/derby/snd/g1.m4a":["ce83397c237e","app:derby",199807],"apps/derby/snd/star.m4a":["fd7011db117d","app:derby",244058],"apps/guraplate/css/style.css":["c8fa3f7977fd","app:guraplate",9865],"apps/guraplate/css/xevarion.css":["8051f56c13e8","app:guraplate",29237],"apps/guraplate/img/logo.webp":["b188470c5663","app:guraplate",45022],"apps/guraplate/index.html":["e864d2721633","app:guraplate",6812],"apps/guraplate/js/account.js":["f5976c39805a","app:guraplate",5245],"apps/guraplate/js/audio.js":["67b9050447e4","app:guraplate",5338],"apps/guraplate/js/bgm.js":["695d8677b589","app:guraplate",10874],"apps/guraplate/js/game.js":["21ae6a773005","app:guraplate",36278],"apps/guraplate/js/physics.js":["cd8bca61f143","app:guraplate",30128],"apps/guraplate/js/render.js":["78f562474033","app:guraplate",27479],"apps/guraplate/js/setup.js":["0278ace2ee07","app:guraplate",38046],"apps/lex/css/mcl.css":["166ddfbec407","app:lex",211178],"apps/lex/index.html":["d7ef64f5aa93","app:lex",7797],"apps/lex/js/mcl-bingo.js":["1073af2686ee","app:lex",37289],"apps/lex/js/mcl-build.js":["d01acea93856","app:lex",26171],"apps/lex/js/mcl-core.js":["ded556d29e0e","app:lex",66701],"apps/lex/js/mcl-data.js":["f5982558ddaa","app:lex",117579],"apps/lex/js/mcl-data10.js":["7c47db3aba21","app:lex",63359],"apps/lex/js/mcl-data11.js":["ad96327ff3e8","app:lex",54439],"apps/lex/js/mcl-data12.js":["012a25b3c03c","app:lex",71425],"apps/lex/js/mcl-data13.js":["37ca0357b2a7","app:lex",164918],"apps/lex/js/mcl-data14.js":["d44313e168ec","app:lex",29816],"apps/lex/js/mcl-data15.js":["cc5cf26039c8","app:lex",27900],"apps/lex/js/mcl-data16.js":["8bb687e2d7be","app:lex",23481],"apps/lex/js/mcl-data17.js":["1016e548770f","app:lex",25259],"apps/lex/js/mcl-data18.js":["48aa37377815","app:lex",102426],"apps/lex/js/mcl-data19.js":["442964c3ece0","app:lex",65658],"apps/lex/js/mcl-data2.js":["b4f5cea5c21c","app:lex",117622],"apps/lex/js/mcl-data3.js":["926d445c6556","app:lex",110368],"apps/lex/js/mcl-data4.js":["21b3444494bb","app:lex",87644],"apps/lex/js/mcl-data5.js":["5c8e19f3f947","app:lex",92289],"apps/lex/js/mcl-data6.js":["2a62a4517cd3","app:lex",98181],"apps/lex/js/mcl-data7.js":["fd3e640d26d7","app:lex",108461],"apps/lex/js/mcl-data8.js":["2644e5dacf6d","app:lex",104877],"apps/lex/js/mcl-data9.js":["59718e1eaec7","app:lex",95024],"apps/lex/js/mcl-eng-fig.js":["481544632263","app:lex",4164],"apps/lex/js/mcl-eng.js":["dd24b287926e","app:lex",71474],"apps/lex/js/mcl-eng2.js":["cdc7d8f128ac","app:lex",52580],"apps/lex/js/mcl-eng3.js":["177af61e02dd","app:lex",42236],"apps/lex/js/mcl-expr.js":["e1936511f1d0","app:lex",9709],"apps/lex/js/mcl-fig.js":["bf8ddfaf38d0","app:lex",25996],"apps/lex/js/mcl-fig2.js":["32c8e53f217c","app:lex",18074],"apps/lex/js/mcl-fig3.js":["3e37a0dc11d7","app:lex",14331],"apps/lex/js/mcl-fig4.js":["a1df08634259","app:lex",18285],"apps/lex/js/mcl-fig5.js":["7a2fbdabd867","app:lex",15740],"apps/lex/js/mcl-fig6.js":["1fb1b6e1b924","app:lex",4709],"apps/lex/js/mcl-fig7.js":["544f9f89e3f6","app:lex",17281],"apps/lex/js/mcl-gas.js":["80e444e90dea","app:lex",37078],"apps/lex/js/mcl-geo-fig.js":["50d9847303cb","app:lex",19388],"apps/lex/js/mcl-geo.js":["527b63845a11","app:lex",83682],"apps/lex/js/mcl-geo2.js":["033b6cb5c3b8","app:lex",66273],"apps/lex/js/mcl-geo3.js":["c30288c11b74","app:lex",39761],"apps/lex/js/mcl-phy-fig.js":["df9b5c65f2d8","app:lex",12406],"apps/lex/js/mcl-phy-fig2.js":["faa58fdb9172","app:lex",34668],"apps/lex/js/mcl-phy.js":["55f7f495e16f","app:lex",78867],"apps/lex/js/mcl-phy2.js":["b96f5ee46392","app:lex",68974],"apps/lex/js/mcl-phy3.js":["9bbd8caa995e","app:lex",65251],"apps/lex/js/mcl-phy4.js":["3575cd3aa4c5","app:lex",42742],"apps/lex/js/mcl-phy5.js":["8d480f1a0cca","app:lex",42553],"apps/lex/js/mcl-route.js":["84daa8b2b8ff","app:lex",74546],"apps/lex/js/mcl-sa-kit.js":["823fbba1ae65","app:lex",30059],"apps/lex/js/mcl-sa.js":["9edd23ce2c4c","app:lex",38829],"apps/lex/js/mcl-subj.js":["17b1ea3612f5","app:lex",15895],"apps/lex/js/mcl-ui.js":["4925b1e55c0a","app:lex",250011],"apps/link/css/link.css":["7b9a3e428ceb","app:link",35227],"apps/link/index.html":["924ef8b7671e","app:link",3138],"apps/link/js/main.js":["fed5d9f12882","app:link",72447],"apps/link/js/qr.js":["87f269a6cc87","app:link",8171],"apps/link/js/scan.js":["4eedf5aff24c","app:link",13075],"apps/link/js/suggest.js":["2237cef76bca","app:link",4542],"apps/music/css/mini.css":["a03bf2a02a03","app:music",9572],"apps/music/css/music.css":["1d86e9fc82ee","app:music",47975],"apps/music/index.html":["202c52fb2ff1","app:music",3236],"apps/music/js/add.js":["1ea73580c60a","app:music",30884],"apps/music/js/app.js":["b8db7c534c9a","app:music",28410],"apps/music/js/beam.js":["8f2eeeb01abd","app:music",9243],"apps/music/js/hbar.js":["edd38296ea8d","app:music",2850],"apps/music/js/info.js":["e32627e5df0d","app:music",17066],"apps/music/js/live.js":["981e40cccd10","app:music",11228],"apps/music/js/lyric.js":["43efda96f063","app:music",7019],"apps/music/js/main.js":["22c54c637c6c","app:music",236],"apps/music/js/nap.js":["b69ca0eb46fb","app:music",4971],"apps/music/js/now.js":["4b12fb93817f","app:music",20395],"apps/music/js/sound.js":["06aa5839b96a","app:music",19205],"apps/music/js/ui.js":["ff6c90e6f211","app:music",15395],"apps/music/lib/api.js":["99a3287aab8a","app:music",8254],"apps/music/lib/art.js":["c962d6407680","app:music",7271],"apps/music/lib/beam.js":["c84a630dfdbe","app:music",19283],"apps/music/lib/db.js":["bf0f650d7cef","app:music",2573],"apps/music/lib/eq.js":["cc60c7bdc3b6","app:music",3311],"apps/music/lib/flow.js":["219b45a05bd4","app:music",1987],"apps/music/lib/hall.js":["a7d5b1ac3e07","app:music",4846],"apps/music/lib/loud.js":["e5395c53fb7d","app:music",7693],"apps/music/lib/media.js":["3662b2fd3e0d","app:music",22321],"apps/music/lib/mini.js":["7df70e284327","app:music",3239],"apps/music/lib/pcm.js":["c47cd1c992fd","app:music",13691],"apps/music/lib/player.js":["3f12707782cb","app:music",45035],"apps/music/lib/pop.js":["9f0fb5358076","app:music",9794],"apps/music/lib/songs.js":["5d7f28bb08b8","app:music",21699],"apps/music/lib/tags.js":["aec5e7bef8c9","app:music",11088],"apps/music/lib/zip.js":["bd5022dc1589","app:music",3528],"apps/quiz/css/quiz.css":["08807886dfbb","app:quiz",92599],"apps/quiz/index.html":["f10ae4589dcb","app:quiz",4756],"apps/quiz/js/quiz-account.js":["0154498e9e6d","app:quiz",6244],"apps/quiz/js/quiz-chem.js":["b27276df66e9","app:quiz",6064],"apps/quiz/js/quiz-data.js":["de42a1380293","app:quiz",14581],"apps/quiz/js/quiz-fx.js":["6636aa9e5041","app:quiz",23983],"apps/quiz/js/quiz-host.js":["394a8d34251a","app:quiz",35466],"apps/quiz/js/quiz-online.js":["a3700406cb2f","app:quiz",44478],"apps/quiz/js/quiz-pad.js":["f2771d7529e6","app:quiz",21358],"apps/quiz/js/quiz-play.js":["755032ad1989","app:quiz",63484],"apps/quiz/js/quiz-qdata.js":["19bf090cfc81","app:quiz",304200],"apps/quiz/js/quiz-qdata2.js":["6917c5b0ca17","app:quiz",223311],"apps/quiz/js/quiz-result.js":["38440dd5b365","app:quiz",20993],"apps/quiz/js/quiz-ui.js":["68ad3d660d83","app:quiz",57450],"apps/quiz/js/quiz-yama.js":["463ab283b905","app:quiz",21050],"apps/shift/css/front.css":["ec5d48fc2108","app:shift",22481],"apps/shift/css/shift.css":["f8769a5e9537","app:shift",56028],"apps/shift/img/logo.webp":["802fd7023848","app:shift",33834],"apps/shift/index.html":["dbe1b9962916","app:shift",9367],"apps/shift/js/shift-account.js":["7b874321c5f2","app:shift",4468],"apps/shift/js/shift-ai.js":["09c009dffcf5","app:shift",12683],"apps/shift/js/shift-core.js":["aae085c32804","app:shift",27195],"apps/shift/js/shift-front.js":["35c554857154","app:shift",26233],"apps/shift/js/shift-ui.js":["a821e38e1c32","app:shift",85606],"apps/xevynar/css/xevynar.css":["de2e2650105a","app:xevynar",28158],"apps/xevynar/img/bg.webp":["43d67acf4083","app:xevynar",20736],"apps/xevynar/img/keiba.webp":["2fb10154fa3e","app:xevynar",30694],"apps/xevynar/img/mark.webp":["3ec094000495","app:xevynar",16402],"apps/xevynar/index.html":["818824ef8471","app:xevynar",1747],"apps/xevynar/js/features.js":["2ade85b60452","app:xevynar",643],"apps/xevynar/js/main.js":["6a6bfa28173f","app:xevynar",2410],"apps/xevynar/js/ui.js":["af9adf1a8186","app:xevynar",4479],"apps/xevynar/keiba/bets.js":["d435f28caedc","app:xevynar",5309],"apps/xevynar/keiba/engine.js":["5015ef8987c7","app:xevynar",16434],"apps/xevynar/keiba/keiba.js":["14b42c05aa20","app:xevynar",34384],"apps/xevynar/keiba/model.json":["56048505a3bd","app:xevynar",21076],"apps/xevynar/keiba/why.js":["34532cb7486f","app:xevynar",8014],"apps/yacht/css/yacht.css":["71c5f261bd80","app:yacht",68769],"apps/yacht/img/logo.webp":["e8773d090eeb","app:yacht",76310],"apps/yacht/index.html":["7e7c138c41dd","app:yacht",5595],"apps/yacht/js/account.js":["4f14b5f07136","app:yacht",8580],"apps/yacht/js/audio.js":["f1a626c4ba9c","app:yacht",5992],"apps/yacht/js/bgm.js":["84423f70ad9c","app:yacht",11616],"apps/yacht/js/dice3d.js":["8f2b336b16d6","app:yacht",86392],"apps/yacht/js/game.js":["bac82eed42a7","app:yacht",36935],"apps/yacht/js/howto.js":["e51466acdb96","app:yacht",10368],"apps/yacht/js/rules.js":["08d367552cf3","app:yacht",13058],"apps/yacht/js/setup.js":["92a53a56e206","app:yacht",37971],"assets/apps/burst-192.webp":["1e4fc1ad816e","shell",20564],"assets/apps/burst-96.webp":["29cc9479a3b6","lazy",6390],"assets/apps/cadenza-192.webp":["270c59601308","shell",10798],"assets/apps/cadenza-96.webp":["a9b78be3ea5a","lazy",3632],"assets/apps/chain-192.webp":["c5d28091aa43","shell",16204],"assets/apps/chain-96.webp":["e12e6d1192a4","lazy",5034],"assets/apps/derby-192.webp":["7544ebdea210","shell",17290],"assets/apps/derby-96.webp":["4365a8d90f5f","lazy",5224],"assets/apps/gura-192.webp":["44d449381c31","shell",14676],"assets/apps/gura-96.webp":["58f59c96f850","lazy",4786],"assets/apps/ishida-192.webp":["d541f57c9004","shell",1910],"assets/apps/ishida-96.webp":["aee792f31436","sites",820],"assets/apps/lex-192.webp":["5b16e9bb67cc","shell",5372],"assets/apps/lex-96.webp":["e02e75b83497","sites",2052],"assets/apps/link-192.webp":["ea2b0d817045","shell",4920],"assets/apps/link-96.webp":["fa6d24da65a7","lazy",1990],"assets/apps/music-192.webp":["841357a28d4b","shell",5684],"assets/apps/music-96.webp":["fea255644ee3","lazy",2236],"assets/apps/ngx-192.webp":["5f3628004818","shell",2448],"assets/apps/ngx-96.webp":["ccc338883c9a","sites",1006],"assets/apps/quiz-192.webp":["5545f6217910","shell",5754],"assets/apps/quiz-96.webp":["15f70040ff76","lazy",2486],"assets/apps/shift-192.webp":["40779b3fc3bc","shell",11558],"assets/apps/shift-96.webp":["6d110a0d3ac4","lazy",4112],"assets/apps/xevynar-192.webp":["04658ad647d6","shell",5144],"assets/apps/xevynar-96.webp":["7dca4898d464","lazy",1860],"assets/apps/yacht-192.webp":["d7fdb1d0733f","shell",16114],"assets/apps/yacht-96.webp":["0c0d19c226db","lazy",5200],"assets/brand/app-icon-256.webp":["51e1e04149d4","shell",13946],"assets/brand/icon-180.png":["dc772935ee57","shell",39608],"assets/brand/icon-192.png":["85b47459352c","lazy",46270],"assets/brand/icon-512.png":["429093f46af9","lazy",272212],"assets/brand/icon-64.png":["5d518b1c4b39","shell",7381],"assets/brand/icon-maskable-512.png":["f05e32b172c1","lazy",191466],"assets/brand/ishida-on-dark-480.webp":["a0a5f86b303a","shell",17278],"assets/brand/kawagani-on-dark-480.webp":["e3edae3e501f","shell",15512],"assets/brand/logo-card-640.webp":["35d9653f5309","sites",20350],"assets/brand/mark-256.webp":["af6928b6057c","shell",17616],"assets/brand/mark-512.webp":["06a3881d57eb","sites",39950],"assets/brand/ngx-on-dark-480.webp":["c635de09d51e","shell",27050],"assets/brand/studiodoga-on-dark-480.webp":["5be2c4fa7cfd","shell",16300],"assets/brand/wordmark-navy-560.webp":["5c6cc35f2d11","shell",13468],"assets/chara/chihiro/banner-470.webp":["97fce0dad402","lazy",56954],"assets/chara/chihiro/banner-940.webp":["068210e3fc56","lazy",159018],"assets/chara/chihiro/face-256.webp":["5481eb9b227d","shell",17174],"assets/chara/chihiro/face-96.webp":["d82aa6a4ec95","shell",3018],"assets/chara/chihiro/full-1024.webp":["94b0703d9875","shell",72834],"assets/chara/chihiro/full-1672.webp":["ee0ac31c4d5f","lazy",179608],"assets/chara/chihiro/wide-1600.webp":["1834a5d9ff8c","lazy",237504],"assets/chara/chihiro/wide-800.webp":["ba55b3f16006","lazy",81378],"assets/chara/mana/banner-470.webp":["3eda2d3b155c","lazy",50134],"assets/chara/mana/banner-940.webp":["20a8badc0e01","lazy",145596],"assets/chara/mana/face-256.webp":["0270cab45cde","shell",18314],"assets/chara/mana/face-96.webp":["a294031ec2d6","shell",2994],"assets/chara/mana/full-1024.webp":["dc7dc39e8f77","shell",62600],"assets/chara/mana/full-1672.webp":["cc1cc40b42e3","lazy",166770],"assets/chara/mana/wide-1600.webp":["8cb945984011","lazy",182922],"assets/chara/mana/wide-800.webp":["1e072d8ddc85","lazy",66276],"assets/chara/mana-xmas/banner-470.webp":["da3915f0aa68","lazy",73440],"assets/chara/mana-xmas/banner-940.webp":["5cbd6870fc15","lazy",206520],"assets/chara/mana-xmas/face-256.webp":["720356a8c248","lazy",19918],"assets/chara/mana-xmas/face-96.webp":["85216cb2605a","lazy",3370],"assets/chara/mana-xmas/full-1024.webp":["33e48341f67d","lazy",105476],"assets/chara/mana-xmas/full-1672.webp":["dacc55923b75","lazy",247360],"assets/chara/mana-xmas/wide-1600.webp":["9802651f107c","lazy",192948],"assets/chara/mana-xmas/wide-800.webp":["9db6d8b85a58","lazy",68162],"assets/chara/miduki/banner-470.webp":["5f5c6b9c05b0","sites",69930],"assets/chara/miduki/banner-940.webp":["6f1888c42daf","lazy",209616],"assets/chara/miduki/face-256.webp":["3afb4bdcb121","shell",25048],"assets/chara/miduki/face-96.webp":["3264c4515cca","shell",3760],"assets/chara/miduki/full-1024.webp":["35add0c39d50","shell",87802],"assets/chara/miduki/full-1672.webp":["ef6fd7c52373","lazy",233548],"assets/chara/miduki/wide-1600.webp":["a2d65f79c443","lazy",236732],"assets/chara/miduki/wide-800.webp":["13aa1b8aa63c","lazy",82752],"assets/chara/miduki-xmas/banner-470.webp":["faa85fdd0dce","lazy",70900],"assets/chara/miduki-xmas/banner-940.webp":["f2d45ce4458b","lazy",210236],"assets/chara/miduki-xmas/face-256.webp":["9e9219c73bbe","lazy",23044],"assets/chara/miduki-xmas/face-96.webp":["cfec447941af","lazy",4030],"assets/chara/miduki-xmas/full-1024.webp":["11c2cccd2373","lazy",91514],"assets/chara/miduki-xmas/full-1672.webp":["6909e69e0c35","lazy",241532],"assets/chara/miduki-xmas/wide-1600.webp":["72d163b7fd05","lazy",275924],"assets/chara/miduki-xmas/wide-800.webp":["fbd6e6c44777","lazy",93452],"assets/chara/minase/banner-470.webp":["c857c390abc8","sites",56438],"assets/chara/minase/banner-940.webp":["a87dfde7d1ea","lazy",166918],"assets/chara/minase/face-256.webp":["9425dc425cf0","shell",19558],"assets/chara/minase/face-96.webp":["efeedbadb348","shell",2976],"assets/chara/minase/full-1024.webp":["0d5a0fd398c5","shell",86268],"assets/chara/minase/full-1672.webp":["d1b9c397f788","lazy",232746],"assets/chara/minase/wide-1600.webp":["425a25d68442","lazy",204028],"assets/chara/minase/wide-800.webp":["aa1228ab44a1","lazy",71444],"assets/chara/rion/banner-470.webp":["44838248d14d","lazy",50920],"assets/chara/rion/banner-940.webp":["19629e312f2f","lazy",157146],"assets/chara/rion/face-256.webp":["fe8fdfec9050","shell",18130],"assets/chara/rion/face-96.webp":["e97acaf6d74d","shell",3106],"assets/chara/rion/full-1024.webp":["5518dd0ea70f","shell",85038],"assets/chara/rion/full-1672.webp":["b7ee8e6e47f6","lazy",217114],"assets/chara/rion/wide-1600.webp":["aadc68687859","lazy",153650],"assets/chara/rion/wide-800.webp":["6eb3b0aa0dd5","lazy",52236],"assets/chara/sana/banner-470.webp":["7c978771595f","lazy",46424],"assets/chara/sana/banner-940.webp":["b08f5b1bc700","lazy",133732],"assets/chara/sana/face-256.webp":["97d4c9d23d1f","shell",20208],"assets/chara/sana/face-96.webp":["99af09855646","shell",3376],"assets/chara/sana/full-1024.webp":["1b921214f192","shell",78396],"assets/chara/sana/full-1672.webp":["5a3de58d466c","lazy",201512],"assets/chara/sana/wide-1600.webp":["0c41d6b6006e","lazy",183780],"assets/chara/sana/wide-800.webp":["c1ca9263e21a","lazy",62582],"assets/chara/sui/banner-470.webp":["2fab82226f3c","lazy",84374],"assets/chara/sui/banner-940.webp":["3fa09d11193c","lazy",247408],"assets/chara/sui/face-256.webp":["96e6f76cfc6d","shell",24264],"assets/chara/sui/face-96.webp":["5d55929ed58b","shell",3346],"assets/chara/sui/full-1024.webp":["91dbf7c2fbe0","shell",144964],"assets/chara/sui/full-1672.webp":["4fcd5e0bc0d5","lazy",377106],"assets/chara/sui/wide-1600.webp":["c81f85305871","lazy",260702],"assets/chara/sui/wide-800.webp":["3cc51a92800f","lazy",88536],"assets/chara/takina/banner-470.webp":["613d3e0b0f2b","lazy",81560],"assets/chara/takina/banner-940.webp":["f5c05eb1eddf","lazy",239228],"assets/chara/takina/face-256.webp":["ff1ae5e16a13","shell",18152],"assets/chara/takina/face-96.webp":["7c98b2a9cd98","shell",3124],"assets/chara/takina/full-1024.webp":["9671305c3964","shell",74602],"assets/chara/takina/full-1672.webp":["8e37761b6f07","lazy",190390],"assets/chara/takina/wide-1600.webp":["6d6d22873253","lazy",189852],"assets/chara/takina/wide-800.webp":["189f25caa2be","lazy",68824],"assets/chara/yuduki/banner-470.webp":["61c136089173","lazy",51294],"assets/chara/yuduki/banner-940.webp":["cc8965f523d3","lazy",154464],"assets/chara/yuduki/face-256.webp":["5bc581f16cfd","shell",18320],"assets/chara/yuduki/face-96.webp":["a269907a53f6","shell",2886],"assets/chara/yuduki/full-1024.webp":["6085d60b807e","shell",88162],"assets/chara/yuduki/full-1672.webp":["f98a37ad1acc","lazy",228640],"assets/chara/yuduki/wide-1600.webp":["38d0e4bcf452","lazy",185748],"assets/chara/yuduki/wide-800.webp":["b2a930a78aa3","lazy",62968],"assets/chara/yuduki-xmas/banner-470.webp":["5048a856ebbd","lazy",97978],"assets/chara/yuduki-xmas/banner-940.webp":["244620b38b01","lazy",298852],"assets/chara/yuduki-xmas/face-256.webp":["e249a00c0e02","lazy",21610],"assets/chara/yuduki-xmas/face-96.webp":["e2581b65a596","lazy",3584],"assets/chara/yuduki-xmas/full-1024.webp":["0c491ffbae23","lazy",127776],"assets/chara/yuduki-xmas/full-1672.webp":["b85ebe92258e","lazy",296722],"assets/chara/yuduki-xmas/wide-1600.webp":["c3ceedea50f1","lazy",299950],"assets/chara/yuduki-xmas/wide-800.webp":["f94821f4faaa","lazy",98690],"assets/chara/yuzuha/banner-470.webp":["49a48a278dc2","sites",39358],"assets/chara/yuzuha/banner-940.webp":["980c857c1f41","lazy",119204],"assets/chara/yuzuha/face-256.webp":["f088665d8c65","shell",15280],"assets/chara/yuzuha/face-96.webp":["366cf5772386","shell",2750],"assets/chara/yuzuha/full-1024.webp":["b0876310dce9","shell",58796],"assets/chara/yuzuha/full-1672.webp":["a55a54990b39","lazy",138982],"assets/chara/yuzuha/wide-1600.webp":["b4e4c1fd5617","lazy",96476],"assets/chara/yuzuha/wide-800.webp":["06976f7aab1a","lazy",34064],"assets/debut/bgm.m4a":["3a5d1a3cf598","lazy",730274],"assets/debut/chihiro-p.webp":["cc96dcd0983c","lazy",240258],"assets/debut/chihiro-w.webp":["92e3eced602a","lazy",369596],"assets/debut/takina-p.webp":["75967a66e0d8","lazy",217796],"assets/debut/takina-w.webp":["159f7016e3fb","lazy",293812],"assets/event/doom26/guren-600.webp":["c141095a0d47","lazy",60288],"assets/event/doom26/ryugu-600.webp":["453f3388eb16","lazy",69986],"assets/event/first-sunrise/banner-1200.webp":["bd7e531ebde9","lazy",108836],"assets/event/first-sunrise/banner-600.webp":["3ca84eed349c","lazy",43864],"assets/event/first-sunrise/coin-128.webp":["4cf31000f219","lazy",7766],"assets/event/first-sunrise/coin-64.webp":["32c20167cdb8","lazy",3260],"assets/event/half26/banner-1200.webp":["63ce477ce693","lazy",177690],"assets/event/half26/banner-600.webp":["c22ddbb46251","lazy",59884],"assets/event/half26/face-192.webp":["55010f19b874","lazy",10964],"assets/event/half26/face-96.webp":["39d3f1f2de9e","lazy",3462],"assets/event/starlit-xmas/banner-1200.webp":["1ae06aded908","lazy",167764],"assets/event/starlit-xmas/banner-600.webp":["1bb9534e60bf","lazy",56120],"assets/event/starlit-xmas/coin-128.webp":["84de3f944c79","lazy",10630],"assets/event/starlit-xmas/coin-64.webp":["718be0bca4c9","lazy",3942],"assets/gacha/grand-debut-1200.webp":["4098ed07d3b3","lazy",189948],"assets/gacha/grand-debut-600.webp":["ca03a69bb4d7","lazy",55588],"assets/gacha/holy-night-1200.webp":["731918568976","lazy",239510],"assets/gacha/holy-night-600.webp":["7615d81a72e8","lazy",71860],"assets/gacha/logo-grand-debut.webp":["93937baf2484","lazy",64326],"assets/gacha/logo-holy.webp":["51a42dfccbc0","lazy",56404],"assets/gacha/logo-plum.webp":["4bd2ac31f2c7","lazy",93572],"assets/gacha/plum-blossom-1200.webp":["eb66f858bb2f","lazy",172890],"assets/gacha/plum-blossom-600.webp":["f0ec2d0c9be3","lazy",67334],"assets/load/bow-4.webp":["c6fb43663d9b","shell",362514],"assets/lobby/newyear-dawn-940.webp":["606f5a03ee84","lazy",175650],"assets/lobby/newyear-dawn-wide-1672.webp":["b3c72abbaab9","lazy",208594],"assets/lobby/newyear-day-940.webp":["be625423cb73","lazy",172472],"assets/lobby/newyear-day-wide-1672.webp":["740095f7bb02","lazy",207358],"assets/lobby/newyear-eve-940.webp":["2bb1ec6e0f32","lazy",186174],"assets/lobby/newyear-eve-wide-1672.webp":["64a16f4e6657","lazy",210578],"assets/lobby/newyear-night-940.webp":["a45ff0cb8790","lazy",181828],"assets/lobby/newyear-night-wide-1672.webp":["3d0b1979205f","lazy",210358],"assets/lobby/newyear-sunrise-940.webp":["98fd022849a5","lazy",173596],"assets/lobby/newyear-sunrise-wide-1672.webp":["fadf0c4689a8","lazy",219914],"assets/lobby/park-940.webp":["3100ce215035","lazy",248480],"assets/lobby/terrace-470.webp":["d078e2450e3a","lazy",76804],"assets/lobby/terrace-940.webp":["6f84f7a4bc0b","shell",215152],"assets/lobby/terrace-dawn-940.webp":["cbe6bb786ff1","lazy",226232],"assets/lobby/terrace-dawn-wide-1672.webp":["23b7a5798b5e","lazy",301396],"assets/lobby/terrace-eve-940.webp":["5ffbc6fa728c","lazy",221422],"assets/lobby/terrace-eve-wide-1672.webp":["aa4f1d54c223","lazy",289026],"assets/lobby/terrace-night-940.webp":["7b146800c1ba","lazy",237936],"assets/lobby/terrace-night-wide-1672.webp":["68b4e26bf788","lazy",300710],"assets/lobby/terrace-sunrise-940.webp":["7a02b021b966","lazy",214254],"assets/lobby/terrace-sunrise-wide-1672.webp":["28d449ec64b4","lazy",302892],"assets/lobby/terrace-wide-1672.webp":["b394b9ff056e","lazy",341418],"assets/lobby/xmas-night-940.webp":["4a814677f84b","lazy",274614],"assets/lobby/xmas-night-wide-1672.webp":["1beaa34812da","lazy",257014],"assets/newyear/bgm.m4a":["8234238ea630","lazy",1534899],"assets/sites/apps/magiabyss-192.webp":["66ebf6f50b11","sites",18974],"assets/sites/apps/magiarena-192.webp":["c4277b546098","sites",13496],"assets/sites/apps/magibattle-192.webp":["f5b1e7d8b133","sites",6258],"assets/sites/apps/magibocciarush-192.webp":["75b9d3c46f09","sites",15744],"assets/sites/apps/magiburst-192.webp":["880173dd0303","sites",17294],"assets/sites/apps/magichemlex-192.webp":["725f645eaac7","sites",8432],"assets/sites/apps/magicounter-192.webp":["301a19878857","sites",17504],"assets/sites/apps/magicraft-192.webp":["de43563063ac","sites",16848],"assets/sites/apps/magidominiongrid-192.webp":["e53fad4d298a","sites",14898],"assets/sites/apps/magiempire-192.webp":["b9ca23fe7470","sites",7094],"assets/sites/apps/magifocus-192.webp":["bfa1bc638052","sites",11696],"assets/sites/apps/magijackpot-192.webp":["ea66129e37c0","sites",18496],"assets/sites/apps/magilink-192.webp":["b1ae6b5f967f","sites",4644],"assets/sites/apps/magilotto-192.webp":["26f67454a98e","sites",19392],"assets/sites/apps/magimanor-192.webp":["80e6aae9f0b9","sites",9438],"assets/sites/apps/magimusic-192.webp":["0607420505b5","sites",12948],"assets/sites/apps/magiportfolio-192.webp":["535a793908e2","sites",6078],"assets/sites/apps/magirail-192.webp":["b091f3b198c2","sites",14352],"assets/sites/apps/magiranking-192.webp":["13950b605194","sites",5792],"assets/sites/apps/magiscope-192.webp":["f9b00cc7402b","sites",12922],"assets/sites/apps/magitier-192.webp":["9855d1e32f67","sites",5694],"assets/sites/apps/ordyxis-192.webp":["60a8e7aa3780","sites",2628],"assets/sites/apps/ordyxis-512.webp":["e03e4d63a4e4","sites",8216],"assets/sites/apps/xevarion-192.webp":["153b1b46d2ad","sites",2732],"assets/sites/apps/xevynar-192.webp":["cefc2b7db6fd","sites",2554],"assets/sites/brand/ishida-540.webp":["60d6d07ac8d7","sites",5088],"assets/sites/brand/ishida-wide-640.webp":["16e42a8639be","sites",23792],"assets/sites/brand/kawagani-540.webp":["6bcf183f9de7","sites",6322],"assets/sites/brand/magicalfuture-540.webp":["c118a9072e02","sites",12102],"assets/sites/brand/ngx-540.webp":["07bd4c920355","sites",6580],"assets/sites/brand/studiodoga-540.webp":["1a07a4cc5179","sites",6152],"assets/sites/brand/yra-540.webp":["04a3e3ab90aa","sites",7596],"assets/stamp/chihiro-rx.webp":["e3640815a7cf","lazy",50036],"assets/stamp/chihiro.webp":["3803db4a9756","lazy",286176],"assets/stamp/mana-rx.webp":["2ea09e1b937b","lazy",50820],"assets/stamp/mana-xmas-rx.webp":["5e3b13efec88","lazy",55578],"assets/stamp/mana-xmas.webp":["0adf6f80777e","lazy",315130],"assets/stamp/mana.webp":["f4894beab16b","lazy",271220],"assets/stamp/miduki-rx.webp":["f0ddfb709961","lazy",51812],"assets/stamp/miduki-xmas-rx.webp":["3c982f066b95","lazy",52206],"assets/stamp/miduki-xmas.webp":["c4a605f2db3d","lazy",317576],"assets/stamp/miduki.webp":["993cc41d9827","lazy",298316],"assets/stamp/minase-rx.webp":["9b018724f960","lazy",53578],"assets/stamp/minase.webp":["49f018510afc","lazy",316268],"assets/stamp/rion-rx.webp":["608548de83ca","lazy",54368],"assets/stamp/rion.webp":["0566e40b8250","lazy",308290],"assets/stamp/sana-rx.webp":["f2f2756a5b0e","lazy",50838],"assets/stamp/sana.webp":["a05c1df842cc","lazy",296998],"assets/stamp/sui-rx.webp":["964e67c72015","lazy",52152],"assets/stamp/sui.webp":["861b96f340b4","lazy",361818],"assets/stamp/takina-rx.webp":["f02957f659a3","lazy",48824],"assets/stamp/takina.webp":["ae9d50c325c4","lazy",295828],"assets/stamp/yuduki-rx.webp":["6e95e985d2d5","lazy",53736],"assets/stamp/yuduki-xmas-rx.webp":["c82bd7e7f038","lazy",50934],"assets/stamp/yuduki-xmas.webp":["5e41c423eb50","lazy",339240],"assets/stamp/yuduki.webp":["68eecd7b3d90","lazy",323550],"assets/stamp/yuzuha-rx.webp":["6ee13d4f6486","lazy",49906],"assets/stamp/yuzuha.webp":["70b1ec0706be","lazy",268086],"assets/title/miduki-940.webp":["0b2a20778f75","shell",267976],"assets/title/miduki-blur.webp":["502609aadb97","shell",3184],"assets/title/opening-720.mp4":["eccd239cf57c","lazy",2530937],"assets/ui/dtk-128.webp":["31e1b54d2ed3","lazy",7396],"assets/ui/dtk-360.webp":["6fd489d2bb54","lazy",29204],"assets/ui/dtk-64.webp":["39715b50fe3b","lazy",2928],"assets/ui/el-flare.webp":["ef94dd171fe3","lazy",4266],"assets/ui/el-nova.webp":["cf3a23a3f031","lazy",4370],"assets/ui/el-terra.webp":["9af0fc041247","lazy",4392],"assets/ui/el-tide.webp":["1e6c0e1c2472","lazy",4334],"assets/ui/el-void.webp":["70229bdd631d","lazy",4128],"assets/ui/gem-128.webp":["a1de73de9142","lazy",8980],"assets/ui/gem-64.webp":["48a86ae1660b","shell",3380],"assets/ui/gold-128.webp":["23cea6f39e48","shell",6854],"assets/ui/gold-360.webp":["101c0978d516","lazy",27454],"assets/ui/limsh-128.webp":["1939cf1cab85","lazy",6034],"assets/ui/limsh-360.webp":["33dc762b5cfd","lazy",21158],"assets/ui/limsh-64.webp":["c9c66a66098d","lazy",2596],"assets/ui/limup-128.webp":["3b2bf53e945b","lazy",9790],"assets/ui/limup-360.webp":["002cf0054afe","lazy",36958],"assets/ui/limup-64.webp":["9c89e8b1ec88","lazy",3938],"assets/ui/lvup-128.webp":["22d71be609b4","lazy",8152],"assets/ui/lvup-360.webp":["af9d348bfe46","lazy",28818],"assets/ui/lvup-64.webp":["6f2baf5f612e","lazy",3340],"assets/ui/note-badge.png":["131d77d874f8","lazy",2270],"assets/ui/orbit-128.webp":["004422e44021","lazy",11598],"assets/ui/pack-1.webp":["6c82ca436840","lazy",17520],"assets/ui/pack-2.webp":["4f068f3de310","lazy",22180],"assets/ui/pack-3.webp":["ee3014b463ba","lazy",29860],"assets/ui/pack-4.webp":["5fd1cd5dfb6d","lazy",29384],"assets/ui/pack-5.webp":["0e0685c912c5","lazy",34570],"assets/ui/pack-6.webp":["1a707a24b422","lazy",38490],"assets/ui/silver-128.webp":["c10a3c14b411","shell",6454],"assets/ui/silver-360.webp":["48ffaca396c9","lazy",25668],"assets/ui/skup-128.webp":["70f83a881034","lazy",8792],"assets/ui/skup-360.webp":["2848b07ba114","lazy",34286],"assets/ui/skup-64.webp":["06bedc43f6eb","lazy",3438],"assets/ui/ticket-128.webp":["755225406fb9","shell",6958],"assets/ui/ticket-360.webp":["7eb24fe9e883","lazy",25996],"assets/ui/ticketstd-128.webp":["f9a1ff7ec7ca","lazy",6816],"assets/ui/ticketstd-360.webp":["6747a4cbc0fa","lazy",24998],"assets/ui/xeva-64.webp":["871d3213ba48","shell",3198],"core/account.js":["a63de220b0bc","shell",7209],"core/achieve-keys.js":["bd0f3147bc54","shell",1393],"core/achieve.js":["765e30659b6a","shell",24647],"core/admin.js":["9dbb0e7c40cd","shell",4532],"core/appdata.js":["9d9943781a16","shell",3928],"core/backend/firebase.js":["3ddf9a5bc98b","shell",10863],"core/backend/index.js":["18bde72a7c61","shell",525],"core/backend/local.js":["24d3c14f2b13","shell",12958],"core/bgm.js":["b80033596464","shell",1795],"core/bond-keys.js":["3afd895ebacc","shell",1187],"core/bond.js":["41e4314658e0","shell",18708],"core/boot.js":["509f49d1ec41","shell",9428],"core/chara.js":["73e4e6ab0fa4","shell",10093],"core/clock.js":["09d09ef491f4","shell",1200],"core/config.js":["ef93cd4eb62a","shell",2538],"core/daily.js":["a02d50bd04d5","shell",11835],"core/devnotes.js":["8f7a1b7734f6","shell",810],"core/dir.js":["d7cad304ca1d","shell",3705],"core/event.js":["170033bd0b20","shell",17626],"core/gacha.js":["50a4e1c44896","shell",17478],"core/i18n.js":["0707144ca981","shell",6547],"core/install.js":["bf39bad5cea6","shell",2803],"core/level.js":["0b691c017c98","shell",7163],"core/lines-data.js":["ddc5806e1704","shell",57330],"core/link-img.js":["c5342c8543ed","shell",8711],"core/link-push.js":["08dea1867cd7","shell",6530],"core/link.js":["3dd33222a293","shell",34802],"core/mail.js":["da72a7cfd95b","shell",16049],"core/merge.js":["de39966be238","shell",15850],"core/news.js":["c9c0de8db6cc","shell",787],"core/party.js":["52083adc7b8b","shell",8603],"core/power.js":["a770305e4336","shell",11170],"core/prefs.js":["dd8a8d796848","shell",1466],"core/rooms.js":["ce16be1072a5","shell",10454],"core/router.js":["1b7550d76fff","shell",3373],"core/store.js":["103d76758ead","shell",7693],"core/swc.js":["116abcf91767","shell",12463],"core/sync.js":["81017c1b7681","shell",5626],"core/tops.js":["2f3e6a3b587a","shell",4374],"core/veteran.js":["698a18a0004a","shell",5197],"core/viewport.js":["103b1f9d3de6","shell",7717],"core/wallet.js":["00eefb596dce","shell",2411],"gacha3d/snd/base.m4a":["b5b317d594b9","lazy",961213],"gacha3d/snd/gold.m4a":["fcc5645bfbe5","lazy",515021],"gacha3d/snd/hero-flare-00.m4a":["5e850dc26f1d","lazy",144663],"gacha3d/snd/hero-flare-20.m4a":["183e87268194","lazy",144689],"gacha3d/snd/hero-flare-21.m4a":["ed16706790f7","lazy",144610],"gacha3d/snd/hero-nova-00.m4a":["6b2638bbc1ee","lazy",144902],"gacha3d/snd/hero-nova-20.m4a":["de464ae2e5c5","lazy",144879],"gacha3d/snd/hero-nova-21.m4a":["ad105161ab66","lazy",144775],"gacha3d/snd/hero-terra-00.m4a":["fb4afafc7db6","lazy",144787],"gacha3d/snd/hero-terra-20.m4a":["3dbc0410ff5c","lazy",144848],"gacha3d/snd/hero-terra-21.m4a":["85c525e77335","lazy",144573],"gacha3d/snd/hero-tide-00.m4a":["3ae46de633f0","lazy",144963],"gacha3d/snd/hero-tide-20.m4a":["d507889d6cf0","lazy",144926],"gacha3d/snd/hero-tide-21.m4a":["4fd0bf3d56e8","lazy",144602],"gacha3d/snd/hero-void-00.m4a":["12b5c829d234","lazy",144923],"gacha3d/snd/hero-void-20.m4a":["ae456db980e6","lazy",144900],"gacha3d/snd/hero-void-21.m4a":["81d87a674cfa","lazy",144712],"gacha3d/snd/rainbow.m4a":["e612265747ce","lazy",899484],"gacha3d/snd-map.js":["34ef199e1292","lazy",3505],"gacha3d/sound.js":["393296f4866b","lazy",8541],"gacha3d/stage.js":["5e8b5f46079c","lazy",115942],"gacha3d/three.min.js":["518569adc298","lazy",669649],"index.html":["23fcd8dda2f9","shell",1593],"manifest.webmanifest":["bf9be2acfbfd","shell",595],"portal/admin.css":["fbdc4be3467a","shell",8202],"portal/admin.js":["aebff4189210","shell",41113],"portal/app-host.js":["10ec1a77de3e","shell",10436],"portal/apps.css":["ee1221902bf3","shell",2853],"portal/apps.js":["e8ec24d81a59","shell",5400],"portal/auth.js":["90782574a09b","shell",4909],"portal/bond-ui.js":["7be90f374554","shell",9077],"portal/bond.css":["80469b5f398f","shell",5126],"portal/bridge.js":["0a975f82f390","shell",19706],"portal/buy-ask.js":["fdf2a41143c0","shell",1192],"portal/card-data.js":["ff03e7b14622","shell",3016],"portal/chara.css":["86bb743a298d","shell",38053],"portal/chara.js":["bcd10b603a7f","shell",36231],"portal/debut-data.js":["e084afd97216","shell",2845],"portal/debut-gl.js":["dc763ae8c194","shell",7569],"portal/debut-map.js":["362ba61b9358","shell",366],"portal/debut-snd.js":["bec9f9a4b6fc","shell",4088],"portal/debut.css":["4f23c7b9ee84","shell",16679],"portal/debut.js":["38960f53f0b1","shell",27514],"portal/derby-sign.js":["887c18820928","shell",16291],"portal/device.css":["5f2213e7547c","shell",4295],"portal/device.js":["dfdc92840a46","shell",23857],"portal/devnotes-data.js":["31d6eeedf33e","shell",137041],"portal/devnotes.css":["6efd2f0adb80","shell",5405],"portal/devnotes.js":["9386cc7fe9e8","shell",6942],"portal/drift.js":["789f08e5786e","shell",5171],"portal/empty.js":["f995640444c2","shell",6161],"portal/event.css":["d8e046550b53","shell",8205],"portal/event.js":["505fbef2a185","shell",9550],"portal/first.js":["5d791351d553","shell",4572],"portal/fx.css":["01084adcc6d8","shell",21046],"portal/gacha-result.js":["ac5f574988d8","shell",18479],"portal/gacha.css":["d92e14c516e2","shell",40351],"portal/gacha.js":["6c56990d1bb3","shell",32723],"portal/gacha3d.js":["32e8a8ffd12b","shell",10903],"portal/gp.css":["149d3de40660","shell",8788],"portal/gp.js":["919edee23c2d","shell",15330],"portal/grow.js":["b5ea7c60a773","shell",4974],"portal/guide.css":["4029fff227fe","shell",9677],"portal/guide.js":["32432f5e2794","shell",19363],"portal/half.css":["f6c1753b3f69","shell",11249],"portal/half.js":["955dc5bf2d6f","shell",10465],"portal/home.css":["06c4c8cbab48","shell",45231],"portal/home.js":["a56b398bf04a","shell",37102],"portal/icon-pick.js":["c3a4565f3169","shell",2162],"portal/idcard.js":["2baf8397b7c2","shell",16830],"portal/install.css":["f859ab27b537","shell",3137],"portal/install.js":["9ae3878bef15","shell",6024],"portal/intro.js":["c384924b652a","shell",11424],"portal/kit.css":["615d3ebffa1e","shell",4295],"portal/kit.js":["9ef887d8132c","shell",7000],"portal/link-api.js":["8a91a9d344bf","shell",8568],"portal/link-notify.js":["9c75db06278e","shell",4440],"portal/link-sign.js":["e4d0bd09f55b","shell",11899],"portal/link.css":["75aba0811e78","shell",3491],"portal/live-festive-engine.js":["359f1c4da66b","shell",31143],"portal/live-five.js":["3bbf7fc09ccd","shell",2593],"portal/live-miduki-engine.js":["dbcd10565bf1","shell",37623],"portal/live-miduki-xmas-engine.js":["d966fff5f618","shell",32902],"portal/live-miduki-xmas.js":["c9fff8bd1d9b","shell",586],"portal/live-miduki.js":["d2b70880d82b","shell",739],"portal/live-rich.js":["4766ce9d7941","shell",6859],"portal/live-rigs.js":["14f10f67a459","shell",15076],"portal/live-sport-engine.js":["c55e2e034ede","shell",33792],"portal/live-yuduki-engine.js":["d7fac32bf6b1","shell",29540],"portal/live.js":["67c44e8774a3","shell",39284],"portal/lobby.css":["212938b6cb6d","shell",6386],"portal/lobby.js":["03ee3547339a","shell",7871],"portal/lobbyset.js":["bd7514d2ef82","shell",5101],"portal/logbo.js":["b000b6affafa","shell",3687],"portal/mail.css":["34f42450299b","shell",2379],"portal/mail.js":["95c9140656aa","shell",7674],"portal/memory-data.js":["dd0fed456eef","shell",1392],"portal/memory.js":["8fb2d05a6fab","shell",1492],"portal/menu.css":["eb9ceafe5962","shell",10439],"portal/menu.js":["5a5ea9b7e0eb","shell",40299],"portal/missions.css":["69f3ed97632b","shell",3276],"portal/missions.js":["ba72a4775ab0","shell",5066],"portal/news-data.js":["69e8edaf4fe3","shell",143554],"portal/news.css":["8f3f979d4503","shell",1827],"portal/news.js":["70adac75083a","shell",11489],"portal/newyear-map.js":["4bc90ac879a1","shell",632],"portal/newyear-script.js":["7b5f7fc23e48","shell",14154],"portal/newyear-snd.js":["51aaf723db05","shell",5871],"portal/newyear.css":["e848b17124cc","shell",17022],"portal/newyear.js":["1345fb312cba","shell",31938],"portal/note-lines.js":["0b0496b45a71","shell",13299],"portal/note-plan.js":["fdf658bac568","shell",16753],"portal/notify.js":["040fbe27912e","shell",9645],"portal/portal.css":["4b2a00a61209","shell",15633],"portal/profile.css":["080e3439296f","shell",14986],"portal/profile.js":["143cef671575","shell",18721],"portal/routes.js":["4259e963ad0d","shell",4816],"portal/scene-bg.js":["0f26010d8373","shell",2654],"portal/shell.js":["264e8f8827df","shell",10405],"portal/shop.css":["14be130919cb","shell",18075],"portal/shop.js":["abff23d863b8","shell",21896],"portal/start.css":["d36818089e92","shell",3544],"portal/title.js":["b927a566b4f3","shell",7622],"portal/veteran.css":["6c09cc15d23f","shell",1995],"portal/veteran.js":["2a7b17c6731c","shell",5546],"portal/wallet-sheet.js":["6c1e19b8bbd4","shell",10369],"portal/wallet.css":["feb4beeb6b72","shell",6130],"sites/embed.js":["c578d5ded8d6","sites",2252],"sites/ishida/css/style.css":["2ad65223bddd","sites",23481],"sites/ishida/index.html":["0745947ad40f","sites",41915],"sites/ishida/js/main.js":["bfecf3637426","sites",4833],"sites/ngx/index.html":["8ac53ece8d9f","sites",50876],"ui/app.css":["b64c217e0e38","shell",5022],"ui/base.css":["8805fa1866da","shell",4892],"ui/components.css":["7740b36982b2","shell",23865],"ui/dom.js":["863e54787b70","shell",1899],"ui/earn.css":["5479c4eed1b6","shell",2053],"ui/earn.js":["b2b24ad0800c","shell",6604],"ui/feel.js":["55ad94c586ef","shell",2405],"ui/fx.js":["fb48f46ddba4","shell",4969],"ui/icons.js":["bd4ee23b2cd1","shell",8110],"ui/loading.js":["e585ff2a599c","shell",5487],"ui/say.js":["97128ee6fb33","shell",6339],"ui/sheet.js":["e755fb7a60df","shell",3393],"ui/tap.js":["2295a0d80d7c","shell",5409],"ui/toast.js":["a1fa97d7dbf9","shell",1122],"ui/tokens.css":["b75dad4b18e6","shell",6412]};
const FONTS = ["https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,900;1,900&display=swap&text=", "https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&family=Shippori+Mincho+B1:wght@700;800&display=swap&text=", "https://fonts.googleapis.com/css2?family=Cinzel:wght@700;900&text=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz%21&display=swap", "https://fonts.googleapis.com/css2?family=DotGothic16&family=Press+Start+2P&display=swap", "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Sans+JP:wght@400;500;700;900&display=swap", "https://fonts.googleapis.com/css2?family=M+PLUS+Rounded+1c:wght@500;700;800;900&display=swap", "https://fonts.googleapis.com/css2?family=M+PLUS+Rounded+1c:wght@500;700;800;900&family=Baloo+2:wght@700;800&display=swap", "https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;700;900&family=Baloo+2:wght@700;800&display=swap", "https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;700;900&family=Shippori+Mincho+B1:wght@700;800&family=Barlow+Condensed:wght@600;700;800&display=swap", "https://fonts.googleapis.com/css2?family=Noto+Serif+JP:wght@700;900&display=swap", "https://fonts.googleapis.com/css2?family=Poppins:wght@500;600;700;800&family=Noto+Sans+JP:wght@400;500;700;900&display=swap", "https://fonts.googleapis.com/css2?family=Shippori+Mincho+B1:wght@800&display=swap&text="];     // いま使っているフォントの CSS（release.py が src の中からさがして入れる）
const SDK_VER = '12.16.0';   // Firebase の SDK の版（release.py が core/config.js の FIREBASE.sdk を入れる）

const BOX = 'x2-box';        // 保存の箱（鍵＝パス＋?x2h=ハッシュ）
const OLD_BOX = 'x2-files';  // 〜1.6.0 の箱（鍵＝パス・ハッシュは札 x2-h）。中身を確かめて写したら、入れかわるときに消す
const EXT = 'x2-ext';
const EXT_MAX = 400;   // ★ 2026-12-07 60 → 400（日本語のフォントは、字の組ごとに細かく分かれている）
const SDK = 'x2-sdk';
const SDK_BASE = 'https://www.gstatic.com/firebasejs/' + SDK_VER + '/';
const SDK_MODS = ['app', 'auth', 'database'];   // core/backend/firebase.js が読むもの
const GO_BOX = 'x2-go';      // ★ 2026-12-15 「更新する」の印（go＝押した時刻・aware＝この決まりを知っている画面がある）
const GO_TTL = 3 * 3600 * 1000;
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
const groupOf = (p) => (FILES[p] ? FILES[p][1] : '');
const isWin = (g) => g.startsWith('app:') || g === 'sites';   // 窓で開くもの（アプリ・公式サイト）
/** 保存の鍵（取ってくるときの URL も同じ） */
const keyOf = (p) => BASE + p + '?x2h=' + FILES[p][0];
/** 箱に入っている鍵の集まり */
const keySet = async (box) => new Set((await box.keys()).map((r) => r.url));

/** 同時に n 本まで */
async function pool(list, n, fn) {
  let i = 0;
  const run = async () => { while (i < list.length) { const k = i++; try { await fn(list[k]); } catch (e) { /* 1つ失敗してもほかは続ける */ } } };
  await Promise.all(Array.from({ length: Math.min(n, list.length) }, run));
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** 中身のハッシュ（一覧と同じ形＝SHA-256 の先頭12けた） */
async function sha(buf) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', buf));
  let s = '';
  for (let i = 0; i < 6; i++) s += d[i].toString(16).padStart(2, '0');
  return s;
}
const pack = (p, buf, type) => new Response(buf, { status: 200, headers: { 'Content-Type': type || 'application/octet-stream', 'x2-h': FILES[p][0] } });

/** 取ってきて、中身がこの版の一覧のとおりかを確かめる。ちがえば1回だけ取り直す。それでもちがえば err.stale（＝サーバーはもう別の版） */
async function fetchFile(p) {
  let err = null;
  for (let i = 0; i < 2; i++) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 60000);
    try {
      const res = await fetch(keyOf(p) + (i ? '&r=' + Date.now() : ''), { cache: 'no-store', credentials: 'same-origin', signal: ctl.signal });
      if (!res.ok) throw new Error(p + ' ' + res.status);
      const buf = await res.arrayBuffer();
      if ((await sha(buf)) === FILES[p][0]) return pack(p, buf, res.headers.get('Content-Type'));
      err = new Error(p + ' の中身が、この版とちがいます');
      err.stale = true;
    } finally { clearTimeout(timer); }
  }
  throw err;
}

/** list のうち、入っていないものを取ってくる。1つ終わるたびに progress({ done, total, bytes, all })（bytes／all＝入った大きさ／取る大きさ）。
 *  取れなかったものは、少し待って2回までやり直す（★ 2026-12-07 電波が一瞬切れただけで「全部は入っていない」にならないように）。
 *  → { bad: 取れなかった数, total, full: 置く場所が足りなかった, stale: サーバーが別の版だった } */
async function fill(list, progress) {
  const box = await caches.open(BOX);
  const keys = await keySet(box);
  let need = list.filter((p) => !keys.has(keyOf(p)));
  if (need.length && (await caches.has(OLD_BOX))) need = await copyOld(box, need);
  const total = need.length;
  const all = need.reduce((a, p) => a + (FILES[p][2] || 0), 0);
  let done = 0;
  let bytes = 0;
  let full = false;
  let stale = false;
  const tick = () => { if (progress) progress({ done, total, bytes, all }); };
  tick();
  let left = need;
  for (let i = 0; left.length && i < 3; i++) {
    if (i) await wait(1500 * i);
    const miss = [];
    await pool(left, 5, async (p) => {
      try {
        await box.put(keyOf(p), await fetchFile(p));
      } catch (e) {
        if (e && e.name === 'QuotaExceededError') full = true;
        if (e && e.stale) stale = true;
        miss.push(p);
        return;
      }
      done++;
      bytes += FILES[p][2] || 0;
      tick();
    });
    left = miss;
    if (full || stale) break;   // 待っても変わらない
  }
  return { bad: left.length, total, full, stale };
}

/** 〜1.6.0 の箱から、中身がこの版と同じものを写す（はじめて作り直した版になるとき、取り直さなくてすむように）。残り（取ってくるもの）を返す */
async function copyOld(box, need) {
  const old = await caches.open(OLD_BOX);
  const rest = [];
  await pool(need, 6, async (p) => {
    try {
      const hit = await old.match(BASE + p);
      if (hit && hit.headers.get('x2-h') === FILES[p][0]) {
        const buf = await hit.arrayBuffer();
        if ((await sha(buf)) === FILES[p][0]) {   // 札だけ新しくて、中身が古いものは写さない
          await box.put(keyOf(p), pack(p, buf, hit.headers.get('Content-Type')));
          return;
        }
      }
    } catch (e) { /* 取ってくる */ }
    rest.push(p);
  });
  return rest;
}

/** 開いている画面みんなに知らせる（受け取りの進み・サーバーが別の版だった） */
async function tell(msg) {
  try { for (const c of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) c.postMessage({ x2sw: 1, build: BUILD, ...msg }); } catch (e) { /* 画面がない */ }
}

/** 「更新する」が押されている？（押されていない＝受け取らない）。古い画面しかない端末（aware が無い）は、押されたことにする */
async function goOk() {
  try {
    const c = await caches.open(GO_BOX);
    const aware = await c.match(BASE + '__x2aware');
    if (!aware) return true;
    const go = await c.match(BASE + '__x2go');
    if (!go) return false;
    const at = Number(await go.text()) || 0;
    return Date.now() - at < GO_TTL;
  } catch (e) { return true; }
}
async function goClear() { try { await (await caches.open(GO_BOX)).delete(BASE + '__x2go'); } catch (e) { /* なくてよい */ } }

// ---- ① 入れる：変わったものを全部（★ 2026-12-15 「更新する」を押してから） ----
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const first = !self.registration.active;   // はじめて入る＝本体だけで動きはじめる（残りは画面が裏で取る）
    if (!first && !(await goOk())) {
      await tell({ t: 'install', held: true });   // 新しい版があることだけ知らせる（取らない）
      throw new Error('「更新する」を待っています');
    }
    const all = Object.keys(FILES);
    const shell = all.filter((p) => groupOf(p) === 'shell');
    let last = 0;
    const r = await fill(first ? shell : all, (g) => {
      const now = Date.now();
      if (now - last < 200 && g.done < g.total) return;
      last = now;
      if (!first) tell({ t: 'install', ...g });
    });
    // 足りないまま入らない（前の版がそのまま動く・次の機会に続きから）。置く場所が足りない端末だけは、本体がそろっていれば入る
    if (r.bad && !(r.full && (await isFull('shell')))) {
      if (!first) tell({ t: 'install', fail: true });
      throw new Error('受け取れませんでした：' + r.bad + ' 件');
    }
    await Promise.race([keepSdk().catch(() => {}), wait(8000)]);   // 取れなくても止めない
    if (!first) await goClear();   // 次の版は、また「更新する」を押してから
    if (first) self.skipWaiting();
  })());
});

// ---- 入れかわる：いらなくなったものを消す（移しかえはない＝途中で止まっても壊れない） ----
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    await self.clients.claim();
    await tidy(true);   // 入れかわりのあいだは画面が待つので、通信はしない（フォントの整理は、画面が状態を聞いたあと）
  })());
});

/** ★ 2026-12-21 ご指定「ダウンロードされているもので不要なものがあれば削除」：いらなくなったものを消す → { n: 消した数, bytes: 大きさ }
 *  ・前の版のファイル・前の作りの箱・古い SDK ・いまはどこでも使っていないフォント
 *  ・入れかわるとき（quick＝大きさを数えない・通信しない）・そのあと全部そろっているとき（自動）と、「更新とダウンロード」のボタンから。遊んだ記録（localStorage）と、II 以外（x2- で始まらない箱）にはさわらない */
let tidied = false;
async function tidy(quick = false) {
  if (!quick) tidied = true;
  let n = 0, bytes = 0;
  const drop = async (c, req) => {
    if (!quick) try { bytes += (await (await c.match(req)).blob()).size; } catch (e) { /* 大きさが分からないだけ */ }
    if (await c.delete(req)) n++;
  };
  const box = await caches.open(BOX);
  const want = new Set(Object.keys(FILES).map(keyOf));
  if (want.size) for (const req of await box.keys()) if (!want.has(req.url)) await drop(box, req);
  for (const k of await caches.keys()) {
    if (!k.startsWith('x2-') || [BOX, EXT, SDK, GO_BOX, NOTE].includes(k)) continue;
    const c = await caches.open(k);
    for (const req of await c.keys()) await drop(c, req);
    await caches.delete(k);
  }
  if (SDK_VER) {
    const sdk = await caches.open(SDK);
    for (const req of await sdk.keys()) if (!req.url.startsWith(SDK_BASE)) await drop(sdk, req);
  }
  // フォント：使っていない CSS と、残った CSS のどれにも出てこない字の組を消す。
  // 前の版は CSS を「中身の見えない形（opaque）」で保存していた（Chrome は1つを何MBとも数える）→ 読める形に取り直す。読めないものがあれば字の組は残す
  if (FONTS.length) {
    const ex = await caches.open(EXT);
    const live = new Set(FONTS.map((u) => new URL(u).href));
    const files = [];
    let css = '', known = true;
    for (const req of await ex.keys()) {
      if (new URL(req.url).hostname !== 'fonts.googleapis.com') { if (/^https:\/\/fonts\.gstatic\.com\//.test(req.url)) files.push(req); else await drop(ex, req); continue; }
      if (!live.has(req.url)) { await drop(ex, req); continue; }
      let r = await ex.match(req);
      if (r && r.type === 'opaque') {
        if (quick) { known = false; continue; }
        r = await Promise.race([fetchCss(req.url), wait(8000)]).catch(() => null);
        if (r) { await ex.delete(req, { ignoreVary: true }); await ex.put(req.url, r.clone()); }
      }
      if (r) css += await r.text(); else known = false;
    }
    if (known && css) for (const req of files) if (!css.includes(req.url)) await drop(ex, req);
  }
  return { n, bytes };
}
/** フォントの CSS を、中身の読める形で取ってくる */
async function fetchCss(u) {
  const r = await fetch(u, { mode: 'cors', credentials: 'omit' });
  return r.ok ? r : null;
}

// ---- MagiLink の通知（★ 2026-12-24）----
// ・送信役（docs/magilink-push.md）から届いたものを、端末の通知として出す。中身 { n 名前, b 文, u 相手の uid }
// ・II の画面が前に出ているときは、画面の中の札（portal/link-sign.js）に任せる。iPhone・iPad は必ず通知を出す決まりなので、いつも出す
const SAFARI = /AppleWebKit/.test(self.navigator.userAgent) && !/Chrome|Chromium|Android/.test(self.navigator.userAgent);
const NOTE = 'x2-note';   // 未読の数の写し（アイコンの数）
async function noteNum(set) {
  const c = await caches.open(NOTE), k = BASE + 'note-n';
  if (set !== undefined) { await c.put(k, new Response(String(set))); return set; }
  const r = await c.match(k);
  return r ? Number(await r.text()) || 0 : 0;
}
// ★ 2026-12-28 時刻の通知（毎日の受け取り忘れ・イベント・MagiDerby など。予定は portal/note-plan.js・届けるのは送信役）
//   中身 { k 種類, n 見出し, b 文, g ひらく画面, i 絵の子, f 1＝前に出ていても通知で出す（ためしに送る） }。アイコンの数は変えない
const NOTE_GO = /^[a-z]{2,10}(\/[A-Za-z0-9_-]{1,24}){0,2}$/;
function showNote(d) {
  const i = String(d.i || '');
  return self.registration.showNotification(String(d.n || 'XEVARION II').slice(0, 40), {
    body: String(d.b || '').slice(0, 200), tag: 'x2note-' + String(d.k).slice(0, 12), renotify: true,
    icon: BASE + (/^[a-z][a-z0-9-]{1,23}$/.test(i) ? `assets/chara/${i}/face-256.webp` : 'assets/brand/icon-192.png'),
    badge: BASE + 'assets/ui/note-badge.png', data: { g: String(d.g || '') },
  });
}
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data.json() || {}; } catch { /* 中身なし */ }
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (d.k) {
      const w = SAFARI || d.f ? null : wins.find((x) => x.focused && x.visibilityState === 'visible' && x.url.startsWith(BASE) && x.frameType === 'top-level');
      if (w) w.postMessage({ t: 'note-pushed', d }); else await showNote(d);   // 前に出ているとき＝画面の中の札（portal/link-sign.js）
      return;
    }
    if (!SAFARI && wins.some((w) => w.focused && w.visibilityState === 'visible')) return;
    const u = String(d.u || '');
    // ★ 2026-12-25 ご指摘「読んだのに、アイコンに数字が残る」：この通知は、メッセージより少しおくれて届く。画面が見えているあいだに読み終わったあとで
    //   ここが 1 を足すと、だれも消さなかった → 見えている画面があるときは数えず、画面（portal/link-sign.js）に数え直してもらう
    const seen = wins.filter((w) => w.visibilityState === 'visible');
    if (!seen.length) {
      const n = await noteNum((await noteNum()) + 1);
      try { await self.navigator.setAppBadge?.(n); } catch { /* 使えない端末 */ }
    }
    await self.registration.showNotification(String(d.n || 'MagiLink').slice(0, 40), {
      body: String(d.b || 'メッセージが届きました').slice(0, 160), tag: 'x2link-' + u, renotify: true,
      icon: BASE + 'assets/apps/link-192.webp', badge: BASE + 'assets/ui/note-badge.png', data: { u },
    });
    seen.forEach((w) => w.postMessage({ t: 'link-pushed', u }));
  })());
});
self.addEventListener('notificationclick', (e) => {
  const u = String((e.notification.data && e.notification.data.u) || ''), g0 = String((e.notification.data && e.notification.data.g) || '');
  const note = e.notification.tag.startsWith('x2note-'), g = NOTE_GO.test(g0) ? g0 : 'home';
  if (!note && !e.notification.tag.startsWith('x2link-')) return;
  e.notification.close();
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const w = wins.find((x) => x.url.startsWith(BASE) && x.frameType === 'top-level') || null;
    if (w) { try { await w.focus(); } catch { /* 前に出せない */ } w.postMessage(note ? { t: 'note-open', g } : { t: 'link-open', u }); return; }
    await self.clients.openWindow(BASE + 'index.html#/' + (note ? g : 'app/link' + (/^[A-Za-z0-9_-]{4,64}$/.test(u) ? '/' + u : '')));
  })());
});

// ---- 画面からの知らせ ----
//   'skip'   … 「更新する」：待っている新しい版に入れかわる
//   'build'  … この SW の版 → { t:'build', build }（別のタブで入れかわったとき、開いたままの画面が古いかを見る）
//   'has'    … 組 g が全部入っているか → { t:'has', ok }（通信できないときに、アプリを開けるか）
//   'status' … この端末に入っているもの（★ 2026-11-28 メニューの「更新とダウンロード」）→ { t:'status', build, groups: { 組: { n, have, bytes, haveBytes } } }
//   'get'    … 組（groups: ['app:lex', 'lazy', …]）をまとめてダウンロード → 途中 { t:'progress', done, total }・終わり { t:'done', bad, …status }
//   'tidy'   … いらなくなったものを片づける → { t:'tidy', n, bytes }（新しい版を受け取っているあいだは { busy: true }＝何も消さない）
//   ★ 答えは e.ports[0]（MessageChannel）へ。core/swc.js の ask()
self.addEventListener('message', (e) => {
  const d = e.data || {};
  if (d.t === 'skip') { self.skipWaiting(); return; }
  if (d.t === 'badge') { e.waitUntil(noteNum(Number(d.n) || 0).catch(() => {})); return; }
  const port = e.ports && e.ports[0];
  if (!port) return;
  if (d.t === 'build') port.postMessage({ t: 'build', build: BUILD });
  if (d.t === 'has') e.waitUntil(isFull(String(d.g)).then((ok) => port.postMessage({ t: 'has', ok })).catch(() => port.postMessage({ t: 'error' })));
  if (d.t === 'tidy') e.waitUntil((upd() ? Promise.resolve({ busy: true }) : tidy()).then((r) => port.postMessage({ t: 'tidy', ...r })).catch(() => port.postMessage({ t: 'error' })));
  if (d.t === 'status') {
    e.waitUntil(status().then((s) => { port.postMessage(s); return tidied || upd() || !allHere(s) ? null : tidy(); }).catch(() => port.postMessage({ t: 'error' })));   // 全部そろっていたら、答えたあとに片づける（1回）
  }
  if (d.t === 'get') {
    e.waitUntil((async () => {
      const want = new Set(Array.isArray(d.groups) ? d.groups : []);
      const r = await fill(Object.keys(FILES).filter((p) => want.has(FILES[p][1])), (g) => port.postMessage({ t: 'progress', ...g }));
      if (r.stale) tell({ t: 'stale' });
      await Promise.race([keepSdk().catch(() => {}), wait(8000)]);
      const st = await status();
      port.postMessage({ ...st, t: 'done', bad: r.bad, full: r.full, stale: r.stale });
      if (!upd() && allHere(st)) await tidy();   // 全部そろった＝残りものを片づける
    })().catch(() => port.postMessage({ t: 'error' })));
  }
});

/** 新しい版を受け取っている・待っている（その版のファイルを消さないように、片づけは待つ） */
const allHere = (st) => Object.values(st.groups).every((s) => s.have >= s.n);
const upd = () => !!(self.registration.installing || self.registration.waiting);

/** この端末に入っているもの（組ごとの数と大きさ） */
async function status() {
  const keys = await keySet(await caches.open(BOX));
  const groups = {};
  for (const p of Object.keys(FILES)) {
    const [, g, size] = FILES[p];
    const s = (groups[g] ||= { n: 0, have: 0, bytes: 0, haveBytes: 0 });
    s.n++;
    s.bytes += size || 0;
    if (keys.has(keyOf(p))) { s.have++; s.haveBytes += size || 0; }
  }
  return { t: 'status', build: BUILD, groups };
}

/** 組 g が全部入っているか（一度そろったら覚えておく） */
const fullG = new Set();
async function isFull(g) {
  if (fullG.has(g)) return true;
  const keys = await keySet(await caches.open(BOX));
  let n = 0;
  for (const p of Object.keys(FILES)) if (FILES[p][1] === g) { n++; if (!keys.has(keyOf(p))) return false; }
  if (n) fullG.add(g);
  return n > 0;
}

// ---- 出す ----
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    const p = rel(url.href);
    if (!p || !FILES[p]) return;   // 一覧に無いもの（sw.js・version.json など）は SW を通さない
    e.respondWith(serve(p, e));
    return;
  }
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com' || /^https:\/\/www\.gstatic\.com\/firebasejs\//.test(url.href)) {
    e.respondWith(ext(e, url));
  }
});

async function serve(p, e) {
  const g = groupOf(p);
  const nav = e.request.mode === 'navigate';
  const box = await caches.open(BOX);
  const hit = await box.match(keyOf(p));
  // ★ 窓（アプリ・公式サイト）を開くときに、まだ全部はそろっていなければ、先に通信できるかを見る（④）
  if (hit && !(nav && isWin(g) && !(await isFull(g)))) return hit;
  try {
    const res = await fetchFile(p);
    e.waitUntil(box.put(keyOf(p), res.clone()).catch(() => {}));
    if (isWin(g)) e.waitUntil(warm(g));   // アプリ・公式サイトを開いた＝まるごと保存
    return res;
  } catch (err) {
    if (err && err.stale) {   // サーバーはもう新しい版：いまはサーバーのものをそのまま出す（保存はしない）・画面に新しい版を確かめてもらう
      e.waitUntil(tell({ t: 'stale' }));
      try { return await fetch(e.request); } catch (err2) { /* 下へ */ }
    }
    if (nav) return offlinePage(p);
    return Response.error();
  }
}

/** アプリ・公式サイトを開いたとき：そのファイルをまとめて保存（取りきれなければ、次に開いたときにもう一度） */
const warmed = new Set();
async function warm(g) {
  if (warmed.has(g)) return;
  warmed.add(g);
  const r = await fill(Object.keys(FILES).filter((p) => FILES[p][1] === g)).catch(() => ({ bad: 1 }));
  if (r.bad) warmed.delete(g);
}

/** Firebase の SDK を先に入れておく（通信できないところでも起動してサインインできるように）。もう入っていれば何もしない */
async function keepSdk() {
  if (!SDK_VER) return;
  const c = await caches.open(SDK);
  await pool(SDK_MODS.map((m) => SDK_BASE + 'firebase-' + m + '.js'), 3, async (u) => {
    if (await c.match(u, { ignoreVary: true })) return;
    const res = await fetch(u, { mode: 'cors', credentials: 'omit' });
    if (res.ok) await c.put(u, res);
  });
}

/** Google Fonts・Firebase の SDK：フォントの本体と SDK は版つき＝保存したものをそのまま。フォントの CSS は保存したものを出して裏で新しく。
 *  ★ 2026-12-09 電波が弱くて返事が来ないときに、ずっと待たない（フォント 8秒・SDK 25秒であきらめる） */
async function ext(e, url) {
  const sdk = url.hostname === 'www.gstatic.com';
  const c = await caches.open(sdk ? SDK : EXT);
  const hit = (await c.match(e.request, { ignoreVary: true })) || (sdk ? await caches.match(e.request, { ignoreVary: true }) : null);
  const keep = url.hostname !== 'fonts.googleapis.com';
  if (hit && keep) return hit;
  const net = (keep ? fetch(e.request) : fetchCss(url.href).then((r) => r || fetch(e.request))).then(async (res) => {   // ★ 2026-12-21 CSS は中身の読める形で（tidy）
    if (res && (res.ok || res.type === 'opaque')) {
      await c.put(e.request, res.clone());
      const keys = sdk ? [] : await c.keys();
      for (let i = 0; i < keys.length - EXT_MAX; i++) await c.delete(keys[i]);
    }
    return res;
  }).catch(() => null);
  if (hit) { e.waitUntil(net); return hit; }
  return (await Promise.race([net, wait(sdk ? 25000 : 8000)])) || Response.error();
}

/** 通信できないうえに、全部は入っていないとき */
function offlinePage(p) {
  const inApp = p.startsWith('apps/') || p.startsWith('sites/');
  const html = '<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>オフライン</title><style>html,body{margin:0;height:100%;background:#0b0e1f;color:#eef1ff;font-family:system-ui,-apple-system,"Hiragino Sans",sans-serif}' +
    'main{min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;box-sizing:border-box;text-align:center}' +
    'b{font-size:18px}p{margin:0;color:#aab2d6;font-size:14px;line-height:1.8;max-width:420px}' +
    'button{margin-top:6px;padding:12px 26px;border:0;border-radius:99px;background:linear-gradient(90deg,#3a6bff,#9a3dff 62%,#e35bff);color:#fff;font:inherit;font-weight:800;font-size:15px}</style></head><body><main>' +
    '<b>オフラインです</b>' +
    (inApp
      ? '<p>まだ全部はこの端末に入っていません。通信できるときに XEVARION II をひらいておくと、自動で全部ダウンロードします。</p><button onclick="try{parent.X2.exit()}catch(e){history.back()}">もどる</button>'
      : '<p>通信できるときに、もう一度ひらいてください。一度ひらくと、次からはオフラインでも起動できます。</p><button onclick="location.reload()">もう一度ためす</button>') +
    '</main></body></html>';
  return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
