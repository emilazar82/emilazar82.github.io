// Ablauf: Lenkung, Verkehr, Polizei, Zusammenstöße, Kamera, Anzeige
import { THREE, U, rauschTextur, zufall } from './basis.js';
import { ladeRaupe } from './d9r.js';
import { panzerwagen } from './modelle.js';
import { baueWelt, umgebung, SPUR, LINKS, RECHTS, DUNST, P } from './welt.js';
import { ladeAutos, LACK } from './fahrzeuge.js';
import { LEVEL, ENDLOS, ZIELTEXT, LICHT } from './level.js';
import { hubschrauber, Sachen } from './extras.js';
import { Teilchen, Truemmer, Flecken, Bild, G } from './effekte.js';

const $ = i => document.getElementById(i), q = new URLSearchParams(location.search), TEST = q.has('test'), klein = matchMedia('(pointer:coarse)').matches;
const R = Math.random, zw = (a, b) => a + R() * (b - a), kl = (x, a, b) => Math.max(a, Math.min(b, x)), naeh = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const cv = $('bild'); let renderer; try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', alpha: false }); } catch (e) { $('ladetext').textContent = 'Dieser Browser zeigt keine 3D-Grafik. Bitte Safari, Chrome oder Samsung Internet in aktueller Fassung nehmen.'; throw e; } renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = true;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(74, 1, 0.5, 1400); scene.fog = new THREE.FogExp2(DUNST, 0.0021);
U.uR.value = rauschTextur();
const stand = (t, f) => { $('ladetext').textContent = t; if (f != null) $('ladebalken').style.width = (f * 100).toFixed(0) + '%'; }, luft = () => new Promise(r => setTimeout(r, 0));

let sachen, heli, welt, autos, raup, polV, bild, rauch, funken, truem, schat, licht, sonne;
async function lade() {
  stand('Autos werden geladen', 0); autos = await ladeAutos(scene, f => stand('Autos werden geladen', f * 0.6));
  stand('Autobahn wird gebaut', 0.65); await luft(); welt = await baueWelt(scene, klein);
  scene.environment = umgebung(renderer, welt.himmel.material.uniforms.h.value); scene.environmentIntensity = 0.62;
  stand('Raupe rollt vor', 0.85); await luft(); raup = await ladeRaupe(); scene.add(raup);
  stand('Polizei rückt aus', 0.93); await luft(); polV = panzerwagen(); sachen = new Sachen(scene); heli = hubschrauber(); scene.add(heli);
  sonne = new THREE.DirectionalLight(0xffe2bd, 4.1); sonne.position.set(37, 43, 14); sonne.target.position.set(0, 0, -16); sonne.castShadow = true; const s = sonne.shadow; s.mapSize.setScalar(klein ? 1536 : 2048); Object.assign(s.camera, { left: -44, right: 44, top: 44, bottom: -30, near: 5, far: 150 }); s.bias = -0.0006; s.normalBias = 0.05; s.radius = 2; scene.add(sonne, sonne.target);
  schat = new Flecken(scene, 70); licht = new Flecken(scene, 64, true); rauch = new Teilchen(scene, 190); funken = new Teilchen(scene, 260, true); truem = new Truemmer(scene); bild = new Bild(renderer);
}

/* ---------- Spielzustand ---------- */
const Z = { an: false, pause: false, vorbei: false, sieg: false };
let stand_ = { sterne: [], weite: 0 }; try { Object.assign(stand_, JSON.parse(localStorage.getItem('raupe-stand') || '{}')); } catch { } const merke = () => { try { localStorage.setItem('raupe-stand', JSON.stringify(stand_)); } catch { } }; let sp, verkehr = [], gegen = [], polizei = [], sperren = [], kisten = [], bomben = [], lv = LEVEL[0], nr = 0;
const SPX = i => -9.25 + SPUR * (i + 0.5), GEX = i => -33.3 + SPUR * (i + 0.5);
function neu(n = nr) {
  nr = n; lv = n < 0 ? ENDLOS : LEVEL[n]; tageszeit(LICHT[lv.licht]); sperren = []; kisten = []; bomben = []; heli.visible = false;
  sp = { ziele: Object.entries(lv.ziele).map(([t, soll]) => ({ t, soll, ist: 0 })), kraft: 1, mun: lv.mg || 0, kuehl: 0, zielw: 0, nSp: 40 + (lv.sperre || 1e9) * (lv.endlos ? 1 : 0.8), nKi: 330, heli: null, nHe: lv.heli || 1e9, sperr: 0, helis: 0, s: 40, x: SPX(2), vx: 0, zx: SPX(2), v: 22, panzer: 100, platt: 0, pol: 0, t: 0, ph: 0, wank: 0, nick: 0, ruck: 0, rot: 0, naechste: lv.erst, treffer: 0, aus: 0 };
  for (const p of polizei) scene.remove(p.g); verkehr = []; gegen = []; polizei = [];
  for (let i = 0; i < lv.dichte; i++) neuAuto(70 + i * 15 + zw(-3, 3)); for (let i = 0; i < 17; i++) neuGegen(sp.s - 30 + i * 32 + zw(-8, 8));
  $('ende').hidden = $('halt').hidden = $('start').hidden = true; Z.vorbei = Z.sieg = false; Z.an = true; Z.pause = false; E.gas = E.mg = false; document.body.classList.add('spielt'); $('mg').hidden = !lv.mg; zieleBauen(); hinweis(`Etappe ${nr + 1}: ${lv.n}`.replace('Etappe 0: ', ''), lv.text, 3.6);
}
const auto = o => ({ k: autos.namen[R() * autos.namen.length | 0], f: LACK[R() * LACK.length | 0], ph: 0, sch: 0, q: new THREE.Quaternion(), y: 0, vx: 0, vy: 0, fl: false, ...o });
function neuAuto(ds) { const i = R() * 5 | 0; verkehr.push(auto({ s: sp.s + ds, x: SPX(i) + zw(-0.25, 0.25), sp: i, v: zw(13.5, 17) + i * -0.35, w: 0 })); }
function neuGegen(s) { const i = R() * 4 | 0; gegen.push(auto({ s, x: GEX(i) + zw(-0.2, 0.2), v: -zw(24, 29) })); }

const A = new THREE.Vector3(), QA = new THREE.Quaternion(), HO = new THREE.Vector3(0, 1, 0);
const splitter = (x, y, z, f, n, vx, vz) => { for (let i = 0; i < n; i++) truem.neu({ x: x + zw(-1, 1), y: y + zw(0, 0.8), z: z + zw(-1, 1), vx: vx + zw(-6, 6), vy: zw(2, 8), vz: vz + zw(-7, 5), a: zw(0.08, 0.5), b: zw(0.06, 0.3), f: R() < 0.55 ? f : LACK[5], d: zw(1.5, 3) }); };
const funk = (x, y, z, n, vx = 0) => { for (let i = 0; i < n; i++) funken.neu({ x, y, z, vx: vx + zw(-7, 7), vy: zw(0, 7), vz: zw(-4, 14), g: 14, w: zw(0.02, 0.045), w2: 0.01, al: 1, r: 7, gr: 3.4, bl: 0.8, d: zw(0.2, 0.6) }); };
const wolke = (x, y, z, n, o) => { for (let i = 0; i < n; i++) rauch.neu({ x: x + zw(-0.8, 0.8), y: y + zw(-0.2, 0.5), z: z + zw(-0.8, 0.8), vx: zw(-1.5, 1.5), vy: zw(0.6, 2.4), br: 2.2, w: 0.5, w2: zw(1.6, 3.4), al: 0.35, r: 0.33, gr: 0.30, bl: 0.26, d: zw(0.7, 1.5), ...o }); };

