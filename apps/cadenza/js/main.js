// MagiCadenza — はじまり（前画面を出す・戦いのあいだだけ毎コマ描く）
(function (MC) {
  'use strict';
  let raf = 0, last = 0;

  function loop(t) {
    raf = requestAnimationFrame(loop);
    const dt = last ? Math.min(50, t - last) : 16;
    last = t;
    MC.Battle.update(dt);
    MC.Draw.frame(MC.Battle.state(), dt / 1000);
  }
  MC.onScreen = function (id) {
    if (id === 'battle') {
      if (!raf) { last = 0; raf = requestAnimationFrame(loop); }
    } else if (raf) { cancelAnimationFrame(raf); raf = 0; }
  };

  MC.Draw.attach(document.getElementById('btCv'));
  MC.Hud.bindInput();
  window.addEventListener('resize', () => { if (MC.UI.cur() === 'battle') MC.Hud.fit(); });
  // 裏に回ったら止める（もどったら続き）
  document.addEventListener('visibilitychange', () => {
    const st = MC.Battle.state();
    if (!st) return;
    if (document.hidden) MC.Battle.pause(true);
    else if (!document.getElementById('sheet').classList.contains('on')) MC.Battle.pause(false);
  });
  X2.onLeave(() => MC.Save.write());

  MC.UI.show('title');
  MC.preload(['logo', 'floor-pop']).then(() => X2.ready());
})(window.MC);
