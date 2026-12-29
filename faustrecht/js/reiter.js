// Reiter für die Verfolgungsjagd: dieselben Körper wie beim Prügeln, Arme und Beine werden je Bild auf Lenker und Rasten gerechnet,
// Schläge und Tritte führen Hand und Fuß zum Gegner.
import { THREE } from './core.js?v=10';
import { figur, stoff } from './mensch.js?v=10';
import { schmuck } from './kerl.js?v=10';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
/* ---- Helm: Schale, Visier, Kinnteil, Streifen ---- */
let helmG = null; function helmGeo() { if (helmG) return helmG; const kugel = (r, p0, p1, t0, t1, a = 28, b = 18) => new THREE.SphereGeometry(r, a, b, p0, p1, t0, t1), f = (g, w = 1) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const u = Math.max(0, -y - .02); z += u * .35 * Math.sign(z) * (z > 0 ? 1 : .3); x *= .88 + .02 * w; z *= 1.08; p.setXYZ(i, x, y * (y > 0 ? .98 : 1.02), z); } g.computeVertexNormals(); return g; };
  return helmG = { schale: f(kugel(.142, 0, 6.2832, 0, 2.18, 36, 22)), visier: f(kugel(.1455, Math.PI * .12, Math.PI * .76, 1.02, .74, 28, 8)), streif: f(kugel(.1437, Math.PI * .5 - .13, .26, 0, 1.1, 6, 14)), streif2: f(kugel(.1437, Math.PI * 1.5 - .13, .26, 0, 2.1, 6, 20)), rand: new THREE.TorusGeometry(.118, .013, 8, 30).rotateX(1.5708).scale(.95, 1, 1.14).translate(0, -.083, .004) }; }
export function helm(farbe, streif) { const G = helmGeo(), g = new THREE.Group(), L = new THREE.MeshPhysicalMaterial({ color: farbe, roughness: .32, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1.2 }), S = new THREE.MeshStandardMaterial({ color: streif, roughness: .3 }), D = new THREE.MeshStandardMaterial({ color: 0x07090c, roughness: .06, metalness: .4, envMapIntensity: 2 }), N = new THREE.MeshStandardMaterial({ color: 0x101112, roughness: .7 });
  for (const [a, m] of [['schale', L], ['visier', D], ['streif', S], ['streif2', S], ['rand', N]]) { const o = new THREE.Mesh(G[a], m); o.castShadow = a === 'schale'; g.add(o); } return g; }
