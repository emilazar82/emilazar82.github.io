// Eigene Modelle: Planierraupe und gepanzerter Polizeiwagen. Vorn ist -z, Maße in Metern.
import { THREE, Bau, schattenRaster, maschinenMaterial, mat, mergeVertices, mergeGeometries } from './basis.js';

const GELB = 0xd98a12, GELB2 = 0xc77a0c, STAHL = 0x4a4643, DUNKEL = 0x17181a, GLAS = 0x0a1116;

/* Kettenlinie: konvexe Hülle um Leitrad, Triebrad und Laufrollen, gleichmäßig geteilt */
const LEIT = { z: -2.25, y: 0.62, r: 0.5 }, TRIEB = { z: 2.05, y: 0.70, r: 0.57 };
function kettenlinie(n) {
  const p = []; for (const c of [LEIT, TRIEB, { z: -1.6, y: 0.3, r: 0.2 }, { z: 1.4, y: 0.3, r: 0.2 }]) for (let a = 0; a < 48; a++) p.push([c.z + Math.cos(a / 24 * Math.PI) * c.r, c.y + Math.sin(a / 24 * Math.PI) * c.r]);
  p.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const kr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), halb = l => { const h = []; for (const q of l) { while (h.length > 1 && kr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  const H = [...halb(p), ...halb([...p].reverse())]; H.push(H[0]); const L = [0]; for (let i = 1; i < H.length; i++) L.push(L[i - 1] + Math.hypot(H[i][0] - H[i - 1][0], H[i][1] - H[i - 1][1]));
  const G = L[L.length - 1]; return { G, bei(s) { s = ((s % G) + G) % G; let i = 1; while (L[i] < s) i++; const f = (s - L[i - 1]) / (L[i] - L[i - 1]); const a = H[i - 1], b = H[i]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }, n };
}

export function raupe() {
  const b = new Bau(), S = (...a) => b.stoff(...a);
  // Laufwerk
  S(STAHL, 0.6, 0.7, 0.9); b.qq(0.3, 0.42, 3.5, 1.42, 0.62, -0.1); b.qq(0.42, 0.12, 2.6, 1.42, 0.9, -0.1);
  for (const v of [1, -1]) { for (let i = 0; i < 7; i++) { b.zyl(0.2, 0.2, 0.46, v * 1.42, 0.31, -1.6 + i * 0.5, 0, 0, Math.PI / 2, 12); b.zyl(0.09, 0.09, 0.54, v * 1.42, 0.31, -1.6 + i * 0.5, 0, 0, Math.PI / 2, 8); }
    b.zyl(0.44, 0.44, 0.3, v * 1.42, LEIT.y, LEIT.z, 0, 0, Math.PI / 2, 20); b.zyl(0.18, 0.18, 0.62, v * 1.42, LEIT.y, LEIT.z, 0, 0, Math.PI / 2, 12); b.zyl(0.42, 0.42, 0.36, v * 1.42, TRIEB.y, TRIEB.z, 0, 0, Math.PI / 2, 20);
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; b.q(0.2, 0.13, 0.12, v * 1.42, TRIEB.y + Math.sin(a) * 0.46, TRIEB.z + Math.cos(a) * 0.46, -a, 0, 0, 0.02); }
    S(GELB2, 0.5, 0.1, 0.8); b.zyl(0.26, 0.3, 0.2, v * 1.72, TRIEB.y, TRIEB.z, 0, 0, Math.PI / 2 * -v, 16); S(STAHL, 0.6, 0.7, 0.9); }
  // Rahmen, Getriebe
  S(DUNKEL, 0.7, 0.3, 0.9); b.q(1.9, 0.6, 4.6, 0, 0.85, -0.1);
  // Kotflügel und Tritte
  S(GELB, 0.45, 0.05, 0.75); b.qq(0.86, 0.07, 2.3, 1.36, 1.42, 0.55); b.qq(0.07, 0.28, 2.3, 1.76, 1.3, 0.55); b.qq(0.5, 0.42, 1.0, 1.28, 1.64, 0.95); b.qq(0.42, 0.34, 0.8, 1.26, 1.6, -0.12);
  S(0x2a2a2b, 0.85, 0.3, 0.5); for (let i = 0; i < 6; i++) b.qq(0.7, 0.012, 0.05, 1.36, 1.462, -0.35 + i * 0.13, 0, 0, 0, 0);
  // Motorhaube
  S(GELB, 0.42, 0.05, 0.7); b.profil([[-2.75, 1.0], [-2.75, 2.05], [-2.6, 2.18], [-0.35, 2.42], [-0.35, 1.0]], 1.32, 0, 0, 0, 0.05);
  b.qq(0.06, 0.6, 1.5, 0.68, 1.62, -1.55); b.q(0.9, 0.05, 1.7, 0, 2.33, -1.5, 0.105);
  S(DUNKEL, 0.8, 0.2, 0.4); for (let i = 0; i < 9; i++) b.qq(0.02, 0.44, 0.09, 0.715, 1.62, -2.15 + i * 0.15, 0, 0.35, 0, 0);
  for (let i = 0; i < 8; i++) b.q(0.62, 0.025, 0.06, 0, 2.31 + (i * 0.13) * 0.105, -2.05 + i * 0.13, 0.4, 0, 0, 0);
  b.q(1.1, 0.95, 0.05, 0, 1.55, -2.77); S(0x3a3a3a, 0.5, 0.6, 0.5); for (let i = 0; i < 11; i++) b.q(1.04, 0.03, 0.07, 0, 1.14 + i * 0.082, -2.81, 0.5, 0, 0, 0);
  // Auspuff und Luftfilter
  S(0x2b2725, 0.55, 0.75, 0.9); b.zyl(0.105, 0.105, 1.15, -0.42, 2.9, -0.95); b.zyl(0.15, 0.15, 0.55, -0.42, 2.72, -0.95); b.zyl(0.115, 0.1, 0.24, -0.42, 3.55, -0.89, 0.45); S(0x050505, 1, 0, 0); b.zyl(0.09, 0.09, 0.02, -0.42, 3.66, -0.84, 0.45);
  S(0x1b1c1e, 0.5, 0.2, 0.5); b.zyl(0.09, 0.09, 0.6, 0.42, 2.65, -1.0); b.zyl(0.2, 0.17, 0.26, 0.42, 3.02, -1.0, 0, 0, 0, 18); b.zyl(0.1, 0.2, 0.06, 0.42, 3.18, -1.0, 0, 0, 0, 18);
  // Kabine: Glas, Säulen, Dach
  S(GELB, 0.42, 0.05, 0.65); b.q(1.72, 0.95, 1.6, 0, 1.75, 0.5, 0, 0, 0, 0.06);
  S(GLAS, 0.07, 0.35, 0.12); b.profil([[-0.32, 2.2], [-0.12, 3.42], [1.22, 3.42], [1.27, 2.2]], 1.5, 0, 0, 0, 0.02);
  S(GELB, 0.45, 0.05, 0.6);
  for (const v of [1, -1]) { b.stab([v * 0.76, 2.15, -0.33], [v * 0.7, 3.45, -0.12], 0.06, 6); b.q(0.13, 1.32, 0.15, v * 0.74, 2.8, 1.22, 0, 0, 0, 0.03); b.q(0.1, 1.3, 0.09, v * 0.75, 2.8, 0.5, 0, 0, 0, 0.02); }
  b.q(1.62, 0.1, 0.12, 0, 2.24, 1.26); b.q(1.5, 0.1, 0.1, 0, 2.24, -0.33);
  b.q(1.95, 0.15, 1.95, 0, 3.5, 0.5, 0, 0, 0, 0.055); b.q(1.5, 0.12, 1.2, 0, 3.62, 0.55, 0, 0, 0, 0.05);
  S(0x24262a, 0.6, 0.2, 0.6); b.q(0.95, 0.2, 0.62, 0, 3.76, 0.75, 0, 0, 0, 0.05); for (let i = 0; i < 6; i++) b.q(0.8, 0.02, 0.05, 0, 3.87, 0.52 + i * 0.09, 0, 0, 0, 0);
  // Arbeitsscheinwerfer hinten und vorn, Rundumlicht
  for (const x of [0.78, 0.52]) { S(DUNKEL, 0.5, 0.3, 0.3); b.qq(0.2, 0.16, 0.12, x, 3.68, 1.44); b.qq(0.2, 0.16, 0.12, x, 3.68, -0.42); S(0xf3efe2, 0.2, 0, 0, 4); b.qq(0.15, 0.11, 0.02, x, 3.68, 1.51); b.qq(0.15, 0.11, 0.02, x, 3.68, -0.49); }
  S(DUNKEL, 0.5, 0.2, 0.2); b.zyl(0.09, 0.1, 0.05, -0.72, 3.6, 0.1); S(0xff9a10, 0.2, 0, 0, 5); b.zyl(0.065, 0.08, 0.17, -0.72, 3.7, 0.1);
  // Heck: Tank mit großem Kühlgitter
  S(GELB, 0.42, 0.05, 0.75); b.profil([[1.3, 1.0], [1.3, 2.32], [1.95, 2.24], [2.28, 1.98], [2.32, 1.0]], 1.74, 0, 0, 0, 0.06);
  S(0x101113, 0.8, 0.2, 0.4); b.q(1.14, 0.86, 0.06, 0, 1.52, 2.325); S(0x55514c, 0.45, 0.65, 0.7); for (let i = 0; i < 12; i++) b.q(1.08, 0.026, 0.09, 0, 1.15 + i * 0.067, 2.37, -0.5, 0, 0, 0); for (const x of [-0.27, 0, 0.27]) b.q(0.03, 0.82, 0.05, x, 1.52, 2.4, 0, 0, 0, 0);
  S(GELB2, 0.45, 0.05, 0.8); b.q(1.24, 0.07, 0.12, 0, 1.98, 2.36); b.q(1.24, 0.07, 0.12, 0, 1.06, 2.36); b.qq(0.07, 0.98, 0.12, 0.6, 1.52, 2.36);
  S(0x1b1b1c, 0.4, 0.6, 0.5); b.zyl(0.13, 0.13, 0.1, 0.45, 2.33, 1.65); b.qq(0.1, 0.06, 0.03, 0.72, 1.75, 2.34);
  S(0x8a0d08, 0.25, 0, 0.1, 1); b.qq(0.12, 0.2, 0.04, 0.755, 1.35, 2.35); S(0xc9c4b8, 0.3, 0, 0.2); b.qq(0.12, 0.09, 0.04, 0.755, 1.18, 2.35);
  // Geländer und Leiter
  S(0x16171a, 0.5, 0.4, 0.5); for (const v of [1, -1]) { b.stab([v * 0.86, 2.2, 1.45], [v * 0.86, 2.72, 1.5], 0.022, 6); b.stab([v * 0.86, 2.72, 1.5], [v * 0.86, 2.66, 2.05], 0.022, 6); b.stab([v * 0.86, 2.66, 2.05], [v * 0.84, 1.95, 2.24], 0.022, 6); for (const y of [0.95, 1.2]) b.q(0.32, 0.04, 0.1, v * 1.98, y, 0.5, 0, 0, 0, 0.01); b.q(0.03, 0.55, 0.05, v * 1.84, 1.12, 0.5, 0, 0, 0, 0.01); b.stab([v * 0.98, 2.0, -0.28], [v * 0.98, 3.1, -0.2], 0.02, 6); b.q(0.05, 0.3, 0.2, v * 1.16, 3.0, -0.22, 0, 0.3 * v, 0, 0.02); }
  // Aufreißer
  S(GELB2, 0.5, 0.05, 0.9); b.q(2.1, 0.34, 0.34, 0, 0.98, 3.12, 0, 0, 0, 0.05); b.qq(0.16, 0.26, 0.95, 0.72, 0.8, 2.65, 0.1); b.qq(0.14, 0.2, 0.85, 0.42, 1.24, 2.68, 0.25); b.q(0.42, 0.52, 0.42, 0, 0.98, 3.18, 0, 0, 0, 0.05);
  S(0xb9b7b2, 0.18, 0.95, 0.15); b.stab([0.6, 1.62, 2.4], [0.6, 1.1, 3.05], 0.04); b.stab([-0.6, 1.62, 2.4], [-0.6, 1.1, 3.05], 0.04); S(0x232323, 0.5, 0.4, 0.5); b.stab([0.6, 1.72, 2.28], [0.6, 1.38, 2.7], 0.075, 10); b.stab([-0.6, 1.72, 2.28], [-0.6, 1.38, 2.7], 0.075, 10);
  S(STAHL, 0.5, 0.8, 0.7); b.q(0.13, 0.7, 0.28, 0, 0.9, 3.3, 0.12); b.q(0.11, 0.2, 0.34, 0, 0.55, 3.24, 0.5);
  // Schubarme und Hydraulik
  S(GELB2, 0.48, 0.05, 0.85); b.qq(0.24, 0.34, 3.6, 2.02, 0.58, -1.75); b.qq(0.34, 0.42, 0.4, 1.96, 0.62, 0.05); b.qq(0.18, 0.2, 1.1, 1.75, 1.05, -3.1, 0.5);
  S(0x232323, 0.5, 0.4, 0.5); for (const v of [1, -1]) { b.stab([v * 0.82, 2.0, -2.3], [v * 0.9, 1.62, -2.95], 0.1, 12); S(0xc4c2bd, 0.15, 0.95, 0.1); b.stab([v * 0.9, 1.62, -2.95], [v * 1.02, 1.05, -3.7], 0.055, 10); S(0x232323, 0.5, 0.4, 0.5); }
  // Schaufel: gewölbtes Schild, Verstärkung hinten, Schneide
  const bogen = (d, k) => { const p = []; for (let i = 0; i <= 8; i++) { const a = -0.75 + i / 8 * 1.5; p.push([-2.72 - Math.cos(a) * (1.5 + d), 1.2 + Math.sin(a) * (1.36 + k)]); } return p; };
  S(GELB, 0.45, 0.1, 0.95); b.profil([...bogen(0, 0), ...bogen(0.09, 0).reverse()], 4.5, 0, 0, 0, 0.012);
  b.qq(0.08, 1.75, 0.5, 2.24, 1.14, -4.0, 0, 0, 0, 0.02); b.q(4.45, 0.16, 0.24, 0, 2.08, -3.76); b.q(4.45, 0.2, 0.26, 0, 0.56, -3.8); b.q(4.4, 0.1, 0.16, 0, 1.3, -4.08); for (const x of [0.5, 1.1, 1.7]) b.qq(0.09, 1.5, 0.22, x, 1.3, -3.98, 0, 0, 0, 0.02);
  S(0x8d8880, 0.32, 0.9, 0.5); b.q(4.6, 0.3, 0.07, 0, 0.24, -3.86, 0.55); b.qq(0.34, 0.42, 0.08, 2.18, 0.28, -3.88, 0.5);
  const g = b.fertig();
  // Kettenglied
  const k = new Bau(); k.stoff(0x57504a, 0.48, 0.8, 0.85); k.q(0.78, 0.05, 0.225, 0, 0.02, 0, 0, 0, 0, 0.012); k.q(0.78, 0.085, 0.035, 0, 0.075, 0.07, 0, 0, 0, 0.012); k.stoff(0x2f2b28, 0.6, 0.7, 0.9); k.qq(0.07, 0.1, 0.23, 0.12, -0.05, 0, 0, 0, 0, 0); k.stoff(0x8a847c, 0.35, 0.9, 0.4); for (const x of [0.22, 0.3]) k.qq(0.035, 0.02, 0.035, x, 0.05, -0.03, 0, 0, 0, 0);
  const kg = k.fertig(), linie = kettenlinie(46), kette = new THREE.InstancedMesh(kg, null, linie.n * 2);
  // Raster aus Rumpf und stehender Kette
  const stand = [g], M = new THREE.Matrix4(), setze = s => { for (let i = 0; i < linie.n; i++) { const a = linie.bei(s + i * linie.G / linie.n), c = linie.bei(s + i * linie.G / linie.n + 0.02), w = Math.atan2(c[1] - a[1], c[0] - a[0]); M.makeRotationX(Math.PI - w); for (const v of [0, 1]) { M.setPosition(v ? 1.42 : -1.42, a[1], a[0]); kette.setMatrixAt(i * 2 + v, M); } } kette.instanceMatrix.needsUpdate = true; };
  setze(0); for (let i = 0; i < linie.n * 2; i++) { kette.getMatrixAt(i, M); stand.push(kg.clone().applyMatrix4(M)); }
  const raster = schattenRaster(mergeGeometries(stand)), m = maschinenMaterial(raster); Object.assign(m, { stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp }); kette.material = m; kette.frustumCulled = false;
  const G = new THREE.Group(), rumpf = new THREE.Mesh(g, m); rumpf.castShadow = kette.castShadow = true; rumpf.receiveShadow = kette.receiveShadow = true; rumpf.frustumCulled = false; G.add(rumpf, kette);
  // Beschriftung am Heck
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#141414'; for (let i = -2; i < 12; i++) { x.beginPath(); x.moveTo(i * 56, 128); x.lineTo(i * 56 + 28, 128); x.lineTo(i * 56 + 92, 0); x.lineTo(i * 56 + 64, 0); x.fill(); } x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 500; i++) { x.globalAlpha = Math.random() * 0.7; x.fillRect(Math.random() * 512, Math.random() * 128, Math.random() * 7, Math.random() * 4); }
  const ct = new THREE.CanvasTexture(c); ct.colorSpace = THREE.SRGBColorSpace; ct.anisotropy = 4;
  const schild = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.24), mat(new THREE.MeshStandardMaterial({ map: ct, alphaTest: 0.5, roughness: 0.6 }), { still: true, key: 'schild' })); schild.position.set(0, 0.98, 3.297); G.add(schild);
  // Leuchtrand: aufgeblähte Rückseiten
  const rand = [], glatt = o => { const h = o.clone(); for (const a of Object.keys(h.attributes)) if (a !== 'position') h.deleteAttribute(a); const w = mergeVertices(h, 0.002); w.computeVertexNormals(); return w; };
  const hg = glatt(g), hk = glatt(kg), uG = { uGl: { value: 1 } };
  for (const [d, st] of [[0.03, 0.8], [0.10, 0.10]]) {
    const hm = mat(new THREE.MeshBasicMaterial({ stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, color: 0xffffff, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.ZeroFactor }), { key: 'rand' + d, u: uG, v: `transformed += normalize( normal ) * ${d};`, vk: '', fk: 'uniform float uGl;', farbe: `diffuseColor = vec4( vec3( 0.05, 0.42, 2.3 ) * uGl, ${st.toFixed(2)} );` });
    const a = new THREE.Mesh(hg, hm), e = new THREE.InstancedMesh(hk, hm, linie.n * 2); e.instanceMatrix = kette.instanceMatrix; for (const q of [a, e]) { q.frustumCulled = false; q.renderOrder = 5; G.add(q); rand.push(q); }
  }
  G.userData = { setze, umfang: linie.G, glanz: uG.uGl, rand, rumpf };
  return G;
}