/* Fahrzeug wird weggeschleudert */
function schleudere(o, seite, wucht, pol) {
  o.fl = true; o.vx = seite * zw(3.5, 7) * wucht; o.vy = zw(3.2, 5.6) * Math.min(1.25, wucht); o.vs = sp.v * zw(1.0, 1.25) * (wucht > 0.8 ? 1 : 0.85); o.a = new THREE.Vector3(zw(-3.5, 1.5), zw(-3, 3), -seite * zw(1.5, 5)).multiplyScalar(pol ? 0.7 : 1); o.sch = 1; o.ruhe = 0;
}
function flug(o, dt, hoch) {
  o.vy -= 15 * dt; o.y += o.vy * dt; o.x += o.vx * dt; o.s += o.vs * dt; const w = o.a.length(); if (w > 0.01) o.q.premultiply(QA.setFromAxisAngle(A.copy(o.a).divideScalar(w), w * dt)).normalize();
  // tiefster Punkt der gedrehten Kiste
  A.set(0, 1, 0).applyQuaternion(QA.copy(o.q).invert()); const b = o.b / 2, l = o.l / 2, t = Math.abs(A.x) * b + Math.abs(A.z) * l + (A.y < 0 ? -A.y * hoch : 0);
  if (o.y < t && o.vy <= 0) { o.y = t; if (o.vy < -2) { funk(o.x, 0.1, sp.s - o.s, 7, o.vx); wolke(o.x, 0.2, sp.s - o.s, 2); } o.vy *= -0.28; o.vx *= 1 - 2.2 * dt - 0.12; o.vs *= 1 - 1.2 * dt - 0.05; o.a.multiplyScalar(0.72); o.ruhe += dt; if (R() < dt * 9 && o.vs > 4) funk(o.x, 0.08, sp.s - o.s, 2); }
  else if (o.y < t) o.y = t; if (o.y <= t + 0.02) { o.vs = Math.max(0, o.vs - 7 * dt); }
  if (o.x < LINKS + b && o.y < 1.4) { o.x = LINKS + b; o.vx = Math.abs(o.vx) * 0.4; funk(LINKS, 0.6, sp.s - o.s, 5, 4); }
}
const klar = (o, l) => l.every(p => p === o || Math.abs(p.s - o.s) > 9 || Math.abs(p.x - o.x) > 2.6);

function verkehrZug(dt) {
  for (const o of verkehr) {
    o.l = autos.R[o.k].l; o.b = autos.R[o.k].b; const h = autos.R[o.k].h, ds = o.s - sp.s;
    if (o.fl) { flug(o, dt, h); if (R() < dt * 7 && o.y < 3) wolke(o.x, o.y + 0.5, sp.s - o.s, 1, { r: 0.07, gr: 0.07, bl: 0.075, al: 0.5 });
      for (const p of verkehr) if (!p.fl && Math.abs(p.s - o.s) < 4.2 && Math.abs(p.x - o.x) < 1.9 && o.y < 1.8 && Math.abs(o.vs - p.v) > 3) { schleudere(p, Math.sign(p.x - o.x) || 1, 0.55); splitter(p.x, 0.6, sp.s - p.s, p.f, 5, p.vx, -p.vs + sp.v); platt(); }
      continue; }
    let vo = 1e9, vv = 0; for (const p of verkehr) { const d = p.s - o.s; if (p !== o && d > 0 && d < vo && Math.abs(p.x - o.x) < 2.2) { vo = d; vv = p.fl ? p.vs : p.v; } } for (const b of sperren) if (!b.durch) { const d = b.s - 4 - o.s; if (d > -2 && d < vo) { vo = Math.max(0.1, d); vv = 0; } }
    const ziel = vo < (vv ? 13 : 24) ? Math.min(o.v0 ??= o.v, vv - 1) : (o.v0 ??= o.v); o.v = naeh(o.v, Math.max(0, ziel), 1.6, dt);
    // manche erschrecken und weichen aus
    if (ds > 9 && ds < 26 && !o.weg && Math.abs(o.x - sp.x) < 2.8) { o.weg = 1; if (R() < 0.4) { const n = kl(o.sp + (R() < 0.5 ? 1 : -1), 0, 4), pr = { s: o.s, x: SPX(n) }; if (verkehr.every(p => p === o || Math.abs(p.s - o.s) > 9 || Math.abs(p.x - pr.x) > 2.4)) o.sp = n; } }
    const nx = naeh(o.x, SPX(o.sp), 1.7, dt), vx = (nx - o.x) / Math.max(dt, 1e-3); o.x = nx; o.s += o.v * dt; o.ph += o.v * dt / 0.31; o.w = naeh(o.w, -vx * 0.035, 8, dt); o.q.setFromAxisAngle(HO, o.w);
    // Zusammenstoß mit der Raupe
    const v = 4.0 + o.l / 2, r = 3.1 + o.l / 2, br = 2.15 + o.b / 2, dx = o.x - sp.x;
    if (ds < v && ds > -r && Math.abs(dx) < br) {
      const seite = Math.sign(dx) || 1, front = ds > 2.2, w = front ? kl((sp.v - o.v) / 9, 0.7, 1.35) : 0.55; schleudere(o, seite, w); if (front) o.s = sp.s + v; platt(); sp.ruck = Math.max(sp.ruck, front ? 1 : 0.5); if (front) { sp.v -= 1.5; sp.nick += 0.5; schaden(1.5); }
      const z = sp.s - o.s; splitter(o.x, 0.7, z, o.f, front ? 13 : 7, o.vx, sp.v - o.vs); funk((o.x + sp.x) / 2, 0.8, z, 16, seite * 4); wolke(o.x, 0.7, z, 5); }
  }
  verkehr = verkehr.filter(o => o.s - sp.s > -34 && Math.abs(o.x) < 40); while (verkehr.length < lv.dichte) { const v = Math.max(...verkehr.map(o => o.s), sp.s + 240); neuAuto(v - sp.s + zw(9, 20)); }
  for (const o of gegen) { o.s += o.v * dt; o.ph += -o.v * dt / 0.31; if (o.s < sp.s - 40) { o.s += 545; o.k = autos.namen[R() * autos.namen.length | 0]; o.f = LACK[R() * LACK.length | 0]; } }
}

