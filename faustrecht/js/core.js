import * as THREE from '../vendor/three.module.min.js'; export { THREE };
export const G = {}, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const hash = (a, b = 0, c = 0) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const q = t => t * t * t * (t * (t * 6 - 15) + 10);
export const n2 = (x, z, s = 0) => { const X = Math.floor(x), Z = Math.floor(z), u = q(x - X), v = q(z - Z); return lerp(lerp(hash(X, Z, s), hash(X + 1, Z, s), u), lerp(hash(X, Z + 1, s), hash(X + 1, Z + 1, s), u), v); };
export const fb = (x, z, o = 5, s = 0) => { let a = .5, r = 0; for (let i = 0; i < o; i++) { r += a * n2(x, z, s + i * 7); const t = x * 1.62 + z * 1.18; z = z * 1.62 - x * 1.18; x = t; a *= .5; } return r; };
export const n3 = (x, y, z, s = 0) => { const Y = Math.floor(y); return lerp(n2(x, z, s + Y * 131), n2(x, z, s + Y * 131 + 131), q(y - Y)); };
export const LOOK = new URLSearchParams(location.search).get('l') || 'a';
