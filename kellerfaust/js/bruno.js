// Der Gegner als Trickfilm: jede Bewegung ist eine gezeichnete Bildfolge, dazu räumliche Drehung, Wucht und Licht.
// Bruno hat eigene Bilder, die anderen teilen sich einen Körper und bekommen Figur, Farben, Hemd und Kopf dazu
import { FILM } from './filmdaten.js'; import { HALTUNG, KMASS } from './kopfdaten.js'; import { mal, netzP, GX, GY, paket, vergiss, lade, halte, loesch } from './gl.js';
const { sin, cos, abs, exp, hypot } = Math, kl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, weich = t => { t = kl(t); return t * t * (3 - 2 * t); };
const BI = {}, KO = []; let satz = null, leute = null; export const STURZ = [];
/** Bildsatz und Kopf eines Gegners laden, den vorigen vorher aus dem Speicher nehmen */
export async function ladeFigur(g, f = () => {}) { const s = g.kopf ? 'koerper' : 'film', N = Object.keys(FILM); let k = 0; const neuS = satz !== s, neuK_ = g.kopf && leute !== g.kopf, zahl = (neuS ? N.length : 0) + (neuK_ ? 8 : 0) || 1, eins = () => f(.5 + ++k / zahl * .5);
  if (neuK_ || !g.kopf) { KO.forEach(loesch); KO.length = 0; leute = null; } if (neuS) { for (const n in BI) { loesch(BI[n]); delete BI[n]; } STURZ.length = 0; satz = null; await paket(s, q => f(q * .5)); const W = N.slice(); await Promise.all(Array.from({ length: 6 }, async () => { while (W.length) { const n = W.shift(), p = s + '/' + n, spaet = n[0] === 'k'; BI[n] = await (spaet ? halte : lade)(p, p + '_n', s === 'koerper' ? p + '_v' : 0); eins(); } })); for (const n of N) if (n[0] === 'k') STURZ.push(BI[n]); satz = s; vergiss(s); }
  if (neuK_) { const L = await Promise.all(Array.from({ length: 8 }, (_, i) => lade(`kopf/${g.kopf}${i}`, `kopf/${g.kopf}${i}_n`).then(b => { eins(); return b; }))); KO.push(...L); leute = g.kopf; } f(1); }