function neuPolizei() {
  const g = polV.clone(true), rad = g.children.find(c => c.isInstancedMesh); const s = R() < 0.5 ? 1 : -1; const v = sp.x > 2 ? -1 : sp.x < -2 ? 1 : s; scene.add(g);
  polizei.push({ g, rad, s: sp.s - 30, x: kl(sp.x + v * 5.5, -9, 9.5), y: 0, seite: v, v: sp.v + 9, vx: 0, w: 0, ph: 0, l: 6.4, b: 2.5, leben: 4, akt: 'an', t: 0, off: zw(-1.5, 5), q: new THREE.Quaternion(), fl: false });
}
function polizeiZug(dt) {
  if (!Z.vorbei) { sp.naechste -= dt; const max = lv.steig ? Math.min(lv.pol, 1 + sp.t / lv.steig) : Math.min(lv.pol, 1 + sp.t / 12); if (sp.naechste < 0 && polizei.filter(p => !p.fl).length < Math.floor(max)) { neuPolizei(); sp.naechste = lv.steig ? Math.max(3.5, lv.takt - sp.t / 18) : lv.takt * zw(0.85, 1.15); } }
  for (const p of polizei) {
    const z = sp.s - p.s;
    if (p.fl) { flug(p, dt, 2.7); if (R() < dt * 16) wolke(p.x, p.y + 1, z, 1, { r: 0.05, gr: 0.05, bl: 0.055, al: 0.6, w2: 4 }); }
    else {
      p.t += dt; const ds = p.s - sp.s; let zx = sp.x + p.seite * 5.0, zv = sp.v + kl((p.off - ds) * 0.9, -9, 10);
      if (zx > 9.9) { p.seite = -1; } if (zx < -9.6) { p.seite = 1; } if (Math.abs(ds) < 8.5 && Math.sign(p.x - sp.x) !== p.seite) { p.seite = Math.sign(p.x - sp.x) || 1; }
      if (p.akt === 'an' && Math.abs(ds - p.off) < 2 && p.t > Math.max(0.7, 1.9 - sp.t * 0.01)) { p.akt = 'stoss'; p.t = 0; }
      if (p.akt === 'stoss') { zx = sp.x + p.seite * 1.5; if (p.t > 1.1) { p.akt = 'an'; p.t = zw(-1.5, 0.6); if (R() < 0.25 && !Z.vorbei) { p.akt = 'vor'; } } }
      if (p.akt === 'vor') { zv = sp.v + kl((13 - ds) * 1.2, -5, 8); zx = ds > 8.5 ? sp.x : sp.x + p.seite * 5.2; if (ds > 8 && p.t > 3.2) { zv = sp.v * 0.62; } if (p.t > 6) { p.akt = 'an'; p.t = 0; } }
      // Verkehr umfahren oder rammen
      for (const o of verkehr) if (!o.fl) { const d = o.s - p.s; if (Math.abs(o.x - p.x) < 2.3 && d > -4 && d < 5.4) { schleudere(o, Math.sign(o.x - p.x) || 1, 0.5); splitter(o.x, 0.6, sp.s - o.s, o.f, 5, o.vx, 0); } else if (d > 0 && d < 18 && Math.abs(o.x - p.x) < 2.4) zx += p.x > o.x ? 1.6 : -1.6; }
      for (const b of sperren) for (const t of b.teile) if (!t.fl && Math.abs(t.s - p.s - 2) < 3 && Math.abs(t.x - p.x) < 2.6) { wegTeil(t, p.v, Math.sign(t.x - p.x) || 1); p.leben -= t.k === 'beton' ? 4 : 1; }
      if (Z.sieg) zv = Math.min(zv, 9); else if (Z.vorbei) zv = Math.min(zv, sp.v); p.v = naeh(p.v, Math.max(0, zv), 2.4, dt); p.vx = naeh(p.vx, kl((kl(zx, LINKS + 1.5, RECHTS - 1.4) - p.x) * 2.4, -7, 7), p.akt === 'stoss' ? 7 : 3.5, dt); p.x += p.vx * dt; p.s += p.v * dt;
      const dx = p.x - sp.x, d2 = p.s - sp.s, br = d2 > 2.2 ? 3.45 : 3.2;
      if (d2 < 7.0 && d2 > -6.2 && Math.abs(dx) < br) {
        if (d2 > 5.4 && Math.abs(dx) < 2.9 && sp.v > p.v) { p.leben -= 2; sp.ruck = 1; sp.v -= 2; sp.nick += 0.6; schaden(5); funk(p.x, 0.9, sp.s - p.s + 3, 22); splitter(p.x, 1, sp.s - p.s + 2, LACK[5], 8, 0, 0); p.v = sp.v + 5; p.s = sp.s + 7.05; }
        else { const se = Math.sign(dx) || 1, rel = (sp.vx - p.vx) * se; const ueb = br - Math.abs(dx); p.x += se * ueb * 0.75; sp.x -= se * ueb * 0.25; sp.zx -= se * ueb * 0.18;
          if (rel > 2.2 && (p.kalt ?? 0) < sp.t) { p.kalt = sp.t + 0.7; const er = sp.vx * se > 3.6; if (er) p.leben--; else schaden(lv.endlos ? Math.min(17, 9 + sp.t * 0.07) : 10); sp.ruck = Math.max(sp.ruck, 0.6); funk((p.x + sp.x) / 2, 1, sp.s - p.s, 18, 0); splitter((p.x + sp.x) / 2, 1, sp.s - p.s, LACK[5], 4, se * 2, 0); sp.wank += se * 0.4; if (p.akt === 'stoss') { p.akt = 'an'; p.t = zw(-1.2, 0.3); } }
          p.vx = Math.max(p.vx * se, sp.vx * se + 1.5) * se; } }
      if (p.x > RECHTS - 1.3 || p.x < LINKS + 1.3) { const wand = p.x > 0 ? RECHTS : LINKS; p.x = kl(p.x, LINKS + 1.3, RECHTS - 1.3); if (R() < dt * 40) funk(wand, 0.7, sp.s - p.s + zw(-2, 2), 2); if (Math.abs(p.x - sp.x) < 3.3 && Math.abs(p.s - sp.s) < 6) p.leben -= dt * 5; }
      if (p.leben <= 0) { schleudere(p, Math.sign(p.x - sp.x) || 1, 0.95, true); p.vx = Math.abs(p.x) > 8 ? -Math.sign(p.x) * 0.5 + (p.x > 0 ? 3 : 0) : p.vx; polWeg(); splitter(p.x, 1.2, sp.s - p.s, LACK[5], 14, p.vx, 0); wolke(p.x, 1, sp.s - p.s, 8, { r: 0.08, gr: 0.08, bl: 0.09, al: 0.55, w2: 4.5 }); funk(p.x, 1, sp.s - p.s, 26); }
      p.w = naeh(p.w, -p.vx * 0.032, 7, dt); p.q.setFromEuler(new THREE.Euler(Math.sin(sp.t * 13 + p.s) * 0.004, p.w, p.vx * 0.008)); p.ph += p.v * dt / 0.535; p.y = 0; p.g.userData.raeder?.(p.rad, p.ph, kl(-p.vx * 0.05, -0.4, 0.4)) ?? polV.userData.raeder(p.rad, p.ph, kl(-p.vx * 0.05, -0.4, 0.4));
    }
    p.g.position.set(p.x, p.y, sp.s - p.s); p.g.quaternion.copy(p.q);
  }
  polizei = polizei.filter(p => { const weg = p.s < sp.s - 40 || p.x > 45; if (weg) scene.remove(p.g); return !weg; });
}
function schaden(n) { if (Z.vorbei) return; n *= lv.hart; summ(n > 6 ? 40 : 12); sp.panzer -= n; sp.rot = Math.min(0.7, sp.rot + n * 0.07); if (sp.panzer <= 0) { sp.panzer = 0; verloren('Panzerung zerstört'); } }

/* ---------- Ziele ---------- */
const hat = t => sp.ziele.find(z => z.t === t), zaehl = (t, n = 1) => { const z = hat(t); if (z && !Z.vorbei && z.ist < z.soll) { z.ist += n; if (z.ist >= z.soll) { summ(30); hinweis(`${ZIELTEXT[t]}: geschafft`, '', 1.5); } } };
function platt() { sp.platt++; zaehl('autos'); }
function polWeg() { sp.pol++; zaehl('polizei'); sp.panzer = Math.min(100, sp.panzer + 2); }
const summ = n => { try { if (sp?.t > 0) navigator.vibrate?.(n); } catch { } };
function verloren(grund) { if (Z.vorbei) return; Z.vorbei = true; sp.aus = 0; sp.grund = grund; sp.weite = Math.round(sp.s - 40); if (lv.endlos && sp.weite > stand_.weite) { stand_.weite = sp.weite; merke(); } }
function zieleZug(dt) {
  if (Z.vorbei) return; const w = hat('strecke'); if (w) w.ist = Math.min(w.soll, Math.round(sp.s - 40));
  if (lv.zeit && sp.t >= lv.zeit) return verloren('Zeit abgelaufen');
  if (!lv.endlos && sp.ziele.every(z => z.ist >= z.soll)) { Z.vorbei = Z.sieg = true; sp.aus = 0; sp.weite = Math.round(sp.s - 40); sp.sterne = sp.panzer >= 66 ? 3 : sp.panzer >= 33 ? 2 : 1; stand_.sterne[nr] = Math.max(stand_.sterne[nr] || 0, sp.sterne); merke(); summ([40, 60, 80]); hinweis('Etappe geschafft', '', 2); }
}

