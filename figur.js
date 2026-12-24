// Eigene Roboterfiguren: glatte Formen, Klarlack, Leuchtgesicht, bewegt per Code
import * as THREE from './lib/three.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
export const FIGUREN = [{ id: 'arcade', name: 'Joy' }, { id: 'pilot', name: 'Nova' }, { id: 'schweber', name: 'Bubble' }];

export function studio(renderer) { // Spiegelbild des Raums: weiche Lichtflächen für den Lack
  const s = new THREE.Scene(); s.background = new THREE.Color('#0c1219');
  const f = (c, k, b, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  f('#ffffff', 9, 5, 2.2, 0, 6, 1.5); f('#fff1e0', 5, 1.4, 4, 5, 2.4, 4); f('#e4f1ff', 5, 1.4, 4, -5, 2.4, 4); f('#38e0d0', 5, 1, 5, -6, 1, -3); f('#ff6a55', 5, 1, 5, 6, 1, -3); f('#ffffff', 3, 6, .5, 0, 3, -6); f('#33404d', 1, 14, 14, 0, -5, 0);
  return new THREE.PMREMGenerator(renderer).fromScene(s, .015).texture;
}
// Superellipsoid: Kugel bis Kissen bis gerundeter Kasten, mit exakten Normalen
function form(a, b, c, n = 2.6, m = n, fein = 56) {
  const g = new THREE.SphereGeometry(1, fein, Math.round(fein * .7)), p = g.attributes.position, no = g.attributes.normal, v = V(), s = Math.sign, h = Math.abs;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const r = Math.pow(h(v.x) ** n + h(v.z) ** n, 1 / n), l = Math.pow(r ** m + h(v.y) ** m, 1 / m); v.divideScalar(l); p.setXYZ(i, v.x * a, v.y * b, v.z * c);
    const q = Math.pow(h(v.x) ** n + h(v.z) ** n, 1 / n) || 1e-6, k = q ** (m - n);
    v.set(k * s(v.x) * h(v.x) ** (n - 1) / a, s(v.y) * h(v.y) ** (m - 1) / b, k * s(v.z) * h(v.z) ** (n - 1) / c).normalize(); no.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
const dreh = (pkt, n = 64) => new THREE.LatheGeometry(new THREE.SplineCurve(pkt.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(48), n);
class Schlauch { // biegsame Gliedmaße mit Rippen
  constructor(mat, r0, r1, rippen = 9, k = .07) {
    this.n = 40; this.m = 18; this.r0 = r0; this.r1 = r1; this.w = rippen * PI * 2; this.k = k; const g = this.g = new THREE.BufferGeometry(), z = (this.n + 1) * (this.m + 1), idx = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(z * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(z * 3), 3));
    for (let i = 0; i < this.n; i++) for (let j = 0; j < this.m; j++) { const a = i * (this.m + 1) + j, b = a + this.m + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    g.setIndex(idx); this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.castShadow = true;
  }
  lege(a, b, c, d) {
    const p = this.g.attributes.position, no = this.g.attributes.normal, q = V(), t = V(), u = V(), w = V(), x = V(); let o = 0;
    for (let i = 0; i <= this.n; i++) {
      const s = i / this.n, e = 1 - s; q.set(0, 0, 0).addScaledVector(a, e * e * e).addScaledVector(b, 3 * e * e * s).addScaledVector(c, 3 * e * s * s).addScaledVector(d, s * s * s);
      t.set(0, 0, 0).addScaledVector(a, -3 * e * e).addScaledVector(b, 3 * e * e - 6 * e * s).addScaledVector(c, 6 * e * s - 3 * s * s).addScaledVector(d, 3 * s * s).normalize();
      u.set(1, 0, .15).cross(t).normalize(); w.crossVectors(t, u); const r = (this.r0 + (this.r1 - this.r0) * s) * (1 + this.k * Math.cos(s * this.w)), st = this.k * 1.6 * Math.sin(s * this.w);
      for (let j = 0; j <= this.m; j++, o++) { const f = j / this.m * PI * 2; x.set(0, 0, 0).addScaledVector(u, Math.cos(f)).addScaledVector(w, Math.sin(f)); p.setXYZ(o, q.x + x.x * r, q.y + x.y * r, q.z + x.z * r); x.addScaledVector(t, st).normalize(); no.setXYZ(o, x.x, x.y, x.z); }
    }
    p.needsUpdate = no.needsUpdate = true;
  }
}
export function baueFigur(art, env, einfach = false) {
  const wurzel = new THREE.Group(), rumpf = new THREE.Group(), kopf = new THREE.Group(); wurzel.add(rumpf); rumpf.add(kopf);
  const P = (o, e = 1) => { // am Handy ein leichteres Material mit ähnlichem Glanz
    const m = { envMap: env, envMapIntensity: e, ...o }; if (!einfach) return new THREE.MeshPhysicalMaterial(m);
    if (m.clearcoat) m.roughness *= .75; delete m.clearcoat; delete m.clearcoatRoughness; return new THREE.MeshStandardMaterial(m);
  };
  const lack = P({ color: '#ffc53a', roughness: .32, clearcoat: 1, clearcoatRoughness: .06 }), weiss = P({ color: '#eef1f4', roughness: .3, clearcoat: 1, clearcoatRoughness: .08 }, .85), gummi = P({ color: '#1b2027', roughness: .55 }, .8), chrom = P({ color: '#c9d2da', metalness: 1, roughness: .16 }), rot = P({ color: '#f0281e', roughness: .2, clearcoat: 1, clearcoatRoughness: .03 }), licht = new THREE.MeshBasicMaterial({ color: '#ffc53a', toneMapped: false });
  const setze = (g, m, eltern, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; eltern.add(o); return o; };
  const ring = (r, d, m, e, x, y, z, rx = PI / 2, ry = 0) => setze(new THREE.TorusGeometry(r, d, 14, 72), m, e, x, y, z, rx, ry);
  // Gesicht auf dem Glasvisier
  const lw = document.createElement('canvas'); lw.width = 512; lw.height = 384; const gc = lw.getContext('2d'), gt = new THREE.CanvasTexture(lw); gt.colorSpace = THREE.SRGBColorSpace;
  const glas = P({ color: '#05070b', roughness: .12, clearcoat: 1, clearcoatRoughness: .02, emissive: '#fff', emissiveMap: gt, emissiveIntensity: 1.5 }, .8);
  function visier(a, b, c, n, x, y, z, eltern) { const g = form(a, b, c, n, n), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) p.getZ(i) > 0 ? uv.setXY(i, p.getX(i) / a * .5 + .5, p.getY(i) / b * .5 + .5) : uv.setXY(i, 0, 0); return setze(g, glas, eltern, x, y, z); }
  let miene = '';
  function gesicht(m) {
    if (m === miene) return; miene = m; gc.fillStyle = '#000'; gc.fillRect(0, 0, 512, 384); gc.fillStyle = gc.strokeStyle = '#8ff7ff'; gc.shadowColor = '#28cfff'; gc.shadowBlur = 26; gc.lineCap = 'round'; gc.lineWidth = 24;
    if (art === 'arcade') { // Pixelgesicht
      const px = (x, y, w = 1, h = 1) => gc.fillRect(256 + x * 24 + 1, 192 + y * 24 + 1, w * 24 - 2, h * 24 - 2);
      for (const s of [-1, 1]) { const x = s < 0 ? -5 : 3; if (m === 'zu') px(x, -1, 2, 1); else if (m === 'froh') { px(x - .5, -1); px(x + .5, -2); px(x + 1.5, -1); } else px(x, -3, 2, 3); }
      px(-2, 3, 4, 1); px(-3, 2); px(2, 2);
    } else for (const s of [-1, 1]) { const x = 256 + s * (art === 'pilot' ? 92 : 104); gc.beginPath(); if (m === 'zu') { gc.moveTo(x - 34, 196); gc.lineTo(x + 34, 196); gc.stroke(); } else if (m === 'froh') { gc.arc(x, 214, 42, PI * 1.12, PI * 1.88); gc.stroke(); } else { gc.roundRect(x - 27, 134, 54, 112, 27); gc.fill(); } }
    gt.needsUpdate = true;
  }
  const hand = (s, g = 1) => { const h = new THREE.Group(); setze(form(.062 * g, .07 * g, .045 * g, 2.5), weiss, h, 0, -.045 * g, 0); for (let i = 0; i < 3; i++) setze(new THREE.CapsuleGeometry(.0205 * g, .042 * g, 8, 18), weiss, h, (i - 1) * .041 * g, -.12 * g, .008, .28, 0, (i - 1) * .1); setze(new THREE.CapsuleGeometry(.021 * g, .036 * g, 8, 18), weiss, h, -s * .066 * g, -.05 * g, .026, .3, 0, -s * .75); ring(.043 * g, .016 * g, lack, h, 0, .025 * g, 0); return h; };
  let M; // Maße
  if (art === 'arcade') {
    M = { huefte: [.095, .5], bein: [.05, .05], schulter: [.225, .86], arm: [.036, .036], armL: .37, rumpfY: .7, kopfY: 1.02 };
    setze(form(.205, .215, .16, 3, 2.6), weiss, rumpf, 0, .71, 0); setze(form(.208, .075, .163, 3, 3), lack, rumpf, 0, .565, 0); ring(.001, .001, gummi, rumpf, 0, 0, 0);
    setze(form(.135, .085, .03, 4), gummi, rumpf, 0, .755, .142); [['#ff4336', -.075, .775], ['#ffc53a', -.025, .735], ['#38d9c9', .03, .775], ['#4f8dff', .08, .735]].forEach(([c, x, y]) => { const m = P({ color: c, emissive: c, emissiveIntensity: .5, roughness: .25, clearcoat: 1 }); setze(new THREE.CylinderGeometry(.02, .023, .022, 28), m, rumpf, x, y, .172, PI / 2); });
    // Rücken: eingesteckte Spielkassette
    setze(form(.15, .15, .035, 6), gummi, rumpf, 0, .73, -.15); setze(form(.115, .125, .035, 8), lack, rumpf, 0, .755, -.178); setze(form(.085, .06, .012, 8), weiss, rumpf, 0, .77, -.209); for (let i = 0; i < 3; i++) setze(form(.05 - i * .012, .006, .004, 4), licht, rumpf, 0, .79 - i * .02, -.2215);
    setze(new THREE.CylinderGeometry(.06, .07, .1, 32), gummi, rumpf, 0, .93, 0); ring(.068, .012, chrom, rumpf, 0, .94, 0);
    setze(form(.285, .225, .215, 4.2, 3.6), lack, kopf, 0, .225, 0); setze(form(.246, .185, .06, 5), gummi, kopf, 0, .225, .178); visier(.226, .166, .06, 4.2, 0, .225, .19, kopf);
    for (const s of [-1, 1]) { setze(new THREE.CylinderGeometry(.075, .085, .05, 48), chrom, kopf, s * .295, .225, 0, 0, 0, PI / 2); setze(form(.05, .05, .03, 2), lack, kopf, s * .325, .225, 0, 0, PI / 2); ring(.062, .008, licht, kopf, s * .321, .225, 0, 0, PI / 2); }
    setze(form(.06, .016, .06, 2.4), gummi, kopf, 0, .45, 0); setze(new THREE.CylinderGeometry(.014, .014, .13, 20), chrom, kopf, 0, .51, 0); setze(new THREE.SphereGeometry(.058, 40, 28), rot, kopf, 0, .6, 0);
    setze(form(.17, .11, .03, 5), gummi, kopf, 0, .235, -.2); for (let i = 0; i < 4; i++) setze(form(.115, .0085, .01, 4), licht, kopf, 0, .295 - i * .04, -.228);
  } else if (art === 'pilot') {
    M = { huefte: [.085, .62], bein: [.058, .05], schulter: [.215, .99], arm: [.042, .036], armL: .42, rumpfY: .82, kopfY: 1.12 };
    setze(dreh([[0, .56], [.1, .565], [.145, .61], [.15, .7], [.185, .86], [.18, .98], [.11, 1.06], [0, 1.08]]), weiss, rumpf); ring(.15, .02, gummi, rumpf, 0, .67, 0); setze(form(.1, .07, .03, 3), lack, rumpf, 0, .92, .165, -.12); setze(form(.05, .012, .01, 3), licht, rumpf, 0, .92, .196, -.12);
    for (const s of [-1, 1]) setze(form(.075, .07, .08, 2.3), lack, rumpf, s * .2, 1, 0, 0, 0, s * -.35);
    setze(form(.125, .15, .055, 3.4), gummi, rumpf, 0, .88, -.17); for (const s of [-1, 1]) { setze(new THREE.CapsuleGeometry(.056, .17, 12, 32), lack, rumpf, s * .072, .88, -.225); setze(new THREE.CylinderGeometry(.034, .05, .05, 32), chrom, rumpf, s * .072, .725, -.225); setze(new THREE.SphereGeometry(.033, 20, 12), licht, rumpf, s * .072, .705, -.225); ring(.057, .006, chrom, rumpf, s * .072, .94, -.225); }
    ring(.1, .022, gummi, rumpf, 0, 1.085, 0); ring(.115, .012, lack, rumpf, 0, 1.105, 0);
    setze(form(.215, .205, .205, 2.25), weiss, kopf, 0, .18, 0); setze(form(.182, .137, .1, 2.8), gummi, kopf, 0, .172, .118); visier(.168, .122, .1, 2.7, 0, .172, .13, kopf);
    const b = setze(new THREE.TorusGeometry(.2085, .013, 14, 64, PI * .92), lack, kopf, 0, .18, -.004, 0, PI / 2); b.rotation.set(0, PI / 2, 0); b.scale.set(1, .985, 2.6);
    for (const s of [-1, 1]) { setze(new THREE.CylinderGeometry(.056, .062, .04, 44), lack, kopf, s * .212, .175, 0, 0, 0, PI / 2); ring(.036, .007, licht, kopf, s * .235, .175, 0, 0, PI / 2); } setze(new THREE.CapsuleGeometry(.006, .11, 6, 12), chrom, kopf, .225, .275, -.01, 0, 0, -.12); setze(new THREE.SphereGeometry(.014, 20, 14), licht, kopf, .233, .345, -.01);
  } else {
    M = { huefte: null, schulter: [.27, .74], arm: [.03, .03], armL: .3, rumpfY: .7, kopfY: .93 };
    setze(dreh([[0, .3], [.07, .31], [.13, .37], [.215, .52], [.25, .68], [.2, .84], [.09, .9], [0, .905]]), lack, rumpf); setze(form(.13, .1, .03, 3), weiss, rumpf, 0, .7, .228, -.05); setze(form(.028, .028, .012, 2), licht, rumpf, 0, .7, .258);
    ring(.236, .014, weiss, rumpf, 0, .6, 0); setze(new THREE.CylinderGeometry(.058, .075, .12, 40), gummi, rumpf, 0, .925, 0); ring(.078, .013, chrom, rumpf, 0, .905, 0); setze(new THREE.CylinderGeometry(.05, .07, .07, 36), chrom, rumpf, 0, .3, 0); ring(.13, .02, chrom, rumpf, 0, .27, 0); ring(.13, .011, licht, rumpf, 0, .253, 0); setze(form(.13, .13, .04, 2.6), gummi, rumpf, 0, .7, -.225); for (let i = 0; i < 3; i++) setze(form(.075, .009, .01, 4), licht, rumpf, 0, .74 - i * .04, -.263);
    setze(form(.3, .2, .225, 2.7, 2.4), weiss, kopf, 0, .205, 0); setze(form(.25, .142, .09, 3), gummi, kopf, 0, .2, .15); visier(.236, .128, .09, 2.9, 0, .2, .163, kopf);
    for (const s of [-1, 1]) { setze(form(.045, .085, .085, 2.3), lack, kopf, s * .295, .205, 0); setze(new THREE.CapsuleGeometry(.03, .14, 10, 28), lack, kopf, s * .15, .43, -.02, -.12, 0, s * -.22); setze(new THREE.SphereGeometry(.031, 24, 18), licht, kopf, s * .167, .508, -.031); }
  }
  kopf.position.y = M.kopfY;
  const arme = [-1, 1].map(s => { const a = new Schlauch(gummi, ...M.arm), h = hand(s, art === 'schweber' ? 1.05 : 1.12); wurzel.add(a.mesh, h); if (art !== 'pilot') setze(form(.05, .05, .05, 2), art === 'arcade' ? lack : weiss, rumpf, s * (M.schulter[0] - .02), M.schulter[1], 0); return { s, a, h }; });
  const beine = M.huefte ? [-1, 1].map(s => {
    const b = new Schlauch(gummi, ...M.bein), f = new THREE.Group(); wurzel.add(b.mesh, f);
    if (art === 'arcade') { setze(form(.088, .026, .145, 2.8, 4), weiss, f, 0, .026, .035); setze(form(.08, .066, .128, 2.6, 2.4), lack, f, 0, .078, .03); setze(form(.072, .045, .06, 2.4), weiss, f, 0, .063, .108); for (let i = 0; i < 3; i++) setze(new THREE.CapsuleGeometry(.007, .06, 6, 12), weiss, f, 0, .136 - i * .014, .03 + i * .032, 0, 0, PI / 2); ring(.052, .02, gummi, f, 0, .14, -.02); }
    else { setze(form(.075, .022, .125, 2.6, 4), gummi, f, 0, .022, .03); setze(form(.07, .062, .118, 2.4), weiss, f, 0, .074, .026); setze(new THREE.CylinderGeometry(.058, .068, .12, 40), weiss, f, 0, .15, -.02); ring(.06, .014, lack, f, 0, .212, -.02); }
    return { s, b, f };
  }) : [];
  // Bewegung: alles aus Phase und Tempo berechnet, weich überblendet
  let ph = 0, t = 0, g = 0, blinzel = 2, winkA = 0, daumA = 0, hopp = 0, neig = 0; const a = V(), b = V(), c = V(), d = V(), kf = new THREE.Color('#ffc53a');
  let wink = 0, daum = 0;
  const api = {
    gruppe: wurzel, geste(n) { if (n === 'Wave') wink = 2.4; else { daum = 1.7; if (n !== 'Yes') hopp = .5; } }, farbe(f) { kf.set(f); },
    schritt(dt, v, kurve = 0) {
      t += dt; const e = r => 1 - Math.exp(-r * dt), lauf = Math.min(v / 4.6, 1); g += (Math.min(v / .9, 1) - g) * e(10); ph += dt * (v * 2.35 + (v > .1 ? 2.2 : 0)); wink = Math.max(0, wink - dt); daum = Math.max(0, daum - dt); hopp = Math.max(0, hopp - dt);
      winkA += ((wink > .3 ? 1 : 0) - winkA) * e(9); daumA += ((daum > .3 ? 1 : 0) - daumA) * e(10); neig += (kurve - neig) * e(6); lack.color.lerp(kf, e(4)); licht.color.copy(lack.color).lerp(new THREE.Color('#fff'), .25).multiplyScalar(1.5);
      blinzel -= dt; if (blinzel < -.12) blinzel = 2 + Math.random() * 3; gesicht(daum > .2 || wink > .2 ? 'froh' : blinzel < 0 ? 'zu' : 'offen');
      const s = Math.sin(ph), atem = Math.sin(t * 2.1) * (1 - g), weite = (.13 + .2 * lauf) * g, hub = (.07 + .13 * lauf) * g, sprung = Math.sin(hopp / .5 * PI) * .16 * (hopp > 0 ? 1 : 0), schweb = M.huefte ? 0 : Math.sin(t * 2.3) * .03 + .02;
      const wipp = (M.huefte ? Math.abs(Math.cos(ph)) * (.03 + .035 * lauf) * g - .035 * g : Math.sin(ph * .5) * .012 * g) + atem * .006 + sprung + schweb;
      rumpf.position.set(M.huefte ? -Math.sin(ph) * .014 * g : 0, wipp, 0); rumpf.rotation.set((M.huefte ? .05 + .17 * lauf : .1 + .26 * lauf) * g, s * .09 * g, -neig * .16 * g + (M.huefte ? s * .025 * g : 0)); kopf.rotation.set(-rumpf.rotation.x * .75 + atem * .012 + (daumA ? Math.sin(t * 9) * .07 * daumA : 0), -s * .07 * g + Math.sin(t * .7) * .16 * (1 - g) * (1 - winkA), Math.sin(t * .9) * .03 * (1 - g) + winkA * .1); kopf.position.y = M.kopfY + atem * .004;
      rumpf.updateMatrix();
      for (const { s: q, b: sch, f } of beine) {
        const w = ph + (q > 0 ? 0 : PI), z = Math.cos(w) * weite, y = Math.max(0, -Math.sin(w)) * hub; f.position.set(q * (M.huefte[0] + .012), y + sprung * .85, z + rumpf.rotation.x * .1); f.rotation.x = (Math.max(0, -Math.sin(w + .9)) * .75 * (.5 + lauf) - Math.max(0, Math.cos(w)) * .28) * g; f.rotation.y = q * .1;
        a.set(q * M.huefte[0], M.huefte[1], 0).applyMatrix4(rumpf.matrix); d.set(0, art === 'arcade' ? .13 : .2, -.02).applyEuler(f.rotation).add(f.position); const l = a.distanceTo(d), k = .05 + Math.max(0, M.huefte[1] - .1 - l) * .55; b.lerpVectors(a, d, .35); b.z += k; c.lerpVectors(a, d, .68); c.z += k * .8; sch.lege(a, b, c, d);
      }
      for (const { s: q, a: sch, h } of arme) {
        const sw = Math.cos(ph + (q > 0 ? PI : 0)) * (.4 + .5 * lauf) * g, L = M.armL, heb = q > 0 ? Math.max(winkA, daumA * .55) : 0; a.set(q * M.schulter[0], M.schulter[1], 0).applyMatrix4(rumpf.matrix);
        d.set(q * (.075 + .03 * lauf * g), -L * Math.cos(sw * .8) + .1 * lauf * g, L * Math.sin(sw) + .05 + .1 * lauf * g); c.set(q * (.2 + Math.sin(t * 10) * .07 * winkA), L * (.75 * winkA - .15 * daumA * (1 - winkA)), .1 + .16 * daumA * (1 - winkA)); d.lerp(c, heb); d.add(a);
        b.lerpVectors(a, d, .34); b.x += q * (.055 + .09 * heb); b.z -= .05 * (1 - heb); b.y -= .07 * heb; c.lerpVectors(a, d, .7); c.x += q * (.045 + .07 * heb); c.z -= .035 * (1 - heb); c.y -= .05 * heb; sch.lege(a, b, c, d);
        h.position.copy(d); h.rotation.set(-sw * .7 - .25 * lauf * g, heb > .3 ? 0 : -q * .35, q * (.1 + heb * 2.9) + Math.sin(t * 10) * -.25 * winkA * heb);
      }
    }
  };
  wurzel.traverse(o => { o.frustumCulled = false; }); api.schritt(.016, 0); return api;
}
