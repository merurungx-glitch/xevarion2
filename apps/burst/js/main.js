// MagiBurst II — はじまり（動画 → 前画面・戦いのあいだだけ毎コマ描く）
(function (MB) {
  'use strict';
  let raf = 0, last = 0;
  function loop(t) {
    raf = requestAnimationFrame(loop);
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
    last = t;
    MB.Play.update(dt);
  }
  MB.onScreen = function (id) {
    if (id === 'battle') { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } } else if (raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  MB.Draw.attach(document.getElementById('btCv'));
  MB.Play.bind();
  let rz = 0;
  const refit = () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { if (MB.UI.cur() === 'battle') MB.Play.fit(); }); };
  window.addEventListener('resize', refit);
  if (window.ResizeObserver) new ResizeObserver(refit).observe(document.querySelector('.bt-board'));   // 上下の帯の高さが変わったとき
  // 裏に回ったら止める（もどったら続き）
  document.addEventListener('visibilitychange', () => { if (MB.UI.cur() !== 'battle') return; if (document.hidden) MB.Play.pause(true); else { MB.Draw.fresh(MB.Play.state()); if (!MB.UI.sheetOn()) MB.Play.pause(false); } });
  X2.onLeave(() => MB.Save.write());
  const at = () => { try { return window.parent.location.hash; } catch (e) { return ''; } };
  MB.UI.show('title');
  MB.BGM.stop(0);   // 動画のあいだは、動画の音だけ
  MB.Intro.play(() => MB.preload(['img/logo.webp']).then(() => X2.ready())).then(() => { if (MB.UI.cur() !== 'title') return; MB.BGM.play('home'); if (/\/burst\/world$/.test(at())) MB.UI.act.play(); });   // ホームの看板（滅絶級の絵）から来たら、クエストをえらぶ画面へ
})(window.MB);