export const bereit = g => satz === (g.kopf ? 'koerper' : 'film') && leute === (g.kopf || null);
/* Bewegungsfeld zwischen zwei Bildern: jeder Punkt des Körpers gleitet zum nächsten Bild */
const FL = {}; for (const [k, s] of Object.entries((await paket('gemein')).fluss)) { const b = atob(s), a = FL[k] = new Int8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); }
const K = 1.2, Y0 = 66; // Clip-Bildpunkt -> Spielmaß
/* Folgen: [Bild, Dauer in 1/24 s, gespiegelt]. r = läuft zu Ende, bevor er wieder in Deckung geht; schmal = nur, wenn der Bildrand es verdeckt */
const F = {
  steh: { l: 1, b: Array.from({ length: 22 }, (_, i) => [9 + i, 2.5]) },
  hol: { b: [[54, 1], [56, 1.2], [57, 1.2], [58, 99]], nah: [[54, 1], [56, 1.4], [57, 99]] },
  schlag: { r: 1, b: [[59, .7], [60, .7], [61, .8], [62, 2.6], [63, 1.2], [64, 1.6], [66, 1.6], [68, 1.6], [70, 1.6]] },
  holhaken: { b: [[36, 1], [38, 1], [40, 1.4], [42, 1.6], [44, 1.2], [46, 1.2], [47, 1], [48, 99]], nah: [[36, 1], [38, 1], [40, 1.4], [42, 1.6], [44, 1.2], [46, 1.2], [47, 99]] },
  haken: { r: 1, b: [[49, 1], [50, 1], [51, 1], [52, 1.8], [53, 1.8], [54, 2.6], [56, 1.4], [66, 1.6], [68, 1.6], [70, 1.6]] },
  holtief: { b: [['m14', 1.4], ['m16', 1.6], ['m18', 2.4], ['m26', 99]] },
  tief: { r: 1, b: [['m41', .6], ['m42', .8], ['m43', 1], ['m45', 3], ['m51', 1.4], ['m53', 1.6], ['m56', 1.8]] },
  kopf: { r: 1, b: [[79, .8], [80, .9], [81, .9], [82, 1.4], [84, 2.4], [90, 1.2], [92, 1.4], [94, 1.6], [96, 1.8], [98, 1.8], [100, 1.4]], nah: [[79, 1], [80, 3.4], [94, 2], [96, 2], [98, 2], [100, 1.4]] },
  bauch: { r: 1, b: [[113, .8], [114, .9], [115, .9], [116, 1], [118, 2.6], [122, 1.6], [132, 1.2], [134, 1.3], [136, 1.4], [138, 1.4], [140, 1.4]] },
  offen: { l: 1, vor: [[114, 1], [115, 1], [116, 1]], b: [[118, 2.5], [122, 2.5], [126, 2.5], [130, 2.5], [126, 2.5], [122, 2.5]] },
  taumel: { l: 1, b: [['m136', 4.4], ['m140', 4.4], ['m144', 4.4], ['m148', 4.4], ['m152', 4.4], ['m156', 4.4], ['m160', 4.4]] },
  mut: { r: 1, b: [['m80', 1.6], ['m86', 1], ['m88', 2.4], ['m94', 1.6], ['m96', 1.6], ['m100', 3], ['m106', 3.4], ['m112', 2], ['m115', 1.6], ['m118', 1.6]] },
  jubel: { l: 1, vor: [['m88', 2], ['m94', 1.6], ['m96', 1.6]], b: [['m100', 4], ['m106', 4], ['m112', 3], ['m115', 2.4], ['m94', 2.4], ['m115', 2.4], ['m112', 3], ['m106', 4]] },
  fall: { r: 1, b: [['k25', 1.6], ['k29', 1.6], ['k33', 1.6], ['k35', 1.7], ['k37', 1.7], ['k39', 1.7], ['k41', 1.7], ['k43', 1.7], ['k45', 1.7], ['k48', 1.8], ['k52', 1.8], ['k56', 1.8], ['k60', 3], ['k63', 3]] }, liegen: { l: 1, b: [['k60', 6], ['k63', 7], ['k66', 9], ['k63', 7]] },
  auf: { r: 1, b: [['k66', 1.6], ['k152', 2.6], ['k156', 2.6], ['k160', 2.6], ['k164', 2.6], ['k168', 2.4], ['k172', 2.4], ['k176', 2.4], ['k180', 3], ['k186', 5], ['k196', 2.4], ['k200', 2.4], ['k204', 2.4], ['k208', 2.4], ['k213', 3], ['k216', 1.6], ['k218', 1.6], ['k220', 1.6]] }
};
/* Handschuh, der auf dich zufliegt: Mitte im Bild und Vergrößerung */
const NAH = { m43: [270, 610, .16], m45: [268, 612, .30], m51: [285, 600, .20], m42: [250, 590, .08], 60: [470, 330, .06], 61: [520, 345, .22], 62: [515, 350, .52], 63: [505, 345, .40], 64: [480, 345, .20], 51: [420, 380, .16], 52: [440, 400, .34], 53: [455, 400, .30], 54: [470, 410, .18] };
class Fd { constructor(k, d) { this.k = k; this.d = d; this.x = this.v = this.z = 0; } tu(dt) { for (let i = 0; i < 2; i++) { this.v += ((this.z - this.x) * this.k - this.v * this.d) * dt / 2; this.x += this.v * dt / 2; } } }
export class Bruno {
  constructor() { this.g = {}; this.T = 0; this.sicht_ = 0; this.seh = 0; this.tief = 0; this.yw = new Fd(130, 12); this.du = new Fd(190, 17); this.na = new Fd(420, 26); this.ux = new Fd(210, 21); this.uy = new Fd(210, 21); this.a = 'steh'; this.dann = null; this.sp = 1; this.start('steh', 1, {}); }
  start(a, s, o) { const alt = this.n ? this.kopfPunkt() : null; const f = F[a] || F.steh; this.a = a; this.f = f; this.o = o; this.dann = null; this.b = (this.breit && f.nah) || f.b; this.vor = f.vor || null; this.i = 0; this.r = (this.vor || this.b)[0][1]; this.spg = a === 'hol' || a === 'schlag' || a === 'holtief' ? s < 0 : a === 'holhaken' || a === 'haken' || a === 'tief' ? s > 0 : a === 'kopf' ? s > 0 : false; this.sp = s;
    this.du.z = a === 'tief' ? 50 : 0; this.na.z = 0; if (a === 'kopf') this.yw.v += -s * 7; if (a === 'schlag' || a === 'tief') this.yw.v += -s * 4; if (a === 'haken') this.yw.v += -s * 6;
    /* Übergang: der Kopf startet dort, wo er war, und gleitet in die neue Haltung */ if (alt) { const e = (this.vor || this.b)[0]; this.n = e[0]; this.m = !!e[2] !== this.spg; const q = this.kopfPunkt(); this.ux.x += (alt[0] - q[0]) * .8; this.uy.x += (alt[1] - q[1]) * .85; } }
  mach(a, s, o = {}) { if (!F[a]) a = 'steh'; if (this.f.r && !this.fertig && (F[a].l || a === this.a && !o.neu && a !== 'kopf' && a !== 'bauch')) { this.dann = [a, s, o]; return; } if (a === this.a && F[a].l) return; this.start(a, s, o); }
  get fertig() { return !this.vor && this.i >= this.b.length - 1 && this.r <= 0; }
  tu(dt) { this.T += dt; let L = this.vor || this.b; this.r -= dt * 24 * (this.a === 'steh' ? 1 + this.tief * .1 : 1); while (this.r <= 0) { if (this.i < L.length - 1) this.r += L[++this.i][1]; else if (this.vor) { this.vor = null; L = this.b; this.i = 0; this.r += L[0][1]; } else if (this.f.l) { this.i = 0; this.r += L[0][1]; } else if (this.f.r) { const d = this.dann || ['steh', 1, {}]; this.start(...d); L = this.vor || this.b; break; } else { this.r = 9; } }
    const e = (this.vor || this.b)[this.i]; this.n = e[0]; this.m = !!e[2] !== this.spg; const g = NAH[this.n]; this.na.z = g && this.f.r ? 1 : 0; this.yw.z = this.sicht_ * .75 + (this.a === 'steh' ? sin(this.T * 1.3) * .05 : 0); for (const k of ['yw', 'du', 'na', 'ux', 'uy']) this[k].tu(dt); }
  /* Kopfbahn: zwischen zwei Bildern gleitet der Kopf, statt zu springen. Das Bild wird dazu leicht mitgezogen */
  paar() { const L = this.vor || this.b, e = L[this.i] || L[0], w = this.i < L.length - 1 ? L[this.i + 1] : this.vor ? this.b[0] : this.f.l ? L[0] : e, t = e[1] > 50 ? 0 : kl(1 - this.r / e[1]); return [e, w, t, !!e[2] === !!w[2] ? FL[e[0] + '>' + w[0]] : null]; }
  zug() { const [e, w, t] = this.paar(), h = q => { const d = FILM[q[0]]; return [((!!q[2] !== this.spg ? 720 - d[4] : d[4]) - 360) * K, d[5] * K]; }, a = h(e), b = h(w); return [(b[0] - a[0]) * t, (b[1] - a[1]) * t]; }
  /** Kopfmitte im alten Figurenmaß (421 = Mitte) */
  kopfPunkt() { const d = FILM[this.n], x = (this.m ? 720 - d[4] : d[4]) - 360, z = this.zug(); const g = this.g; return [421 + x * K * (g.breit || 1) + z[0] + (this.P ? this.P.lean * .8 : 0) + this.ux.x, 1240 - (1240 - Y0 - d[5] * K) * (g.hoch || 1) + z[1] + this.du.x + this.uy.x]; }
  male(p) { this.P = p; const [, w_, ft, fl] = this.paar(), zg = fl ? [0, 0] : this.zug(), n = this.n, d = FILM[n], b = BI[n], F_ = this.g; if (!b) return; const z = b.tiefe, sw = sin(kl(this.yw.x, -.6, .6)), cw = cos(kl(this.yw.x, -.6, .6)), g = NAH[n], gk = g ? g[2] * kl(this.na.x, 0, 1.15) * (this.o.hammer || (this.o.g || 0) > 1.6 ? 1.35 : 1) : 0, sq = p.sq, bf = F_.breit || 1, hf = F_.hoch || 1, bau = F_.bauch || 0, mi = this.m ? -1 : 1;
    const yf = y => 1240 - (1240 - Y0 - y * K) * hf;
    /* X, Y im Spielmaß, tz = Tiefe: Drehung, Neigung, Wucht */
    const setz = (k, X, Y, tz) => { X *= mi; const o = kl((1250 - Y) / 1100); /* oben bewegt er sich weiter als an den Füßen */
      const oo = weich((1010 - Y) / 560), zz = tz * 1.15 + 26 * o, P = 1 + (-X * sw + zz * (cw - 1) + zz * .16) / 1350; X = (X * cw + (zz + 20) * sw) * P; Y = 640 + (Y - 640) * P; X += p.lean * .8 * o * o; X += (this.ux.x + zg[0]) * oo; Y += zg[1] * oo + this.du.x * (.35 + .65 * o) + this.uy.x * o;
      if (p.gA > .4) { const ax = X, ay = Y - p.gy, r = hypot(ax, ay), w = exp(-((r / 210) ** 2)) * p.gA * sin(p.gt - r * .022); X += ax / (r + 30) * w; Y += ay / (r + 30) * w; }
      X *= 1 - sq * .55; Y = 1240 + (Y - 1240) * (1 + sq); netzP[k * 2] = X; netzP[k * 2 + 1] = Y - 1152; };
    for (let j = 0, k = 0; j <= GY; j++) for (let i = 0; i <= GX; i++, k++) { let x = d[0] + i / GX * d[2], y = d[1] + j / GY * d[3], tz = z ? z[k] : 30; if (fl) { x += fl[k * 2] * .5 * ft; y += fl[k * 2 + 1] * .5 * ft; } if (gk > .001) { const ax = x - g[0], ay = y - g[1], w = 1 - weich((hypot(ax, ay) - 92) / 120); x += (ax * gk - (g[0] - 360) * gk * .55) * w; y += (ay * gk + 46 * gk) * w; tz += 150 * gk * w; }
      const Y = yf(y); setz(k, (x - 360) * K * bf * (1 + bau * exp(-(((Y - 760) / 190) ** 2))), Y, tz); }
    const H = HALTUNG[n], o = { netz: 1, re: .85, schatten: .8, teil: [(Y0 + d[1] * K) / 1240, d[3] * K / 1240], f: p.f, d: p.d }; if (F_.kopf) Object.assign(o, { farben: F_.farben, rahmen: [d[0], d[1], d[2], d[3]], hals: [H[0] + 4 * H[2] * -.2, H[1] + 96 * H[3], H[3]], gurt: H[5] }); mal(b, p.x, p.y, p.s, p.w, o);
    if (!F_.kopf || !KO.length) return; const alt = netzP.slice(), G2 = HALTUNG[w_[0]], t = !!w_[2] === !!(this.vor || this.b)[this.i][2] ? ft * (fl ? .5 : 0) : 0, hx = H[0] + (G2[0] - H[0]) * t, hy = H[1] + (G2[1] - H[1]) * t, wi = (H[2] + (G2[2] - H[2]) * t) * .01745, hs = (H[3] + (G2[3] - H[3]) * t) * (F_.kg || 1), [bw, bh] = KMASS[F_.kopf][H[4]], h0 = KMASS[F_.kopf][0][1], c = cos(wi), s = sin(wi), kb = KO[H[4]], cx = (hx - 360) * K * bf + (H[4] === 2 ? 5 : 0), cy = yf(hy), vs = (F_.ky || 0);
    for (let j = 0, k = 0; j <= GY; j++) for (let i = 0; i <= GX; i++, k++) { const u = (i / GX - .5) * bw * hs, v = (118 + vs - h0 + j / GY * bh) * hs; setz(k, cx + (u * c - v * s) * K, cy + (u * s + v * c) * K, 38 + kb.tiefe[k] * .9); }
    mal(kb, p.x, p.y, p.s, p.w, { netz: 1, re: .85, f: p.f, d: p.d }); netzP.set(alt); mal(b, p.x, p.y, p.s, p.w, { ...o, vorn: 1 }); }
}