/* ---------- Straßensperren und Kisten ---------- */
function neueSperre(s) {
  const f = [0, 1, 2, 3, 4].sort(() => R() - 0.5), be = f.slice(0, lv.beton), teile = f.map(i => { const k = be.includes(i) ? 'beton' : R() < 0.55 ? 'streife' : 'bake', st = k === 'streife'; return { k, s: s + zw(-0.6, 0.6), x: SPX(i), y: 0, l: st ? autos.R.Streife.b : 1.4, b: st ? autos.R.Streife.l : 3.3, h: st ? 1.4 : 1.2, vx: 0, vy: 0, vs: 0, fl: false, tr: k === 'beton' ? 9 : 3, q: new THREE.Quaternion().setFromAxisAngle(HO, st ? (R() < 0.5 ? 1 : -1) * (Math.PI / 2 + zw(-0.25, 0.25)) : zw(-0.08, 0.08)) }; });
  // zwischen den Autos vor der Sperre bleibt Platz: wer zu nah steht, verschwindet außer Sicht
  verkehr = verkehr.filter(o => Math.abs(o.s - s) > 16); sperren.push({ s, teile, durch: false });
}
function wegTeil(t, v, seite) {
  const z = sp.s - t.s, schwer = t.k === 'beton'; Object.assign(t, { fl: true, vx: seite * zw(2, 6), vy: zw(3, 6) * (schwer ? 0.6 : 1), vs: v * zw(0.8, 1.15), a: new THREE.Vector3(zw(-4, 2), zw(-4, 4), -seite * zw(1, 5)), ruhe: 0, sch: 1 }); if (t.y < 0.7) t.y = 0.7;
  splitter(t.x, 0.8, z, schwer ? LACK[2] : LACK[0], schwer ? 16 : 11, t.vx, 0); funk(t.x, 0.8, z, 14); wolke(t.x, 0.8, z, schwer ? 9 : 4, schwer ? { r: 0.5, gr: 0.48, bl: 0.44, w2: 4 } : {});
}
function sperrenZug(dt) {
  if (sp.s + 300 > sp.nSp && !Z.vorbei) { neueSperre(sp.nSp + 0); sp.nSp += lv.sperre * zw(0.92, 1.1); }
  if (sp.s + 230 > sp.nKi && !Z.vorbei) { const mun = lv.mg && (sp.mun < 50 || R() < 0.55); if (mun || sp.panzer < 85) kisten.push({ k: mun ? 'mun' : 'rep', s: sp.nKi, x: SPX(R() * 5 | 0) }); sp.nKi += zw(230, 330); }
  for (const b of sperren) {
    for (const t of b.teile) if (t.fl) flug(t, dt, t.h); else { const d = t.s - sp.s; if (d < 4.4 + t.l / 2 && d > -3.5 && Math.abs(t.x - sp.x) < 2.3 + t.b / 2 - 0.35) { const schwer = t.k === 'beton'; wegTeil(t, sp.v, Math.sign(t.x - sp.x) || 1); t.s = sp.s + 4.6 + t.l / 2; sp.v -= schwer ? 7 : 2; sp.ruck = 1; sp.nick += schwer ? 1.2 : 0.6; schaden(schwer ? 13 : 2.5); } }
    if (!b.durch && b.s < sp.s - 3) { b.durch = true; sp.sperr++; zaehl('sperren'); }
  }
  sperren = sperren.filter(b => b.s > sp.s - 45);
  for (const k of kisten) if (!k.weg && Math.abs(k.s - sp.s - 1) < 5 && Math.abs(k.x - sp.x) < 3.1) { k.weg = true; summ(18); if (k.k === 'mun') { sp.mun += 60; hinweis('+60 Schuss', '', 1.1); } else { sp.panzer = Math.min(100, sp.panzer + 20); hinweis('Panzerung +20', '', 1.1); } for (let i = 0; i < 14; i++) funken.neu({ x: k.x, y: 1, z: sp.s - k.s, vx: zw(-5, 5), vy: zw(2, 9), vz: zw(-5, 5), g: 9, w: 0.05, al: 1, r: 1.5, gr: 4, bl: 1.6, d: 0.6 }); }
  kisten = kisten.filter(k => !k.weg && k.s > sp.s - 25);
}

/* ---------- Maschinengewehr: zielt selbst, Knopf drückt ab ---------- */
const MO = new THREE.Vector3(), ZI = new THREE.Vector3();
function explosion(x, y, z, gr = 1) {
  for (let i = 0; i < 16 * gr; i++) funken.neu({ x, y, z, vx: zw(-11, 11), vy: zw(0, 13), vz: zw(-11, 11), g: 13, w: 0.05, al: 1, r: 9, gr: 4, bl: 0.8, d: zw(0.3, 0.9) });
  for (let i = 0; i < 7 * gr; i++) rauch.neu({ x: x + zw(-1, 1), y: y + zw(0, 1.4), z: z + zw(-1, 1), vx: zw(-3, 3), vy: zw(1, 5), vz: zw(-3, 3), br: 2.5, w: 0.9, w2: zw(2.4, 4) * gr, al: 0.95, r: 5.5, gr: 1.9, bl: 0.3, d: zw(0.22, 0.42) });
  for (let i = 0; i < 7 * gr; i++) rauch.neu({ x: x + zw(-1, 1), y: y + 1, z: z + zw(-1, 1), vx: zw(-2, 2), vy: zw(2, 5), br: 1.6, w: 1, w2: zw(4, 6.5) * gr, al: 0.6, r: 0.05, gr: 0.05, bl: 0.055, d: zw(1, 2) }); if (Math.abs(z) < 25) sp.ruck = Math.max(sp.ruck, 0.5 * gr);
}
function sucheZiel() {
  let b = null, w = 1e9; const nimm = (o, x, y, d, extra, art) => { if (d < -9 || d > 78) return; const g = Math.hypot(x - sp.x, d) + Math.abs(x - sp.x) * 1.4 + extra; if (g < w) { w = g; b = { o, x, y, z: -d, art }; } };
  if (sp.heli && !sp.heli.tot) nimm(sp.heli, sp.heli.x, sp.heli.y + 1, sp.heli.d, -60, 'heli'); for (const p of polizei) if (!p.fl) nimm(p, p.x, 1.5, p.s - sp.s, -25, 'pol');
  for (const s of sperren) for (const t of s.teile) if (!t.fl && Math.abs(t.x - sp.x) < 5) nimm(t, t.x, 0.8, t.s - sp.s, -6, 'teil'); for (const o of verkehr) if (!o.fl && o.s > sp.s + 5 && Math.abs(o.x - sp.x) < 5) nimm(o, o.x, 0.8, o.s - sp.s, 8, 'auto'); return b;
}
function mgZug(dt) {
  if (!lv.mg) return; const z = Z.vorbei ? null : sucheZiel(), mg = raup.userData; let soll = 0; if (z) soll = Math.atan2(-(z.x - sp.x + 0.82), -(z.z - 0.42)); let d = soll - sp.zielw; d = Math.atan2(Math.sin(d), Math.cos(d)); sp.zielw += kl(d, -dt * 9, dt * 9); mg.mg.value = sp.zielw;
  sp.zielobj = z; sp.kuehl -= dt; if (!E.mg || sp.mun <= 0 || sp.kuehl > 0 || Z.vorbei) return; sp.kuehl = 0.075; sp.mun--;
  MO.copy(mg.mgOrt).multiplyScalar(1.06); MO.x += sp.x - Math.sin(sp.zielw) * 1.5; MO.z -= Math.cos(sp.zielw) * 1.5; if (z && Math.abs(d) < 0.35) ZI.set(z.x + zw(-0.5, 0.5), z.y + zw(-0.4, 0.4), z.z); else ZI.set(sp.x - Math.sin(sp.zielw) * 60, 0.2, -Math.cos(sp.zielw) * 60);
  const v = ZI.clone().sub(MO), l = v.length(); v.multiplyScalar(170 / l); funken.neu({ x: MO.x, y: MO.y, z: MO.z, vx: v.x, vy: v.y, vz: v.z, w: 0.055, w2: 0.05, al: 3, r: 7, gr: 5, bl: 1.6, d: l / 170 }); rauch.neu({ x: MO.x, y: MO.y, z: MO.z, w: 0.28, w2: 0.5, al: 1, r: 8, gr: 4.6, bl: 1.3, d: 0.05 }); sp.ruck = Math.max(sp.ruck, 0.10); if (sp.mun % 4 === 0) summ(8);
  if (!z || Math.abs(d) >= 0.35) return; funk(ZI.x, ZI.y, ZI.z, 3); const o = z.o;
  if (z.art === 'heli') { o.leben -= 1; if (R() < 0.3) wolke(o.x, o.y + 1, -o.d, 1, { r: 0.1, gr: 0.1, bl: 0.1 }); }
  else if (z.art === 'pol') { o.leben -= 0.12; if (o.leben <= 0) explosion(o.x, 1.2, sp.s - o.s, 1); }
  else if (z.art === 'teil') { o.tr -= 1; if (o.tr <= 0) { wegTeil(o, sp.v * 0.5, Math.sign(o.x - sp.x) || 1); explosion(o.x, 0.8, sp.s - o.s, 0.7); } }
  else { o.tr = (o.tr ?? 5) - 1; if (o.tr <= 0) { schleudere(o, Math.sign(o.x - sp.x) || 1, 0.9); explosion(o.x, 0.8, sp.s - o.s, 0.8); splitter(o.x, 0.8, sp.s - o.s, o.f, 10, 0, 0); platt(); } }
}

