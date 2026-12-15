// XEVARION II — 新しい動き（LIVE β）の橋の共通部分（★ 2026-12-15 美月（クリスマス）も足したので、美月の橋 live-miduki.js から分けた）
// ・エンジン（顔・層・仕草・描く）は tools/build_live.py が作る live-<子>-engine.js
// ・ここは「いまの姿勢」を毎コマ作るだけ：ふだん（呼吸・まばたき・目線・髪と服のゆれ）＋ 仕草（呼ぶ側が cue で選ぶ）＋ 押したときの布のゆれ
// ・PC はマウスのほうを見る（指で押したときは動かさない）
// ・舞台・止めた絵・守り・止める条件・GL を捨てる／作り直すのは live.js
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** E＝エンジン・ORDER＝押すたびの仕草の順・face＝顔のまん中（元の絵の座標・目線の起点） */
export function makeCreate(E, ORDER, face = [480, 170]) {
  return function create(img, stage, frame) {
    const ext = {};   // 層の切り出し（重い）を1回だけにする入れ物（initSkin が cache に入れる）
    const taps = E.tapResponse();
    const chain = E.springs();
    let clock = Math.random() * 20, active = 0, age = 99, n = Math.floor(Math.random() * ORDER.length);
    let ax = 0, ay = 0, tx = 0, ty = 0, cut = null, blend = 1, pose = null, skin = null;

    // 目線：顔のあたりからマウスまでの向き（-1〜1）
    const onMove = (e) => {
      if (e.pointerType === 'touch') return;
      const b = stage.getBoundingClientRect(), F = frame();
      if (!F || !b.width) return;
      const fx = b.left + F.ox + face[0] * F.s, fy = b.top + F.oy + face[1] * F.s;
      tx = clamp(((e.clientX - fx) / Math.max(320, b.width * 0.5)) * 1.2, -1, 1);
      ty = clamp(((e.clientY - fy) / Math.max(320, b.height * 0.5)) * 1.2, -1, 1);
    };
    const onLeave = () => { tx = ty = 0; };
    addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);

    return {
      /** GL を作る（WebGL2 が使えない → 投げる）。止めたあと動かし直すときも呼ぶ（層は前のものを使う） */
      skin() { skin = E.initSkin(img, ext); return skin; },
      update(dt) {
        clock += dt; age += dt;
        const k = 1 - Math.exp(-dt * 5.9);
        ax += k * (tx - ax); ay += k * (ty - ay);
        const m = E.perform(clock, active, age, ax, ay);
        if (cut && blend < 1) { blend = Math.min(1, blend + dt); E.blendGesture(m, cut, blend, 0.215); }
        pose = taps.apply(E.motionFrame(m, chain(m, dt)), dt);
      },
      /** 描く（w・h＝canvas の画素・k＝元の絵 1px が何画素か・ox・oy＝元の絵の左上の位置）。描けなかったら null */
      render(w, h, k, ox, oy) {
        if (!skin) return null;
        if (!pose) this.update(0);
        return skin.render(w, h, k, ox, oy, pose);
      },
      /** 仕草をはじめる → { id, line（セリフ）, ms（長さ） } */
      play(kind) {
        const id = kind === 'next' ? ORDER[n++ % ORDER.length] : kind;
        const i = E.cues.findIndex((c) => c.id === id);
        if (i < 0) return null;
        cut = pose; blend = 0; active = i; age = 0;
        const c = E.cues[i];
        return { id: c.id, line: c.line, ms: Math.round(c.duration * 1000) };
      },
      /** 押した所（元の絵の座標）から胸元の布とペンダントがゆれる */
      tap(x, y) { if (pose) taps.hit(pose, x, y); },
      dispose() {
        removeEventListener('pointermove', onMove);
        document.documentElement.removeEventListener('pointerleave', onLeave);
      },
    };
  };
}
