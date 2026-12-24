// Loads one city: header JSON + typed arrays, gzip-packed.
const TYPES = { i2: Int16Array, u2: Uint16Array, u1: Uint8Array, u4: Uint32Array, i1: Int8Array, f4: Float32Array, i4: Int32Array };

/** data/<id>.json holds one string: the gzip-packed bytes in base64. */
export async function unpack(id, total, onProgress) {
  const res = await fetch(`data/${id}.json`);
  if (!res.ok) throw new Error(`${id}: ${res.status}`);
  const parts = []; let got = 0; const reader = res.body?.getReader?.(); if (!reader) { const b = new Uint8Array(await res.arrayBuffer()); parts.push(b); got = b.length; onProgress?.(1); }
  while (reader) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length; onProgress?.(Math.min(1, got / total)); }
  const text = new Uint8Array(got); let o = 0; for (const p of parts) { text.set(p, o); o += p.length; }
  const T = new Uint8Array(256); for (let i = 0; i < 64; i++) T['ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'.charCodeAt(i)] = i;
  let e = got; while (e && text[e - 1] !== 34) e--; e--; const pad = text[e - 1] === 61 ? (text[e - 2] === 61 ? 2 : 1) : 0, n = (e - 1) / 4 * 3, out = new Uint8Array(n);
  for (let i = 1, k = 0; i < e; i += 4) { const v = T[text[i]] << 18 | T[text[i + 1]] << 12 | T[text[i + 2]] << 6 | T[text[i + 3]]; out[k++] = v >> 16; out[k++] = v >> 8; out[k++] = v; }
  return new Uint8Array(await new Response(new Blob([out.subarray(0, n - pad)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
export async function loadCity(id, onProgress) {
  const bytes = await unpack(id, CITY_BYTES[id] || 1, onProgress);
  const n = new DataView(bytes.buffer).getUint32(0, true);
  const H = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + n))), base = 4 + n, D = { ...H };
  for (const [k, [off, size, t]] of Object.entries(H.sec)) D[k] = new TYPES[t](bytes.buffer, base + off, size);
  return D;
}
export const CITY_BYTES = { rome: 5380838, florence: 1420422, venice: 2325766 };

/** Ground height, split into the same two triangles per cell as the ground mesh. */
export function heightField(D) {
  const { bb, cell, gx, gz, terrain: T } = D;
  if (D.city === 'rome' && !D.flat) { D.flat = 1; const X = 835.9, Z = 638.3, c = Math.cos(-.12566), s = Math.sin(-.12566), i0 = (X - 200 - bb[0]) / cell | 0, j0 = (Z - 200 - bb[1]) / cell | 0, n = 400 / cell | 0; // the Colosseum stands on level ground, the survey under it does not
    for (let j = j0; j <= j0 + n; j++) for (let i = i0; i <= i0 + n; i++) { const x = bb[0] + i * cell - X, z = bb[1] + j * cell - Z, r = Math.hypot((c * x + s * z) / 94, (c * z - s * x) / 78); let k = Math.max(0, Math.min(1, (1.95 - r) / .75)); k = k * k * (3 - 2 * k); const q = j * gx + i; T[q] = Math.round(T[q] + (246 - T[q]) * k); } }
  return (x, z) => {
    let u = (x - bb[0]) / cell, v = (z - bb[1]) / cell;
    u = Math.max(0, Math.min(gx - 1.001, u)); v = Math.max(0, Math.min(gz - 1.001, v));
    const i = u | 0, j = v | 0; u -= i; v -= j; const k = j * gx + i, a = T[k], b = T[k + 1], c = T[k + gx], d = T[k + gx + 1];
    return (u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v)) * .1;
  };
}
/** Same integer hash in JS and GLSL, so near window geometry lands on the painted window. */
export function hash(a, b = 0, c = 0) {
  let h = Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791);
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return h >>> 0;
}
export const h01 = (a, b, c) => (hash(a, b, c) & 0xffff) / 65535;