/* ---- Haltung ---- */
const NB = 22, m4 = new THREE.Matrix4(), qa = Q(), qb = Q(), eu = new THREE.Euler(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), v6 = V(), H0 = V();
const rahmen = (d, a, out) => { v6.crossVectors(d, a).normalize(); m4.makeBasis(d, a, v6); return out.setFromRotationMatrix(m4); };
export class Reiter {
  /** h = [Helmfarbe, Streifen] oder null; leder = Bild für die Lederkluft */
  constructor(id, h, leder) { const d = this.d = figur(id), g = this.g = new THREE.Group(); this.id = id; d.X = d.nach;
    this.bones = d.bones.map(o => { const b = new THREE.Bone(); b.name = o.n; b.matrixAutoUpdate = false; g.add(b); return b; });      // alle Knochen liegen flach in der Figur: Lage und Drehung kommen fertig aus der Rechnung
    d.bones.forEach((o, i) => { this.bones[i].matrix.compose(d.P[i], d.R[i], v1.set(1, 1, 1)); }); g.updateMatrixWorld(true); const sk = this.sk = new THREE.Skeleton(this.bones); this.kn = Object.fromEntries(this.bones.map(b => [b.name, b])); for (const t of d.geo) { if (h && (t.k === 'hair' || t.k === 'eyebrows' || t.k === 'eyes')) continue; const mt = stoff(t, .9); if (leder && t.k === 'clothes') { leder.flipY = t.tx.flipY; leder.needsUpdate = true; mt.map = leder; mt.roughness = .36; mt.envMapIntensity = 1.6; } const m = new THREE.SkinnedMesh(t.g, mt); m.frustumCulled = false; m.castShadow = t.k !== 'eyes' && t.k !== 'eyebrows'; m.receiveShadow = true; g.add(m); m.bind(sk, new THREE.Matrix4()); }
    if (h) { this.helm = helm(h[0], h[1]); this.helm.matrixAutoUpdate = false; g.add(this.helm); } else schmuck(this, id); g.scale.setScalar(d.gr); this.W = Array.from({ length: NB }, Q); this.J = Array.from({ length: NB }, () => V()); }
  setz(i, q) { const p = this.d.bones[i].p; this.W[i].copy(q); if (p >= 0) this.J[i].copy(this.d.off[i]).applyQuaternion(this.W[p]).add(this.J[p]); }
  /** zwei Glieder zum Ziel: d0 = Ruherichtung, a0 = Ruheachse, pol = wohin Ellbogen/Knie zeigen */
  glied(i, ziel, d0, a0, pol, fuss) { const d = this.d, J = this.J, p = d.bones[i].p, A = J[i].copy(d.off[i]).applyQuaternion(this.W[p]).add(J[p]), l1 = d.off[i + 1].length(), l2 = d.off[i + 2].length(), z = v1.copy(ziel).sub(A), l = clamp(z.length(), .12, (l1 + l2) * .995); z.normalize(); const c = clamp((l1 * l1 + l * l - l2 * l2) / (2 * l1 * l), -1, 1), s = Math.sqrt(1 - c * c); v2.copy(pol).addScaledVector(z, -pol.dot(z)).normalize();
    const u = v3.copy(z).multiplyScalar(c).addScaledVector(v2, s), kn = v4.copy(A).addScaledVector(u, l1), w = v5.copy(A).addScaledVector(z, l).sub(kn).normalize(); const a = H0.crossVectors(u, w); if (a.lengthSq() < 1e-6) a.crossVectors(v2, z).negate(); a.normalize(); rahmen(d0, a0, qb).invert(); this.W[i].copy(rahmen(u, a, qa)).multiply(qb); J[i + 1].copy(d.off[i + 1]).applyQuaternion(this.W[i]).add(A); this.W[i + 1].copy(rahmen(w, a, qa)).multiply(qb); J[i + 2].copy(d.off[i + 2]).applyQuaternion(this.W[i + 1]).add(J[i + 1]); if (fuss) this.W[i + 2].copy(fuss); else this.W[i + 2].copy(this.W[i + 1]); }
  dreh(x, y, z, o = 'YXZ') { return qa.setFromEuler(eu.set(x, y, z, o)); }
  /** s = Sitz (Hüfte), alles in Metern im Raum der Figur: +z vorn, +x links, y oben */
  halte(o) { const k = 1 / this.d.gr, B = this.bones, d = this.d, W = this.W, J = this.J, qR = Q(), qB = Q();
    J[0].copy(o.sitz).multiplyScalar(k); W[0].copy(this.dreh(o.becken, o.dreh * .3, o.neig * .4)); const st = [.34, .33, .33]; let bx = o.becken;
    for (let i = 1; i < 4; i++) { bx += (o.brust - o.becken) * st[i - 1]; const f = i / 3; this.setz(i, qR.copy(this.dreh(bx, o.dreh * (.3 + .7 * f), o.neig * (.4 + .6 * f)))); }
    this.setz(4, qR.copy(this.dreh(lerp(o.brust, o.nick, .5), lerp(o.dreh, o.blick, .5), o.neig * .6))); this.setz(5, qR.copy(this.dreh(o.nick, o.blick, o.kopf || 0)));
    for (const [i, s] of [[6, 1], [10, -1]]) { const u = s > 0 ? o.schL : o.schR; this.setz(i, qR.copy(W[3]).multiply(qB.setFromEuler(eu.set(0, -s * (u || 0) * .5, s * (u || 0) * .25)))); this.glied(i + 1, v3.copy(s > 0 ? o.haL : o.haR).multiplyScalar(k).clone(), s > 0 ? XL : XR, s > 0 ? AL : AR, s > 0 ? o.poL : o.poR, null); }
    for (const [i, s] of [[14, 1], [18, -1]]) { this.glied(i, v3.copy(s > 0 ? o.fuL : o.fuR).multiplyScalar(k).clone(), BU, BA, s > 0 ? o.knL : o.knR, s > 0 ? o.fqL : o.fqR); this.setz(i + 3, qR.copy(W[i + 2])); }
    for (let i = 0; i < NB; i++) { B[i].matrix.compose(J[i], qB.copy(W[i]).multiply(d.X[i]), v1.set(1, 1, 1)); B[i].matrixWorldNeedsUpdate = true; }
    if (this.helm) { v1.set(0, .088 * k, .018 * k).applyQuaternion(W[5]).add(J[5]); this.helm.matrix.compose(v1, W[5], v2.set(k * 1.02, k * 1.02, k * 1.02)); this.helm.matrixWorldNeedsUpdate = true; } } }
