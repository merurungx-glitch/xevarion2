// XEVARION II — 新キャラの登場の演出の背景（★ 2026-12-30・portal/debut.js）：1枚のシェーダーで、夜空と流れ星・5つの属性の模様・2色の分かれ目を描く
const VS = '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `#version 300 es
precision highp float;
uniform vec2 R, F; uniform float T, Q, B, S, W, X; uniform int E, G; uniform vec3 C[6];
out vec4 o;
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 h2(vec2 p){ float n = h1(p); return vec2(n, h1(p + n + 7.1)); }
vec2 g2(vec2 i){ float a = h1(i) * 6.2832; return vec2(cos(a), sin(a)); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p), w = f * f * f * (f * (f * 6. - 15.) + 10.); return clamp(.5 + .78 * mix(mix(dot(g2(i), f), dot(g2(i + vec2(1, 0)), f - vec2(1, 0)), w.x), mix(dot(g2(i + vec2(0, 1)), f - vec2(0, 1)), dot(g2(i + vec2(1, 1)), f - vec2(1, 1)), w.x), w.y), 0., 1.); }
float fb(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * ns(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
float ray(vec2 p, float k, float t){ vec2 d = normalize(p + 1e-5); return pow(ns(d * k + t) * .62 + ns(d * k * 2.3 - t * 1.4 + 5.) * .38, 3.); }
float web(vec2 p, float t){ float s = 0.; for (int i = 0; i < 3; i++) { float f = float(i); vec2 q = p * (1. + f * .55) + vec2(t * (.13 + f * .05), t * (.1 - f * .08)) + f * 7.3; q += .5 * vec2(ns(q * 1.3 + t * .27), ns(q * 1.3 + 9. - t * .23)); s += pow(1. - abs(ns(q * 1.9) - .5) * 2., 11.) * (1. - f * .22); } return s; }
float disc(vec2 p, float n, float t, float r0, float soft){ vec2 g = p * n + vec2(0., t), i = floor(g), f = fract(g) - .5, h = h2(i); float r = r0 * (.35 + .65 * h.x); float d = length(f - (h2(i + 3.7) - .5) * (1. - 2. * r)); return smoothstep(r, r * soft, d) * (.55 + .45 * smoothstep(r * .5, r * .95, d)) * step(.35, h.y) * (.6 + .4 * sin(T * (.5 + h.x) + h.y * 30.)); }
float star(vec2 p, float n){ vec2 g = p * n, i = floor(g), f = fract(g) - .5, h = h2(i); float d = length(f - (h2(i + 1.3) - .5) * .8); return step(.7, h.x) * smoothstep(.1, 0., d) * (.55 + .45 * sin(T * (1. + 3. * h.x) + h.y * 40.)) * h.y; }
vec3 night(vec2 u, vec2 p){
  vec3 k = mix(vec3(.2, .13, .42), vec3(.018, .028, .12), smoothstep(-.05, .8, u.y)); k += vec3(.55, .26, .5) * pow(max(0., 1. - u.y), 3.2) * .7;
  k += vec3(.3, .36, .95) * pow(fb(p * 1.25 + vec2(T * .012, 0.)), 3.) * 1.5 + vec3(.6, .2, .7) * pow(fb(p * 1.7 + 8.), 4.) * 1.4;
  k += (star(p, 9.) + star(p + 4., 15.) * .8 + star(p + 9., 26.) * .6) * vec3(.92, .95, 1.);
  if (Q < 1.) { vec2 a = vec2(.85, 1.55), h = a * (1. - Q), v = p - h, n = normalize(a); float al = dot(v, n), pe = length(v - n * al), l = length(v); k += vec3(.75, .88, 1.) * (step(0., al) * exp(-max(al, 0.) * 2.1) * exp(-pe * pe * 2600. / (1. + max(al, 0.) * 5.)) * 1.3 * smoothstep(0., .1, Q) + exp(-l * l * 1500.) * 2.4 + exp(-l * 9.) * .42); }
  return k;
}
vec3 el(int e, vec2 u, vec2 p, vec3 a, vec3 b, vec3 c){
  float y = u.y + p.x * .12; vec3 k = mix(mix(a, b, smoothstep(1.02, .42, y)), c, smoothstep(.5, -.18, y)); float r = length(p);
  if (e == 2) { k += web(p * 2.3, T) * .2 * mix(vec3(1.), a, .5); k += disc(p, 3.1, -T * .16, .3, .9) * .16 + disc(p + 5., 5.6, -T * .3, .3, .9) * .13; }
  else if (e == 3) { float l = fb(p * 1.7 + vec2(T * .05, 0.) + .7 * vec2(fb(p * 2. + T * .08), fb(p * 2. + 5.))); k = mix(k, c, smoothstep(.5, .3, l) * .42); k += disc(p, 2.3, T * .05, .45, .84) * .2 + disc(p + 3., 3.9, T * .08, .42, .8) * .16; float s = dot(p, vec2(.88, .47)); k += pow(ns(vec2(s * 4.2, T * .13)), 4.) * .6 * smoothstep(-.9, .8, p.y); }
  else if (e == 1) { float f = fb(vec2(p.x * 2.5, p.y * 1.5 - T * .85) + .7 * vec2(fb(p * 2. - vec2(0., T * .5)), 0.)); k = mix(mix(c, b, smoothstep(.24, .55, f)), a, smoothstep(.5, .86, f + (.3 - u.y) * .35)); }
  else if (e == 4) { k += ray(p, 6., T * .12) * .9; k += disc(p, 4.2, -T * .06, .2, .6) * .3; }
  else if (e == 5) { float n = 2.4 / (r + .4) + T * .12; vec2 q = mat2(cos(n), sin(n), -sin(n), cos(n)) * p; float f = fb(q * 2.2 + T * .06); k = mix(k, c * .6, smoothstep(.6, .3, f) * .7); k += a * pow(f, 3.) * .7 + (star(p, 11.) + star(p + 3., 19.)) * .8; }
  k += ray(p, 5., T * .09) * .34 * a + exp(-r * r * 3.2) * .3 * a;
  return k;
}
void main(){
  vec2 u = gl_FragCoord.xy / R, p = (gl_FragCoord.xy - vec2(F.x, 1. - F.y) * R) / min(R.x, R.y);
  float r = length(p);
  vec3 k;
  if (E == 0) k = night(u, p);
  else {
    k = el(E, u, p, C[0], C[1], C[2]);
    if (X > 0.) { float d = (gl_FragCoord.x - R.x * .5) / min(R.x, R.y) + (u.y - .5) * -.34 * R.y / min(R.x, R.y); vec3 q = el(G, u, p, C[3], C[4], C[5]); k = mix(k, q, smoothstep(-.004, .004, d)); k += (exp(-abs(d) * 46.) * .9 + exp(-abs(d) * 7.) * .28); }
  }
  if (S > .01) {
    float a = radians(11.); vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * p; float ln = 0.;
    for (int i = 0; i < 2; i++) { float y = q.y * (34. + 40. * float(i)), id = floor(y), v = h1(vec2(id, 3. + float(i))), x = fract(q.x * .3 * (.5 + v) - T * (1.7 + 2.6 * v) + v * 9.); ln += smoothstep(0., .7, x) * smoothstep(1., .82, x) * step(.45, v) * smoothstep(.5, .05, abs(fract(y) - .5)); }
    k = mix(k, C[2] * (.42 + .3 * u.y) + ln * mix(C[0], vec3(1.), .4) * .95, S);
  }
  k += B * (ray(p, 7., T * .22) * 1.9 + exp(-r * 2.4) * .8) + exp(-pow((r - W) * (9. / (1. + W * 2.)), 2.)) * max(0., 1. - W * .55) * .95;
  o = vec4(k, 1.);
}`;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

/** 使えないときは null */
export function createSky(cv, EL) {
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.warn('debut-gl', gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(pr, 'p');
  gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const L = Object.fromEntries(['R', 'F', 'T', 'Q', 'B', 'S', 'W', 'X', 'E', 'G', 'C'].map((n) => [n, gl.getUniformLocation(pr, n)]));
  const col = Object.values(EL).map((e) => e.slice(1, 4).flatMap(rgb)), t0 = performance.now() / 1000;
  let lost = false;
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });
  return {
    size(w, h) { const k = Math.min(1, 1100 / Math.max(w, h)) * Math.min(1.25, devicePixelRatio || 1); cv.width = Math.round(w * k); cv.height = Math.round(h * k); gl.viewport(0, 0, cv.width, cv.height); },
    draw(t, s) {
      if (lost) return;
      gl.uniform2f(L.R, cv.width, cv.height); gl.uniform2f(L.F, s.fx, s.fy);
      gl.uniform1f(L.T, t - t0 + 20); gl.uniform1f(L.Q, s.q); gl.uniform1f(L.B, s.b); gl.uniform1f(L.S, s.e ? s.s : 0); gl.uniform1f(L.W, s.w); gl.uniform1f(L.X, s.x);
      gl.uniform1i(L.E, s.e); gl.uniform1i(L.G, s.g);
      gl.uniform3fv(L.C, [...(col[s.e - 1] || col[1]), ...(col[s.g - 1] || col[1])]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    end() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