/* ---------- Hubschrauber: kreist voraus und wirft Sprengladungen ---------- */
function heliZug(dt) {
  if (!sp.heli && sp.t > sp.nHe && !Z.vorbei) { sp.heli = { x: 30, y: 16, d: 60, leben: 46, wurf: 3, t: 0 }; hinweis('Hubschrauber', 'Rote Kreise meiden', 2); }
  const h = sp.heli; heli.visible = !!h;
  if (h) {
    h.t += dt; heli.userData.dreh(dt); let rz;
    if (h.leben <= 0 && !h.tot) { h.tot = 0.001; h.vy = 1; h.vx = h.x > sp.x ? 9 : -9; sp.helis++; zaehl('heli'); explosion(h.x, h.y + 1, -h.d, 1.5); summ(80); }
    if (h.tot) { h.tot += dt; h.vy -= 9 * dt; h.y += h.vy * dt; h.x += h.vx * dt; h.d -= 7 * dt; h.w = (h.w || 0) + dt * 5; rz = Math.sin(h.t * 6) * 0.5; if (R() < dt * 30) wolke(h.x, h.y + 1.5, -h.d, 1, { r: 0.05, gr: 0.05, bl: 0.05, al: 0.7, w2: 4 }); if (h.y < 0.2) { explosion(h.x, 0.6, -h.d, 2); sp.heli = null; heli.visible = false; sp.nHe = sp.t + (lv.endlos ? 45 : 13); return; } }
    else { const zx = Z.vorbei ? 60 : kl(sp.x, -7, 7) + Math.sin(h.t * 0.62) * 6.5, vx = kl((zx - h.x) * 1.3, -13, 13); h.vx = naeh(h.vx || 0, vx, 2.2, dt); h.x += h.vx * dt; const hs = sp.s + h.d, br = [150, 570].some(b => { const q = ((hs - b + 480) % P + P) % P - 480; return q > -34 && q < 9; }); h.y = naeh(h.y, (br ? 13.5 : 7.9) + Math.sin(h.t * 1.3) * 0.6, br ? 2.6 : 1.2, dt); h.d = naeh(h.d, 27 + Math.sin(h.t * 0.4) * 5, 1, dt); rz = -h.vx * 0.045; h.w = naeh(h.w || 0, Math.PI - kl((sp.x - h.x) * 0.03, -0.5, 0.5), 2, dt);
      h.wurf -= dt; if (h.wurf < 0 && !Z.vorbei) { h.wurf = Math.max(1.7, (nr === 7 ? 2.6 : 3.2) - h.t * 0.02); const T = 1.75; bomben.push({ t: 0, T, x: kl(sp.x + sp.vx * 0.25 + zw(-1.2, 1.2), -9, 9.5), s: sp.s + sp.v * T + 1, x0: h.x, y0: h.y, d0: h.d }); } }
    heli.position.set(h.x, h.y, -h.d); heli.rotation.set(0.16, h.w, rz, 'YXZ');
  }
  for (const b of bomben) { b.t += dt; const f = b.t / b.T; if (f < 1) { const z = -(b.d0 + (b.s - sp.s - b.d0) * f); b.z = z; if (R() < dt * 60) funken.neu({ x: b.x0 + (b.x - b.x0) * f, y: b.y0 * (1 - f * f), z, vx: zw(-0.5, 0.5), vy: 1, vz: 6, w: 0.12, al: 1, r: 8, gr: 1.6, bl: 0.5, d: 0.22 }); }
    else if (!b.weg) { b.weg = true; const d = b.s - sp.s; explosion(b.x, 0.5, -d, 1.4); if (Math.abs(d) < 6 && Math.abs(b.x - sp.x) < 3.9) { schaden(14); sp.ruck = 1.2; } for (const o of verkehr) if (!o.fl && Math.abs(o.s - b.s) < 6 && Math.abs(o.x - b.x) < 3.6) { schleudere(o, Math.sign(o.x - b.x) || 1, 1.1); } for (const p of polizei) if (!p.fl && Math.abs(p.s - b.s) < 5.5 && Math.abs(p.x - b.x) < 3.4) p.leben -= 3; } }
  bomben = bomben.filter(b => !b.weg);
}

/* ---------- Tageszeit ---------- */
let NACHT = 0; const WEISS = new THREE.Color(1, 1, 1);
function tageszeit(l) { DUNST.set(l.dunst); scene.fog.color.copy(DUNST); scene.fog.density = l.dichte; welt.himmel.material.uniforms.ton.value.set(...l.himmel); sonne.color.set(l.sonne); sonne.intensity = l.st; scene.environmentIntensity = l.um; NACHT = l.nacht; G.hell = l.nacht ? 1 - l.nacht * 0.78 : 1; }

/* ---------- Eingabe: irgendwo ziehen = lenken, Pedal = Vollgas ---------- */
const E = { zieh: null, x0: 0, zx0: 0, gas: false, mg: false, l: 0, r: 0 };
$('flaeche').addEventListener('pointerdown', e => { if (E.zieh != null) return; E.zieh = e.pointerId; E.x0 = e.clientX; E.zx0 = sp?.x ?? 0; try { e.target.setPointerCapture(e.pointerId); } catch { } });
$('flaeche').addEventListener('pointermove', e => { if (e.pointerId !== E.zieh || !sp) return; const weg = 21 / Math.min(innerWidth, 620); let z = E.zx0 + (e.clientX - E.x0) * weg; if (z > 9.9) { E.zx0 -= z - 9.9; z = 9.9; } if (z < -9.3) { E.zx0 -= z + 9.3; z = -9.3; } sp.zx = z; });
for (const n of ['pointerup', 'pointercancel']) $('flaeche').addEventListener(n, e => { if (e.pointerId === E.zieh) E.zieh = null; });
for (const [id, k] of [['pedal', 'gas'], ['mg', 'mg']]) { const b = $(id), setz = v => { E[k] = v; b.classList.toggle('an', v); }; b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { } setz(true); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => setz(false)); }
addEventListener('keydown', e => { if (e.repeat) return; const k = e.key.toLowerCase(); if (k === 'arrowleft' || k === 'a') E.l = 1; if (k === 'arrowright' || k === 'd') E.r = 1; if (document.body.classList.contains('spielt') && !Z.vorbei) { if (k === 'arrowup' || k === 'w' || k === 'shift') E.gas = true; if (k === ' ' || k === 'f') { E.mg = true; e.preventDefault(); } } if (k === 'p' || k === 'escape') pause(); });
addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (k === 'arrowleft' || k === 'a') E.l = 0; if (k === 'arrowright' || k === 'd') E.r = 0; if (k === 'arrowup' || k === 'w' || k === 'shift') E.gas = false; if (k === ' ' || k === 'f') E.mg = false; }); addEventListener('blur', () => { E.gas = E.mg = false; E.l = E.r = 0; E.zieh = null; });
// kein Zoomen, kein Textmarkieren
for (const n of ['gesturestart', 'dblclick', 'contextmenu', 'selectstart']) document.addEventListener(n, e => e.preventDefault(), { passive: false }); document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
const pause = () => { if (!Z.an || Z.vorbei) return; Z.pause = !Z.pause; $('halt').hidden = !Z.pause; }; $('pause').onclick = pause; $('weiter').onclick = pause; $('vonvorn').onclick = () => neu(nr); for (const i of ['zurwahl', 'zurwahl2']) $(i).onclick = () => menue(nr);
/* ---------- Etappenwahl ---------- */
let gewaehlt = 0; const offen = i => i < 0 ? (stand_.sterne[2] || 0) > 0 : i === 0 || (stand_.sterne[i - 1] || 0) > 0, sterne = n => [1, 2, 3].map(i => `<i class="${i <= n ? 'voll' : ''}"></i>`).join('');
const zielsatz = l => { const z = l.ziele, a = []; if (z.strecke) a.push(`${z.strecke.toLocaleString('de-DE')} m weit kommen`); if (z.autos) a.push(`${z.autos} Autos plattmachen`); if (z.polizei) a.push(`${z.polizei} Polizeiwagen ausschalten`); if (z.sperren) a.push(`${z.sperren} Sperren durchbrechen`); if (z.heli) a.push(z.heli > 1 ? `${z.heli} Hubschrauber abschießen` : 'Den Hubschrauber abschießen'); if (l.zeit) a.push(`Höchstens ${Math.floor(l.zeit / 60)}:${String(l.zeit % 60).padStart(2, '0')} Minuten`); return a; };
function menue(n) { Z.an = false; Z.vorbei = Z.sieg = false; Z.pause = false; E.gas = E.mg = false; document.body.classList.remove('spielt'); $('hinweis').classList.remove('da'); $('ende').hidden = $('halt').hidden = true; $('start').hidden = false; gewaehlt = offen(n) ? n : 0;
  $('etappen').innerHTML = LEVEL.map((l, i) => `<button type="button" data-n="${i}" ${offen(i) ? '' : 'disabled'} aria-label="Etappe ${i + 1}: ${l.n}${offen(i) ? '' : ', noch gesperrt'}"><b>${i + 1}</b><span class="st">${offen(i) ? sterne(stand_.sterne[i] || 0) : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>'}</span></button>`).join('') + `<button type="button" class="endlos" data-n="-1" ${offen(-1) ? '' : 'disabled'}>Freie Flucht<small>${offen(-1) ? (stand_.weite ? `Bestweite ${stand_.weite.toLocaleString('de-DE')} m` : 'Ohne Ziel, auf Weite') : 'Ab Etappe 4'}</small></button>`; for (const b of $('etappen').children) b.onclick = () => waehle(+b.dataset.n); waehle(gewaehlt); }