export function panzerwagen() {
  const b = new Bau(), S = (...a) => b.stoff(...a), SW = 0x15171a, SW2 = 0x1d2024;
  const eng = (x, y, z) => [x * (1 - Math.max(0, y - 1.55) * 0.13), y, z];
  S(0x0d0e10, 0.8, 0.3, 0.6); b.q(1.7, 0.4, 5.9, 0, 0.72, 0);
  // Aufbau: Motorhaube, Kabine, Mannschaftsraum
  S(SW, 0.36, 0.25, 0.3); b.profil([[-3.05, 0.8], [-3.1, 1.45], [-2.95, 1.62], [-1.75, 1.78], [-1.2, 2.55], [-1.0, 2.62], [2.75, 2.62], [2.92, 2.5], [3.05, 1.5], [3.0, 0.8]], 2.34, 0, 0, 0, 0.05, eng);
  // Kotflügel
  S(SW2, 0.55, 0.15, 0.6); for (const z of [-2.0, 1.95]) { b.qq(0.34, 0.1, 1.45, 1.22, 1.4, z); b.qq(0.34, 0.5, 0.1, 1.22, 1.2, z - 0.74, -0.45); b.qq(0.34, 0.5, 0.1, 1.22, 1.2, z + 0.74, 0.45); }
  b.qq(0.36, 0.08, 2.2, 1.24, 0.72, 0); b.qq(0.05, 0.42, 2.3, 1.18, 0.98, 0);
  S(0x030303, 1, 0, 0); for (const z of [-2.0, 1.95]) b.qq(0.5, 0.95, 1.2, 0.98, 0.85, z);
  // Heck: Doppeltür, Scharniere, Griffe, Fenster
  S(SW2, 0.36, 0.25, 0.35); b.qq(0.98, 1.5, 0.05, 0.5, 1.72, 3.0, 0.055 * -1 * 0 + 0.09); S(0x040404, 1, 0, 0); b.q(0.025, 1.5, 0.07, 0, 1.72, 3.005, 0.09, 0, 0, 0);
  S(0x2e3136, 0.4, 0.6, 0.5); for (const y of [1.2, 1.75, 2.25]) b.qq(0.16, 0.07, 0.06, 0.98, y, 3.07 - (y - 1) * 0.09, 0.09); b.qq(0.05, 0.36, 0.06, 0.12, 1.5, 3.07, 0.09); S(GLAS, 0.08, 0.4, 0.1); b.qq(0.5, 0.26, 0.03, 0.5, 2.24, 2.995, 0.09);
  // Stoßstange, Trittstufe, Abschleppösen
  S(0x202226, 0.6, 0.35, 0.7); b.q(2.44, 0.36, 0.3, 0, 0.78, 3.14, 0, 0, 0, 0.05); b.q(1.1, 0.06, 0.26, 0, 0.93, 3.32); b.q(2.5, 0.42, 0.3, 0, 0.82, -3.2, 0, 0, 0, 0.06); S(0x77736c, 0.4, 0.8, 0.5); for (const x of [-0.78, 0.78]) b.dazu(new THREE.TorusGeometry(0.1, 0.028, 6, 14), x, 0.76, 3.32); b.q(0.34, 0.1, 0.1, 0, 0.72, 3.32);
  // Frontschutz, Kühler, Scheiben
  S(0x26282c, 0.5, 0.5, 0.5); for (let i = 0; i < 5; i++) b.q(1.5, 0.04, 0.05, 0, 1.0 + i * 0.1, -3.13, 0, 0, 0, 0); for (const x of [0.35, 0.95]) b.qq(0.07, 0.95, 0.08, x, 1.1, -3.38); b.q(2.1, 0.08, 0.08, 0, 1.55, -3.38);
  S(GLAS, 0.07, 0.4, 0.05); b.q(1.9, 0.78, 0.04, 0, 2.17, -1.53, -0.62); for (const v of [1, -1]) for (const [z, l] of [[-0.75, 0.75], [0.35, 0.7], [1.35, 0.7]]) b.q(0.04, 0.42, l, v * 1.125, 2.12, z, 0, 0, v * 0.15);
  S(SW2, 0.4, 0.25, 0.3); b.q(0.08, 0.86, 0.07, 0, 2.17, -1.55, -0.62);
  // Dach: Luke mit Turm, Reling, Kisten, Antennen
  S(SW2, 0.55, 0.2, 0.4); b.q(1.7, 0.06, 3.2, 0, 2.66, 0.85); b.zyl(0.42, 0.46, 0.14, 0, 2.75, 0.5, 0, 0, 0, 18); b.q(0.62, 0.34, 0.06, 0, 2.97, 0.12); b.qq(0.06, 0.34, 0.6, 0.33, 2.97, 0.42); b.q(0.7, 0.22, 0.5, 0, 2.8, 1.9, 0, 0, 0, 0.04); b.qq(0.3, 0.16, 0.7, 0.62, 2.77, 1.3);
  S(0x2a2c30, 0.5, 0.5, 0.4); for (const v of [1, -1]) { b.stab([v * 0.93, 2.78, -0.7], [v * 0.93, 2.78, 2.5], 0.022, 6); for (const z of [-0.7, 0.4, 1.5, 2.5]) b.stab([v * 0.93, 2.6, z], [v * 0.93, 2.78, z], 0.018, 5); b.q(0.09, 0.4, 0.24, v * 1.4, 1.95, -1.35, 0, 0, 0, 0.03); b.stab([v * 1.1, 1.85, -1.3], [v * 1.38, 1.9, -1.35], 0.025, 5); }
  b.stab([0.85, 2.6, 2.55], [0.88, 4.1, 2.75], 0.011, 5); b.stab([-0.8, 2.6, 2.3], [-0.8, 3.7, 2.45], 0.011, 5);
  // Lichtbalken und Leuchten
  S(DUNKEL, 0.4, 0.3, 0.2); b.q(1.66, 0.08, 0.34, 0, 2.7, -0.75); S(0xff2a1a, 0.15, 0, 0, 2); b.q(0.72, 0.15, 0.27, -0.42, 2.81, -0.75, 0, 0, 0, 0.04); S(0x1a4dff, 0.15, 0, 0, 3); b.q(0.72, 0.15, 0.27, 0.42, 2.81, -0.75, 0, 0, 0, 0.04);
  S(0xff2a1a, 0.2, 0, 0, 2); b.q(0.22, 0.09, 0.05, -0.93, 2.5, 2.98); S(0x1a4dff, 0.2, 0, 0, 3); b.q(0.22, 0.09, 0.05, 0.93, 2.5, 2.98); S(0x9a0d08, 0.25, 0, 0, 1); b.qq(0.2, 0.12, 0.05, 1.0, 1.12, 3.08); S(0xff2a1a, 0.2, 0, 0, 2); b.q(0.14, 0.08, 0.04, -0.72, 1.12, 3.08); S(0x1a4dff, 0.2, 0, 0, 3); b.q(0.14, 0.08, 0.04, 0.72, 1.12, 3.08);
  S(0xf6f1e4, 0.2, 0, 0, 4); b.qq(0.3, 0.2, 0.06, 0.92, 1.3, -3.09);
  const g = b.fertig(), R = schattenRaster(g, 0.12), G = new THREE.Group(), k = new THREE.Mesh(g, maschinenMaterial(R, { key: 'pz', dreck: 0x4c443a, env: 1.25 })); k.castShadow = k.receiveShadow = true; k.frustumCulled = false; G.add(k);
  // Räder
  const r = new Bau(); r.stoff(0x121212, 0.9, 0, 0.8); const p = [[0.3, -0.17], [0.47, -0.17], [0.525, -0.12], [0.535, 0], [0.525, 0.12], [0.47, 0.17], [0.3, 0.17]].map(a => new THREE.Vector2(...a)); r.dazu(new THREE.LatheGeometry(p, 26), 0, 0, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; for (const v of [0.09, -0.09]) r.q(0.14, 0.04, 0.05, v, Math.cos(a + v) * 0.535, Math.sin(a + v) * 0.535, a + v, 0, v * 3, 0); }
  r.stoff(0x2b2d30, 0.45, 0.6, 0.6); r.zyl(0.32, 0.32, 0.2, 0, 0, 0, 0, 0, Math.PI / 2, 20); r.zyl(0.14, 0.16, 0.36, 0, 0, 0, 0, 0, Math.PI / 2, 12); r.stoff(0x8b8882, 0.35, 0.9, 0.3); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; r.zyl(0.022, 0.022, 0.24, 0, Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0, 0, Math.PI / 2, 6); }
  const rg = r.fertig(), rm = maschinenMaterial(null, { key: 'rad' }), rd = new THREE.InstancedMesh(rg, rm, 4); rd.castShadow = rd.receiveShadow = true; rd.frustumCulled = false; G.add(rd);
  // Schrift
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#f2f3f4'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 104px "Arial Black",Impact,Arial,sans-serif'; x.fillText('POLICE', 256, 70, 490);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const tm = mat(new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }), { still: true, key: 'schrift' });
  const q = []; for (const [w, h, px, py, pz, ry, rx, rz] of [[1.5, 0.36, 0, 1.78, 3.06, 0, -0.09, 0], [1.9, 0.46, 1.215, 1.5, 0.05, Math.PI / 2, 0, 0], [1.9, 0.46, -1.215, 1.5, 0.05, -Math.PI / 2, 0, 0]]) { const e = new THREE.PlaneGeometry(w, h); e.rotateX(rx); e.rotateY(ry); e.translate(px, py, pz); q.push(e); }
  const s = new THREE.Mesh(mergeGeometries(q), tm); s.frustumCulled = false; G.add(s);
  const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), eins = new THREE.Vector3(1, 1, 1);
  G.userData.raeder = (o, phase, lenk) => { let i = 0; for (const z of [-2.0, 1.95]) for (const v of [1, -1]) { E.set(-phase, z < 0 ? lenk : 0, 0, 'YXZ'); o.setMatrixAt(i++, M.compose(V.set(v * 1.08, 0.53, z), Q.setFromEuler(E), eins)); } o.instanceMatrix.needsUpdate = true; };
  G.userData.raeder(rd, 0, 0);
  return G;
}
