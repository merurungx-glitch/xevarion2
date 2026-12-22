// MagiBurst II — 始めのタイトル動画（★ 2026-12-21 ご提供・8秒・縦 720×1280・音あり）
//   MB.Intro.play(ready) … ready()＝絵が動き出したとき（または出さないと決めたとき）に1回だけ呼ぶ → 動画が終わったら解決
// ・アプリを開くたびに1回。どこを押してもとばせる。省電力・「演出を短く」・動きをへらす設定・再生できない端末では出さない
// ・動画は切らない（ロゴが左右いっぱい）：あいた上下（横長の画面は左右）は、動画のはしの色をのばした地。作り方は portal/intro.js と同じ
// ・★ 2026-12-22 ご提案：右上に音量マーク（XEVARION II のタイトル動画と同じ）。押した向きはこの端末に覚える（x2a.burst.titleSnd）。まだ押していなければ BGM の設定にしたがう
// ・音が ON なら音つきで始め、端末がゆるさないときは音なしで始めて「タップで音が出ます」（1回目のタップ＝音・そのあと＝とばす）。★ 2026-12-21 音は、もとの動画の音そのまま
// ・丸ごと読んでから出す（fetch → blob）。2.5秒で読めなければ、この回は出さない（次からは保存したものですぐ出る）
(function (MB) {
  'use strict';
  const SRC = 'img/title-720.mp4', WIDE = matchMedia('(min-aspect-ratio: 9/16)');
  const off = () => { try { return X2.power.short() || matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return true; } };
  const KEY = 'x2a.burst.titleSnd';
  const SND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.6L12.5 19V5L7.6 9.5z"/><path class="w" d="M16 9a4.2 4.2 0 0 1 0 6M18.6 6.6a7.6 7.6 0 0 1 0 10.8"/><path class="x" d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';
  const want = () => { let k = null; try { k = localStorage.getItem(KEY); } catch (e) { /* 使えない端末 */ } return k == null ? MB.Save.get().bgm : k === '1'; };
  const later = (ms, v) => new Promise((r) => setTimeout(() => r(v), ms));

  /** 再生を始める。絵が動き出したら true */
  function start(v, sound) {
    v.muted = !sound;
    return new Promise((res) => {
      const ok = () => { clearTimeout(to); v.removeEventListener('playing', ok); res(true); };
      const ng = () => { clearTimeout(to); v.removeEventListener('playing', ok); res(false); };
      const to = setTimeout(() => (!v.paused && v.currentTime > 0 ? ok() : ng()), 2500);
      v.addEventListener('playing', ok, { once: true });
      v.addEventListener('error', ng, { once: true });
      try { const p = v.play(); if (p && p.catch) p.catch(ng); } catch (e) { ng(); }
    });
  }

  MB.Intro = {
    async play(ready) {
      let told = false;
      const tell = () => { if (!told) { told = true; ready(); } };
      if (off() || document.hidden) { tell(); return; }
      const ac = new AbortController();
      const blob = await Promise.race([fetch(SRC, { signal: ac.signal }).then((r) => (r.ok ? r.blob() : null)).catch(() => null), later(2500, null)]);
      if (!blob || blob.size < 1000 || document.hidden) { ac.abort(); tell(); return; }
      const el = document.createElement('div'), url = URL.createObjectURL(blob);
      el.className = 'mv';
      el.innerHTML = '<canvas width="9" height="16" aria-hidden="true"></canvas><video playsinline webkit-playsinline disablepictureinpicture preload="auto" aria-label="MagiBurst II"></video><button type="button" class="mv-skip" aria-label="とばす">SKIP</button><button type="button" class="mv-snd" aria-label="動画の音">' + SND + '</button>';
      const v = el.querySelector('video'), g = el.querySelector('canvas').getContext('2d');
      v.playsInline = true;
      v.src = url;
      document.body.appendChild(el);
      let live = true, rv = 0;
      const on = want(), sb = el.querySelector('.mv-snd');
      let hush = false, ok = on && await start(v, true);
      if (!ok) { ok = await start(v, false); hush = ok && on; }
      const tp = document.createElement('span'), look = () => { sb.classList.toggle('off', v.muted); sb.setAttribute('aria-pressed', String(!v.muted)); if (!hush) tp.remove(); };
      /** 音を出す（始まってすぐなら、はじめから） */
      const unmute = () => { hush = false; v.muted = false; if (v.currentTime < 3) v.currentTime = 0; look(); };
      sb.addEventListener('click', (e) => { e.stopPropagation(); if (v.muted) unmute(); else { v.muted = true; look(); } try { localStorage.setItem(KEY, v.muted ? '0' : '1'); } catch (x) { /* 使えない端末 */ } });
      look();
      if (hush) { tp.className = 'mv-t'; tp.textContent = 'タップで音が出ます'; el.appendChild(tp); }
      if (ok) {
        tell();
        const paint = () => {
          if (!live) return;
          const w = v.videoWidth, h = v.videoHeight;
          if (w) {
            try {
              if (WIDE.matches) { g.drawImage(v, 0, 0, w * 0.08, h, 0, 0, 5, 16); g.drawImage(v, w * 0.92, 0, w * 0.08, h, 4, 0, 5, 16); } else { g.drawImage(v, 0, 0, w, h * 0.06, 0, 0, 9, 8); g.drawImage(v, 0, h * 0.94, w, h * 0.06, 0, 8, 9, 8); }
            } catch (e) { /* まだ絵がない */ }
          }
          rv = v.requestVideoFrameCallback ? v.requestVideoFrameCallback(paint) : requestAnimationFrame(paint);
        };
        paint();
        await new Promise((res) => {
          const to = setTimeout(res, ((v.duration || 8) + 5) * 1000), t0 = performance.now();
          const end = () => { clearTimeout(to); res(); };
          v.addEventListener('ended', end, { once: true });
          el.addEventListener('click', (e) => {
            if (hush && !e.target.closest('button')) { unmute(); return; }
            if (performance.now() - t0 > 250) end();
          });
          document.addEventListener('visibilitychange', () => { if (document.hidden) end(); }, { once: true });
        });
      }
      tell();
      live = false;
      if (v.cancelVideoFrameCallback) v.cancelVideoFrameCallback(rv); else cancelAnimationFrame(rv);
      el.classList.add('out');
      v.pause();
      await later(ok ? 520 : 0);
      el.remove();
      URL.revokeObjectURL(url);
    },
  };
})(window.MB);