function waehle(n) { gewaehlt = n; const l = n < 0 ? ENDLOS : LEVEL[n]; for (const b of $('etappen').children) b.setAttribute('aria-pressed', +b.dataset.n === n); $('lname').textContent = l.n; $('ltext').textContent = l.text; $('lziele').innerHTML = zielsatz(l).map(t => `<li>${t}</li>`).join(''); if (LICHT[l.licht]) tageszeit(LICHT[l.licht]); }
function abrechnung() { const e = $('ende'); e.hidden = false; document.body.classList.remove('spielt'); const letzte = nr === LEVEL.length - 1; $('erg').textContent = Z.sieg ? (letzte ? 'Du bist frei' : 'Etappe geschafft') : lv.endlos ? `${sp.weite.toLocaleString('de-DE')} m weit` : sp.grund; $('ergst').hidden = !Z.sieg; $('ergst').innerHTML = sterne(sp.sterne || 0); $('erg2').textContent = Z.sieg ? (sp.sterne < 3 ? `Panzerung ${Math.round(sp.panzer)} %. Drei Sterne gibt es ab 66 %.` : `Panzerung ${Math.round(sp.panzer)} %. Volle Punktzahl.`) : lv.endlos ? `Bestweite ${stand_.weite.toLocaleString('de-DE')} m. ${sp.pol} Polizeiwagen, ${sp.platt} Autos.` : 'Es fehlte noch: ' + sp.ziele.filter(z => z.ist < z.soll).map(z => z.t === 'strecke' ? `${(z.soll - z.ist).toLocaleString('de-DE')} m` : `${z.soll - z.ist} × ${ZIELTEXT[z.t]}`).join(', '); const w = Z.sieg && !letzte; $('nochmal').textContent = w ? `Weiter zu Etappe ${nr + 2}` : 'Noch einmal'; $('nochmal').onclick = () => { vollbild(); neu(w ? nr + 1 : nr); }; }

