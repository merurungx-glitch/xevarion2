// MagiMusic — 控えのファイル（.zip・つめずにまとめるだけ）を作る・読む（★ 2026-12-24）
// ・ふつうの zip なので、パソコンでひらけば中の .m4a がそのまま聴ける
let T = null;
const table = () => (T ||= Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }));
async function crc(blob, on) {
  const t = table();
  let c = 0xffffffff;
  for (let p = 0; p < blob.size; p += 4194304) {
    const b = new Uint8Array(await blob.slice(p, p + 4194304).arrayBuffer());
    for (let i = 0; i < b.length; i++) c = t[(c ^ b[i]) & 255] ^ (c >>> 8);
    on?.(b.length);
  }
  return (c ^ 0xffffffff) >>> 0;
}
const rec = (l) => { const n = l.reduce((a, [w]) => a + w, 0), v = new DataView(new ArrayBuffer(n)); let p = 0; for (const [w, x] of l) { w === 2 ? v.setUint16(p, x, true) : v.setUint32(p, x, true); p += w; } return new Uint8Array(v.buffer); };
const stamp = (d) => [(d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()];

/** entries＝[{ name, blob }] → zip の Blob */
export async function make(entries, on) {
  const parts = [], dir = [], [tm, dt] = stamp(new Date());
  let at = 0;
  for (const e of entries) {
    const nm = new TextEncoder().encode(e.name), c = await crc(e.blob, on), n = e.blob.size;
    parts.push(rec([[4, 0x04034b50], [2, 20], [2, 0x800], [2, 0], [2, tm], [2, dt], [4, c], [4, n], [4, n], [2, nm.length], [2, 0]]), nm, e.blob);
    dir.push(rec([[4, 0x02014b50], [2, 20], [2, 20], [2, 0x800], [2, 0], [2, tm], [2, dt], [4, c], [4, n], [4, n], [2, nm.length], [2, 0], [2, 0], [2, 0], [2, 0], [4, 0], [4, at]]), nm);
    at += 30 + nm.length + n;
  }
  const size = dir.reduce((a, b) => a + b.length, 0);
  return new Blob([...parts, ...dir, rec([[4, 0x06054b50], [2, 0], [2, 0], [2, entries.length], [2, entries.length], [4, size], [4, at], [2, 0]])], { type: 'application/zip' });
}
/** zip を読む → Map(名前 → { size, blob() })。zip でなければ null */
export async function read(file) {
  const tail = new DataView(await file.slice(Math.max(0, file.size - 65600)).arrayBuffer());
  let p = tail.byteLength - 22;
  while (p >= 0 && tail.getUint32(p, true) !== 0x06054b50) p--;
  if (p < 0) return null;
  const n = tail.getUint16(p + 10, true), len = tail.getUint32(p + 12, true), at = tail.getUint32(p + 16, true);
  const v = new DataView(await file.slice(at, at + len).arrayBuffer()), out = new Map();
  for (let i = 0, q = 0; i < n && q + 46 <= v.byteLength && v.getUint32(q, true) === 0x02014b50; i++) {
    const how = v.getUint16(q + 10, true), size = v.getUint32(q + 20, true), nl = v.getUint16(q + 28, true), off = v.getUint32(q + 42, true);
    const name = new TextDecoder().decode(new Uint8Array(v.buffer, q + 46, nl));
    out.set(name, {
      size,
      async blob(type = '') {
        const h = new DataView(await file.slice(off, off + 30).arrayBuffer()), s = off + 30 + h.getUint16(26, true) + h.getUint16(28, true), b = file.slice(s, s + size, type);
        if (how === 0) return b;
        if (how !== 8) throw new Error('zip');
        return new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw')), { headers: { 'content-type': type } }).blob();   // パソコンでまとめ直した zip
      },
    });
    q += 46 + nl + v.getUint16(q + 30, true) + v.getUint16(q + 32, true);
  }
  return out;
}