const XL = V(1, 0, 0), XR = V(-1, 0, 0), AL = V(0, -1, 0), AR = V(0, 1, 0), BU = V(0, -1, 0), BA = V(1, 0, 0);
/* ---- Haltung auf dem Motorrad ---- */
const n = (x, y, z) => V(x, y, z).normalize(), O = { sitz: V(), haL: V(), haR: V(), fuL: V(), fuR: V(), poL: V(), poR: V(), knL: V(), knR: V(), fqL: Q(), fqR: Q() }, e3 = new THREE.Euler();
const GR = V(.355, 1.15, .10), PE = V(.27, .315, .16), bez = (a, b, t, o) => o.copy(a).lerp(b, t), smo = t => t * t * (3 - 2 * t);
/** z: { t Zeit, v Tempo 0..1, lenk, stag, sdir, atk {type, side, wind, streck}, blick, roll, wuchs } */
export function reiten(F, z) { const a = z.atk, s = a ? a.side : 1, L = s < 0, pu = a && a.type === 'punch', kw = a && !pu ? smo(a.wind) : 0, ks = a && !pu ? smo(a.streck) : 0, pw = pu ? smo(a.wind) : 0, ps = pu ? smo(a.streck) : 0, sg = L ? 1 : -1, vib = Math.sin(z.t * 31 + F.d.h * 9) * .004 * z.v, ho = Math.sin(z.t * 7.3 + F.d.h * 5) * .008 * z.v, W = z.stag || 0;
  // Spielseite +1 = rechts; in der Figur liegt links bei +x
  O.sitz.set(-sg * .05 * (kw + ks) + sg * .05 * ps, .905 + vib + ho + .03 * ks, -.36 - .02 * z.v); O.becken = -.12; O.brust = .16 + .16 * z.v + .10 * W; O.dreh = sg * (-.55 * pw + .62 * ps + .15 * ks) + (z.lenk || 0) * -.12; O.neig = sg * (.12 * pw - .34 * ps + .42 * ks + .12 * kw) + (z.sdir || 0) * .5 * W + (z.roll || 0) * .25;
  O.nick = .10 + .05 * z.v; O.blick = a ? sg * .95 * Math.max(kw, ks, pw, ps) + (z.blick || 0) * (1 - Math.max(kw, ks, pw, ps)) : z.blick || 0; O.kopf = (z.sdir || 0) * .35 * W - (z.roll || 0) * .5; O.schL = O.schR = 0;
  O.haL.copy(GR); O.haR.copy(GR); O.haR.x *= -1; const lk = (z.lenk || 0) * .05; O.haL.z -= lk; O.haR.z += lk; O.poL.copy(n(.75, -.62, -.35)); O.poR.copy(n(-.75, -.62, -.35));
  O.fuL.copy(PE); O.fuR.copy(PE); O.fuR.x *= -1; O.knL.copy(n(.34, .72, .6)); O.knR.copy(n(-.34, .72, .6)); O.fqL.setFromEuler(e3.set(-.22, .22, 0)); O.fqR.setFromEuler(e3.set(-.22, -.22, 0));
  if (pu) { const h = L ? O.haL : O.haR, p = L ? O.poL : O.poR; h.lerp(V(sg * .34, 1.40, -.42), pw); h.lerp(V(sg * 1.02, 1.42, .04), ps); p.lerp(n(sg * .5, -.1, -.9), pw).lerp(n(sg * .1, -.8, -.5), ps).normalize(); if (L) O.schL = ps; else O.schR = ps; }
  else if (a) { const f = L ? O.fuL : O.fuR, p = L ? O.knL : O.knR, q = L ? O.fqL : O.fqR; f.lerp(V(sg * .34, .74, -.02), kw); f.lerp(V(sg * 1.10, .78, -.06), ks); p.lerp(n(sg * .8, .6, .3), Math.max(kw, ks)).normalize(); q.slerp(Q().setFromEuler(new THREE.Euler(-.2, sg * .5, sg * 1.15, 'YZX')), ks); }
  F.halte(O); }
/** gestürzt: rollt mit lockeren Gliedern über die Straße; w = Winkel der Rolle, m = 0..1 wie schlaff */
export function kullern(F, w, t) { const s = Math.sin(w), c = Math.cos(w * .7); O.sitz.set(0, 0, 0); O.becken = .15; O.brust = .35 + .2 * c; O.dreh = .25 * s; O.neig = .2 * c; O.nick = .4; O.blick = .3 * s; O.kopf = .2 * c; O.schL = O.schR = 0; O.haL.set(.55 + .1 * s, .42 + .15 * c, .25 * s); O.haR.set(-.5 + .1 * c, .55 - .12 * s, -.2 * c); O.poL.copy(n(.5, -.5, -.6)); O.poR.copy(n(-.5, -.5, -.6)); O.fuL.set(.3, -.62 + .12 * s, .15 + .2 * c); O.fuR.set(-.26, -.7 - .06 * c, -.12 - .2 * s); O.knL.copy(n(.4, .1, .9)); O.knR.copy(n(-.4, .1, .9)); O.fqL.identity(); O.fqR.identity(); F.halte(O); }