/* ---------- Vollbild und wacher Bildschirm ---------- */
const hier = document.documentElement, kannVoll = !!(hier.requestFullscreen || hier.webkitRequestFullscreen) && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled ?? true), imVoll = () => !!(document.fullscreenElement || document.webkitFullscreenElement), app = matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches || navigator.standalone;
async function vollbild(immer) { try { if (kannVoll && !imVoll() && (klein || immer)) await (hier.requestFullscreen ? hier.requestFullscreen({ navigationUI: 'hide' }) : hier.webkitRequestFullscreen()); } catch { } wach(); }
let sperr_; async function wach() { try { if (!sperr_ || sperr_.released) sperr_ = await navigator.wakeLock?.request('screen'); } catch { } }
$('voll').hidden = !kannVoll || app; $('voll').onclick = () => { if (imVoll()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else vollbild(true); };
// iPhone kennt kein Vollbild für Webseiten: dort hilft das Symbol auf dem Home-Bildschirm
$('iphone').hidden = app || kannVoll || !/iPhone|iPod/.test(navigator.userAgent); 
$('los').onclick = () => { vollbild(); neu(gewaehlt); };
document.addEventListener('visibilitychange', () => { if (document.hidden && Z.an && !Z.pause && !Z.vorbei) pause(); });

function raupeZug(dt) {
  sp.t += dt; if (E.l || E.r) sp.zx = kl(sp.x + (E.r - E.l) * 3.2, -9.3, 9.9);
  if (Z.sieg) E.gas = E.mg = false; const boost = E.gas && !sp.leer && !Z.vorbei; sp.kraft = kl(sp.kraft + dt * (boost ? -1 / 6 : 1 / 8), 0, 1); if (sp.kraft <= 0) sp.leer = true; if (sp.kraft > 0.25) sp.leer = false; sp.boost = boost;
  const ziel = Z.sieg ? 26 : Z.vorbei ? 0 : boost ? 32 : 23; sp.v = naeh(sp.v, ziel, Z.vorbei ? 0.9 : boost ? 1.3 : 0.75, dt); sp.v = Math.max(Z.vorbei && !Z.sieg ? 0 : 9, sp.v);
  const wv = kl((sp.zx - sp.x) * 5, -10.5, 10.5) * Math.min(1, sp.v / 14); sp.vx = naeh(sp.vx, wv, 9, dt); sp.x += sp.vx * dt; sp.s += sp.v * dt; sp.ph += sp.v * dt;
  for (const [g, r] of [[LINKS + 2.35, 1], [RECHTS - 2.35, -1]]) if ((sp.x - g) * r < 0) { sp.x = g; sp.zx = kl(sp.zx, LINKS + 2.35, RECHTS - 2.35); if (sp.vx * r < -2) { schaden(2); sp.ruck = 0.4; } if (R() < dt * 50) funk(r > 0 ? LINKS : RECHTS, 0.6, zw(-3, 2), 2, r * 4); sp.vx = Math.max(0, sp.vx * r) * r; }
  sp.ruck = naeh(sp.ruck, 0, 5, dt); sp.rot = naeh(sp.rot, 0, 2.5, dt); sp.nick = naeh(sp.nick, 0, 6, dt); sp.wank = naeh(sp.wank, 0, 5, dt);
  raup.position.set(sp.x, Math.abs(Math.sin(sp.ph * 2.6)) * 0.012, 0); raup.rotation.set(-sp.nick * 0.05 + Math.sin(sp.ph * 3.1) * 0.003, -sp.vx * 0.026, sp.vx * 0.006 + sp.wank * 0.05); raup.userData.fahr(sp.ph);
  const gl = raup.userData.glanz; gl.value = naeh(gl.value, sp.boost ? 2.0 : 0.95, 5, dt);
  // Auspuff und Staub der Ketten
  sp.r1 = (sp.r1 || 0) + dt * (sp.boost ? 26 : 13); while (sp.r1 > 1) { sp.r1--; rauch.neu({ x: sp.x - 0.62, y: 4.0, z: -1.1, vx: zw(-0.4, 0.4), vy: zw(2.2, 3.4), br: 2.6, w: 0.14, w2: zw(0.7, 1.3), al: sp.boost ? 0.5 : 0.28, r: 0.06, gr: 0.06, bl: 0.065, d: zw(0.45, 0.9) }); }
  sp.r2 = (sp.r2 || 0) + dt * sp.v * 0.75; while (sp.r2 > 1) { sp.r2--; const v = R() < 0.5 ? 1 : -1; rauch.neu({ x: sp.x + v * 1.3 + zw(-0.3, 0.3), y: 0.2, z: 3.1, vx: v * zw(0.2, 1.2), vy: zw(0.3, 1.2), br: 2.4, w: 0.2, w2: zw(0.8, 1.7), al: 0.17, r: 0.42, gr: 0.36, bl: 0.28, d: zw(0.4, 0.8) }); }
  if (sp.panzer < 35 && R() < dt * 14) wolke(sp.x, 2.6, -1.6, 1, { r: 0.05, gr: 0.05, bl: 0.05, al: 0.5 });
}

function zeichneFahrzeuge() {
  autos.beginn(); schat.beginn(); licht.beginn(); const M = autos.R;
  for (const o of verkehr) { const z = sp.s - o.s; autos.zeig(o.k, o.x, o.y, z, o.q, o.f, o.ph, o.sch); if (o.y < 1.5 && z > -170) schat.zeig(o.x, z, M[o.k].b * 1.28, M[o.k].l * 1.12, o.w || 0, o.fl ? 0.4 : 0.78); }
  QG.setFromAxisAngle(HO, Math.PI); for (const o of gegen) { const z = sp.s - o.s; autos.zeig(o.k, o.x, 0, z, QG, o.f, o.ph, 0); if (z > -170) schat.zeig(o.x, z, M[o.k].b * 1.28, M[o.k].l * 1.12, 0, 0.78); }
  schat.zeig(sp.x - 1.3, 0, 1.2, 6.4, raup.rotation.y, 0.7); schat.zeig(sp.x + 1.3, 0, 1.2, 6.4, raup.rotation.y, 0.7); schat.zeig(sp.x, 0, 3.6, 6.4, raup.rotation.y, 0.6);
  licht.zeig(sp.x, 0, 8.5, 11.5, raup.rotation.y, 0.32 * raup.userData.glanz.value, 0.02, 0.16, 0.95, 0.03);
  for (const p of polizei) { const z = sp.s - p.s, t = U.uT.value; if (!p.fl || p.y < 1.5) schat.zeig(p.x, z, 3.0, 7.0, p.w, 0.8); const a = (t * 2.1) % 1 > 0.5 && (t * 10.5) % 1 > 0.4, b = (t * 2.1) % 1 < 0.5 && (t * 10.5) % 1 > 0.4; if (a) licht.zeig(p.x - 1.4, z - 0.5, 8, 8, 0, 0.11, 1, 0.05, 0.02, 0.035); if (b) licht.zeig(p.x + 1.4, z - 0.5, 8, 8, 0, 0.22, 0.03, 0.14, 1, 0.035); }
  sachen.beginn(); for (const b of sperren) for (const t of b.teile) { const z = sp.s - t.s; if (t.k === 'streife') autos.zeig('Streife', t.x, t.y, z, t.q, WEISS, 0, t.fl ? 1 : 0); else sachen.zeig(t.k, t.x, t.y, z, t.q); if (t.y < 1 && z > -170) schat.zeig(t.x, z, t.b * 1.15, t.l * 1.4, 0, 0.7);
    if (t.k === 'streife' && !t.fl && z > -190) { const r = (U.uT.value * 2.1 + t.x) % 1 > 0.5; licht.zeig(t.x, z, 9, 9, 0, 0.3 + NACHT * 0.4, r ? 1 : 0.03, 0.08, r ? 0.02 : 1, 0.035); } }
  for (const k of kisten) { const z = sp.s - k.s, t = U.uT.value, m = k.k === 'mun'; sachen.zeig(k.k, k.x, 0.45 + Math.sin(t * 3) * 0.15, z, QK.setFromAxisAngle(HO, Math.sin(t * 1.2) * 0.5), 1.25); licht.zeig(k.x, z, 6.5, 6.5, 0, 0.75, m ? 0.25 : 1, m ? 1 : 0.35, 0.2, 0.035); } sachen.ende();
  for (const b of bomben) { const z = sp.s - b.s, f = b.t / b.T, p = 0.55 + 0.45 * Math.sin(b.t * 22); licht.zeig(b.x, z, 8.4, 8.4, 0, 1.5 * p, 3.2, 0.02, 0.01, 0.04); licht.zeig(b.x, z, 8.4 * (1 - f) + 1.5, 8.4 * (1 - f) + 1.5, 0, 1.2, 3.0, 0.25, 0.02, 0.045); }
  if (sp.heli && !sp.heli.tot) licht.zeig(sp.heli.x * 0.4 + sp.x * 0.6, -4, 11, 13, 0, 0.12 + NACHT * 0.7, 0.8, 0.9, 1, 0.045);
  if (NACHT > 0.1) { const n = NACHT; licht.zeig(sp.x, -17, 13, 34, -sp.vx * 0.01, 0.75 * n, 1, 0.86, 0.62, 0.04); for (const o of verkehr) { const z = sp.s - o.s; if (z > -130 && z < 20 && !o.fl) { licht.zeig(o.x, z + 2.6, 3.4, 4.5, 0, 0.5 * n, 1, 0.05, 0.02, 0.035); } }
    for (let i = Math.floor((sp.s - 40) / 60); i < (sp.s + 230) / 60; i++) { const z = sp.s - (i * 60 + 20); licht.zeig(-9.5, z, 21, 26, 0, 0.42 * n, 1, 0.72, 0.38, 0.03); } }
  autos.ende(); schat.ende(); licht.ende();
}
const QK = new THREE.Quaternion();
const QG = new THREE.Quaternion(), FP = new THREE.Vector3(); let hoch = true;
function kamera(dt) {
  const t = U.uT.value, k = sp.ruck * 0.22, w = sp.s; U.uB.value.set(Math.sin(w * 0.0041) * 0.00017 + Math.sin(w * 0.0017 + 1) * 0.0001, Math.sin(w * 0.0029 + 2) * 0.000075 - 0.00002);
  cam.position.set(sp.x * 0.80 + zw(-k, k), (hoch ? 10.2 : 7.4) + zw(-k, k) + Math.sin(t * 31) * 0.008, hoch ? 14.6 : 15.5); cam.lookAt(sp.x * 0.84, hoch ? 1.35 : 2.2, hoch ? -2.4 : -9); cam.fov = naeh(cam.fov, (hoch ? 74 : 47) + (sp.boost ? 6 : 0), 3, dt || 1); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  FP.set(0, 0, -1000).add(cam.position).setY(cam.position.y).project(cam); bild.ende.uniforms.fp.value.set(FP.x * 0.5 + 0.5, FP.y * 0.5 + 0.5); bild.ende.uniforms.st.value = sp.v / 23 * 0.24; bild.ende.uniforms.rot.value = sp.rot;
  welt.himmel.position.set(0, 0, 0); G.v = sp.v; U.uS.value = sp.s % (P * 10); welt.lauf(sp.s);
}

/* ---------- Anzeige ---------- */
const kx = $('karte').getContext('2d'); let hz = 0;
let hinT; function hinweis(a, b, d) { $('hin1').textContent = a; $('hin2').textContent = b || ''; const h = $('hinweis'); h.classList.add('da'); clearTimeout(hinT); hinT = setTimeout(() => h.classList.remove('da'), d * 1000); }
function zieleBauen() { $('ziele').innerHTML = (lv.endlos ? '<li><span>Weite</span><b id="z_w"></b></li>' : sp.ziele.map((z, i) => `<li id="z${i}"><span>${ZIELTEXT[z.t]}</span><b></b><i><u></u></i></li>`).join('')) + (lv.zeit ? '<li id="zeit"><span>Zeit</span><b></b></li>' : ''); }
function zieleAnzeige() { if (lv.endlos) $('z_w').textContent = `${(sp.weite ?? Math.round(sp.s - 40)).toLocaleString('de-DE')} m`; else sp.ziele.forEach((z, i) => { const l = $('z' + i); if (!l) return; l.className = z.ist >= z.soll ? 'gut' : ''; l.querySelector('b').textContent = z.t === 'strecke' ? `${(z.soll - z.ist).toLocaleString('de-DE')} m` : `${z.ist}/${z.soll}`; l.querySelector('u').style.width = z.ist / z.soll * 100 + '%'; });
  if (lv.zeit) { const r = Math.max(0, Math.ceil(lv.zeit - sp.t)), l = $('zeit'); l.lastElementChild.textContent = `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`; l.className = r < 15 ? 'eng' : ''; } $('kraft').style.height = sp.kraft * 100 + '%'; $('kraft').style.background = sp.leer ? '#ff5038' : ''; if (lv.mg) { $('schuss').textContent = sp.mun; $('mg').classList.toggle('leer', sp.mun <= 0); } }
function anzeige(dt) {
  $('lenkrad').style.transform = `rotate(${(sp.vx * 11).toFixed(1)}deg)`; if ((hz -= dt) > 0) return; hz = 0.08;
  zieleAnzeige(); $('kmh').textContent = Math.round(sp.v * 3.6); $('stahl').style.width = sp.panzer + '%'; $('stahl').style.background = sp.panzer < 35 ? '#ff5038' : '#ffb01f';
  const c = kx, n = 216, m = n / 2; c.clearRect(0, 0, n, n); c.save(); c.beginPath(); c.arc(m, m, m - 5, 0, 7); c.clip(); c.fillStyle = 'rgba(14,20,26,.74)'; c.fillRect(0, 0, n, n); const k = 1.35, oy = m + 34;
  const linie = (x, b, f) => { c.strokeStyle = f; c.lineWidth = b; c.beginPath(); for (let d = -50; d < 130; d += 10) { const v = U.uB.value.x * Math.max(0, d) ** 2 * 9; c.lineTo(m + (x - sp.x) * k + v, oy - d * k); } c.stroke(); };
  linie(0.2, 24 * k, 'rgba(200,208,214,.42)'); linie(-26, 17 * k, 'rgba(200,208,214,.25)'); const punkt = (o, f, r) => { const d = o.s - sp.s, v = U.uB.value.x * Math.max(0, d) ** 2 * 9; c.fillStyle = f; c.beginPath(); c.arc(m + (o.x - sp.x) * k + v, oy - d * k, r, 0, 7); c.fill(); };
  for (const o of verkehr) punkt(o, 'rgba(240,244,246,.75)', 3); for (const b of sperren) if (!b.durch) for (const t of b.teile) punkt(t, t.k === 'beton' ? '#ff5038' : '#ffb01f', 4.5); for (const k of kisten) punkt(k, k.k === 'mun' ? '#8fe04a' : '#ff7a5c', 6); for (const p of polizei) if (!p.fl) punkt(p, (U.uT.value * 2.1) % 1 > 0.5 ? '#ff3b2e' : '#3f7dff', 6.5);
  c.fillStyle = '#35e03a'; c.strokeStyle = '#0a2a0b'; c.lineWidth = 3; c.beginPath(); c.moveTo(m, oy - 20); c.lineTo(m + 14, oy + 14); c.lineTo(m, oy + 6); c.lineTo(m - 14, oy + 14); c.closePath(); c.fill(); c.stroke(); c.restore();
  c.strokeStyle = 'rgba(235,240,243,.65)'; c.lineWidth = 6; c.beginPath(); c.arc(m, m, m - 5, 0, 7); c.stroke(); c.fillStyle = '#e8edf0'; c.font = '700 22px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('N', m, 32);
}

/* ---------- Schleife mit selbst angepasster Auflösung ---------- */
let W = 0, H = 0, guete = +(q.get('g') || 0) || Math.min(devicePixelRatio || 1, klein ? 1.7 : 1.5), gleit = 16;
function groesse() { W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight; hoch = W / H < 1; const w = Math.round(W * guete), h = Math.round(H * guete); renderer.setPixelRatio(1); renderer.setSize(w, h, false); bild.groesse(w, h); cam.aspect = W / H; cam.fov = hoch ? 74 : 47; cam.updateProjectionMatrix(); }
let rT; for (const n of ['resize', 'orientationchange', 'fullscreenchange']) addEventListener(n, () => { if (!bild) return; groesse(); clearTimeout(rT); rT = setTimeout(groesse, 350); }); visualViewport?.addEventListener('resize', () => bild && groesse());
function zug(dt) {
  raupeZug(dt); verkehrZug(dt); polizeiZug(dt); sperrenZug(dt); mgZug(dt); heliZug(dt); zieleZug(dt); U.uT.value += dt; G.v = sp.v; rauch.zug(dt); funken.zug(dt); truem.zug(dt);
  if (Z.vorbei) { sp.aus += dt; if (!Z.sieg && R() < dt * 20) wolke(sp.x, 2.4, -1.5, 1, { r: 0.04, gr: 0.04, bl: 0.045, al: 0.7, w2: 5, d: 2 }); if (sp.aus > (Z.sieg ? 1.7 : 2.0) && $('ende').hidden) abrechnung(); }
}
function male(dt) { zeichneFahrzeuge(); kamera(dt); bild.zeichne(scene, cam); anzeige(dt); }
let verloren_ = false; cv.addEventListener('webglcontextlost', e => { e.preventDefault(); verloren_ = true; setTimeout(() => location.reload(), 300); });
// Hinter der Etappenwahl rollt die Raupe gemütlich weiter
function menueFahrt(dt) { sp.panzer = 100; Z.vorbei = false; sp.zx = Math.sin(U.uT.value * 0.25) * 2; raupeZug(dt); verkehrZug(dt); U.uT.value += dt; rauch.zug(dt); funken.zug(dt); truem.zug(dt); }
let alt = 0, zaehlB = 0; function schleife(t) {
  requestAnimationFrame(schleife); const roh = t - alt; alt = t; if (!sp || Z.pause || verloren_) return; const dt = Math.min(0.045, roh / 1000); if (Z.an) zug(dt); else menueFahrt(dt); male(dt);
  // läuft es zäh, sinkt die Auflösung in kleinen Schritten
  if (roh < 200) gleit += (roh - gleit) * 0.04; if (++zaehlB > 90) { zaehlB = 0; if (gleit > 22 && guete > 0.75) { guete = Math.max(0.75, guete * 0.87); groesse(); } else if (gleit > 27 && renderer.shadowMap.autoUpdate) renderer.shadowMap.autoUpdate = false; } if (!renderer.shadowMap.autoUpdate) renderer.shadowMap.needsUpdate = zaehlB % 2 === 0;
}
(async () => {
  try { await lade(); } catch (e) { console.error(e); $('ladetext').textContent = 'Das Spiel konnte nicht geladen werden. Bitte die Seite neu laden.'; return; }
  groesse(); neu(0); let n = LEVEL.findIndex((l, i) => !stand_.sterne[i]); menue(n < 0 ? LEVEL.length - 1 : n); $('hinweis').classList.remove('da'); $('laden').hidden = true;
  if (TEST) { window.T = { neu, LEVEL, menue, abrechnung, stand_, get sperren() { return sperren; }, get bomben() { return bomben; }, get kisten() { return kisten; }, sucheZiel, menueFahrt, zug, male, get sp() { return sp; }, get polizei() { return polizei; }, get verkehr() { return verkehr; }, renderer, scene, cam, bild, E, Z, raup, polV, THREE, U, groesse, neuPolizei }; window.fertig = 1; } else requestAnimationFrame(schleife);
})();
