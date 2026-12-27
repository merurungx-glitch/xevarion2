// XEVARION II — 新しい動き（LIVE β）の橋の共通部分（★ 2026-12-15 美月（クリスマス）も足したので、美月の橋 live-miduki.js から分けた）
// ・エンジン（顔・層・仕草・描く）は tools/build_live.py が作る live-<子>-engine.js
// ・ここは「いまの姿勢」を毎コマ作るだけ：ふだん（呼吸・まばたき・目線・髪と服のゆれ）＋ 仕草（呼ぶ側が cue で選ぶ）＋ 押したときの布のゆれ
// ・PC はマウスのほうを見る（指で押したときは動かさない）
// ・舞台・止めた絵・守り・止める条件・GL を捨てる／作り直すのは live.js
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** E＝エンジン・ORDER＝押すたびの仕草の順・face＝顔のまん中（元の絵の座標・目線の起点） */
/** 表情（mood）のもと：えがお・ほおの赤み・目をとじる・首のかたむき（度）・うつむき */
const FLAT = { smile: 0, blush: 0, shut: 0, tilt: 0, nod: 0 };

export function makeCreate(E, ORDER, face = [480, 170]) {
  return function create(img, stage, frame) {
    const ext = {};   // 層の切り出し（重い）を1回だけにする入れ物（initSkin が cache に入れる）
    const taps = E.tapResponse();
    const chain = E.springs();
    let clock = Math.random() * 20, active = 0, age = 99, n = Math.floor(Math.random() * ORDER.length);
    let ax = 0, ay = 0, tx = 0, ty = 0, cut = null, blend = 1, pose = null, skin = null;
    // ★ 2026-12-28 好きな言葉を話す（新春のごあいさつ）
    const own = E.cues.map((c) => [c.speech, c.duration]);   // もとのセリフの口の動き（ふだんの仕草にもどすとき用）
    const now = { ...FLAT };
    let mood = FLAT, tk = null, held = false;
    const back = (i) => { [E.cues[i].speech, E.cues[i].duration] = own[i]; };
    /** 表情と、話しているあいだの小さなうなずきを足す */
    const express = (m, dt) => {
      const q = 1 - Math.exp(-dt * 5.2);
      for (const k in FLAT) now[k] += ((mood[k] || 0) - now[k]) * q;
      let nod = now.nod, tilt = now.tilt;
      if (tk) {
        const a = age - tk.off;
        tk.k += ((a > -0.1 && a < tk.end ? 1 : 0) - tk.k) * (1 - Math.exp(-dt * 8));
        nod += tk.k * (1.3 * Math.sin(clock * 5.3) + 0.8 * Math.sin(clock * 8.9));
        for (const t of tk.hits) nod += 3.6 * Math.exp(-(((a - t - 0.09) / 0.13) ** 2));   // 言葉のはじめで、小さくうなずく
        tilt += tk.k * 0.75 * Math.sin(clock * 2.3);
      }
      m.smile = clamp(m.smile + now.smile, 0, 1);
      m.blush = clamp(m.blush + now.blush, 0, 1);
      if (now.shut > 0.01) { m.closeL = Math.max(m.closeL, now.shut); m.closeR = Math.max(m.closeR, now.shut); }
      m.nod += nod;
      m.tilt += tilt * Math.PI / 180;
      m.ct = Math.cos(m.tilt); m.st = Math.sin(m.tilt);
    };

    // 目線：顔のあたりからマウスまでの向き（-1〜1）
    const onMove = (e) => {
      if (held || e.pointerType === 'touch') return;
      const b = stage.getBoundingClientRect(), F = frame();
      if (!F || !b.width) return;
      const fx = b.left + F.ox + face[0] * F.s, fy = b.top + F.oy + face[1] * F.s;
      tx = clamp(((e.clientX - fx) / Math.max(320, b.width * 0.5)) * 1.2, -1, 1);
      ty = clamp(((e.clientY - fy) / Math.max(320, b.height * 0.5)) * 1.2, -1, 1);
    };
    const onLeave = () => { if (!held) tx = ty = 0; };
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
        if (tk || held) express(m, dt);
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
        back(i); tk = null;
        cut = pose; blend = 0; active = i; age = 0;
        const c = E.cues[i];
        return { id: c.id, line: c.line, ms: Math.round(c.duration * 1000) };
      },
      /** ★ 2026-12-28 話す：beats＝口の形 [[秒, 開き, 丸み], …]（portal/newyear-script.js の speech が読みがなから作る）・hits＝言葉のはじめの秒
       *  cue＝いっしょにする仕草（無ければ、話すだけ）・m＝表情（FLAT の名前）。長さは beats の終わりまで */
      talk(beats, { cue = '', hits = [], m = null } = {}) {
        const i = Math.max(0, E.cues.findIndex((c) => c.id === cue)), off = cue ? 0 : 30, end = beats.length ? beats[beats.length - 1][0] + 0.35 : 0;
        for (let j = 0; j < own.length; j++) back(j);
        E.cues[i].speech = beats.map(([t, h, r]) => [t + off, h, r]);   // 仕草なし＝仕草の動きが終わったあとの時刻（30秒〜）で、口だけ動かす
        E.cues[i].duration = Math.max(cue ? own[i][1] : 0, off + end);
        cut = pose; blend = 0; active = i; age = off;
        tk = { off, end, hits, k: tk ? tk.k : 0 };
        if (m) mood = m;
      },
      /** 口をとじる（とちゅうで文字を全部出したとき・仕草はつづける） */
      quiet() { if (tk) { E.cues[active].speech = []; tk.end = Math.min(tk.end, age - tk.off); tk.hits = []; } },
      /** 表情だけ変える */
      mood(m) { mood = m || FLAT; held = true; },
      /** 目線を決める（-1.4〜1.4・右と下が＋）。呼んだあとは、マウスのほうを見ない */
      look(x, y = 0) { held = true; tx = clamp(x, -1.4, 1.4); ty = clamp(y, -1.4, 1.4); },
      /** 押した所（元の絵の座標）から胸元の布とペンダントがゆれる */
      tap(x, y) { if (pose) taps.hit(pose, x, y); },
      dispose() {
        removeEventListener('pointermove', onMove);
        document.documentElement.removeEventListener('pointerleave', onLeave);
      },
    };
  };
}
