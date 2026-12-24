// MagiMusic — スリープタイマー：長さ（◯時間◯分）か時刻（23:30）で決める板（★ 2026-12-25 ご要望）
import { M, S, $, $$, ic, sheet } from './ui.js';

const two = (n) => String(n).padStart(2, '0');
export const spanT = (m) => (m < 60 ? `${m}分` : `${Math.floor(m / 60)}時間${m % 60 ? `${m % 60}分` : ''}`);
/** 時刻 h:m まで、あと何ミリ秒か（すぎていれば、あした） */
const till = (h, m) => { const n = new Date(), d = new Date(n); d.setHours(h, m, 0, 0); if (d - n < 1000) d.setDate(d.getDate() + 1); return { ms: d - n, next: d.getDate() !== n.getDate() }; };

/** → { min, clock }（clock＝'23:30'。長さで決めたときは空）。やめたら undefined */
export function nap() {
  return new Promise((done) => {
    const v = structuredClone({ k: 'len', len: [0, 30], clock: [], ...(S.set.nap || {}) });   // 前に決めた形から
    if (v.clock.length !== 2) { const d = new Date(Date.now() + 35 * 60000); v.clock = [d.getHours(), Math.floor(d.getMinutes() / 5) * 5]; }
    let out;
    const cell = (i, u) => `<div class="nb"><div><button type="button" data-d="-1" data-i="${i}" aria-label="${u}をへらす">${ic('minus')}</button><input inputmode="numeric" maxlength="2" data-i="${i}" autocomplete="off"><button type="button" data-d="1" data-i="${i}" aria-label="${u}をふやす">${ic('plus')}</button></div><small></small></div>`;
    const w = sheet('時間を決めて止める', `<div class="seg" role="group" aria-label="決め方"><button type="button" data-z="len">長さで</button><button type="button" data-z="clock">時刻で</button></div>
      <div class="nz">${cell(0, '時')}${cell(1, '分')}</div><p class="tip c nt"></p><button type="button" class="bt p w" data-go>この時間で止める</button>`, { onClose: () => { clearInterval(iv); done(out); } });
    const inp = $$('.nz input', w.body), max = () => (v.k === 'len' ? [12, 59] : [23, 59]), cur = () => v[v.k];
    const left = () => (v.k === 'len' ? { ms: (v.len[0] * 60 + v.len[1]) * 60000 } : till(...v.clock));
    const say = () => {
      const l = left(), m = Math.max(1, Math.round(l.ms / 60000)), d = new Date(Date.now() + l.ms);
      $('.nt', w.body).textContent = !l.ms ? '1分より長くしてください。' : v.k === 'len' ? `${spanT(m)}たったら（${d.getHours()}:${two(d.getMinutes())} ごろ）止めます。` : `${l.next ? 'あしたの ' : ''}${v.clock[0]}:${two(v.clock[1])} に止めます（いまから ${spanT(m)}）。`;
      $('[data-go]', w.body).disabled = !l.ms;
    };
    const draw = () => {
      $$('.seg button', w.body).forEach((b) => { b.classList.toggle('on', b.dataset.z === v.k); b.setAttribute('aria-pressed', b.dataset.z === v.k); });
      $$('.nb small', w.body).forEach((e, i) => { e.textContent = i ? '分' : v.k === 'len' ? '時間' : '時'; inp[i].setAttribute('aria-label', e.textContent); });
      inp.forEach((e, i) => { if (document.activeElement !== e) e.value = i && v.k === 'clock' ? two(cur()[i]) : cur()[i]; });
      say();
    };
    /** −・＋：分は5きざみ（端までいったら、反対の端へ） */
    const move = (i, d) => { const n = max()[i] + 1, s = i ? 5 : 1, x = cur()[i]; cur()[i] = i ? ((d > 0 ? Math.floor(x / s) + 1 : Math.ceil(x / s) - 1) * s + 60) % 60 : (x + d + n) % n; inp[i].blur(); draw(); };
    let rep = 0, held = false;
    const stop = () => { clearTimeout(rep); rep = 0; };
    w.body.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-d]'); if (!b || e.button) return; const go = (t) => { rep = setTimeout(() => { held = true; move(+b.dataset.i, +b.dataset.d); go(110); }, t); }; stop(); held = false; go(450); });
    for (const k of ['pointerup', 'pointercancel', 'pointerleave']) w.body.addEventListener(k, stop);
    w.body.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (held) { held = false; return; }   // 長押しのあとの、離したときの1回
      if (b?.dataset.z) { v.k = b.dataset.z; draw(); } else if (b?.dataset.d) move(+b.dataset.i, +b.dataset.d);
      else if (b?.hasAttribute('data-go')) { const l = left(); M.set({ nap: { k: v.k, len: v.len, clock: v.clock } }); out = { min: l.ms / 60000, clock: v.k === 'clock' ? `${v.clock[0]}:${two(v.clock[1])}` : '' }; w.close(); }
    });
    inp.forEach((e, i) => {
      e.addEventListener('focus', () => e.select());
      e.addEventListener('input', () => { e.value = e.value.normalize('NFKC').replace(/\D/g, '').slice(0, 2); cur()[i] = Math.min(max()[i], +e.value || 0); say(); });
      e.addEventListener('blur', () => setTimeout(draw, 0));
      e.addEventListener('keydown', (k) => { if (k.key === 'Enter' && !k.isComposing) { e.blur(); if (i === 0) inp[1].focus(); } else if (k.key === 'ArrowUp' || k.key === 'ArrowDown') { k.preventDefault(); move(i, k.key === 'ArrowUp' ? 1 : -1); } });
    });
    const iv = setInterval(say, 5000);
    draw();
  });
}
