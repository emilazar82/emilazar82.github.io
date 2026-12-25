// Hubschrauber, Straßensperren und Kisten auf der Fahrbahn. Eigene Modelle, vorn ist -z
import { THREE, Bau, maschinenMaterial, schattenRaster, mat } from './basis.js';

export function hubschrauber() {
  const b = new Bau(), S = (...a) => b.stoff(...a), D = 0x14171b, H = 0xe6e8ea;
  const ring = (r1, r2, y1, y2, z1, z2, qx, qy) => { const n = 16, v = [], ix = []; for (const [r, y, z] of [[r1, y1, z1], [r2, y2, z2]]) for (let i = 0; i < n; i++) { const a = i / n * 6.2832; v.push(Math.cos(a) * r * qx, y + Math.sin(a) * r * qy, z); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; ix.push(i, j, n + j, i, n + j, n + i); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  // Rumpf aus Ringen: Nase, Kabine, Motor, Ausleger
  const P = [[0.05, 0.75, -3.3], [0.5, 0.82, -3.05], [0.82, 0.95, -2.5], [1.02, 1.1, -1.7], [1.06, 1.18, -0.6], [1.0, 1.25, 0.5], [0.72, 1.42, 1.5], [0.4, 1.6, 2.4], [0.24, 1.75, 4.2], [0.17, 1.9, 6.2]];
  S(D, 0.28, 0.35, 0.12); for (let i = 0; i < P.length - 1; i++) b.dazu(ring(P[i][0], P[i + 1][0], P[i][1], P[i + 1][1], P[i][2], P[i + 1][2], 0.95, 1.05));
  S(0x070c11, 0.05, 0.5, 0); b.q(1.35, 0.72, 0.9, 0, 1.52, -2.35, -0.72, 0, 0, 0.14); b.qq(0.05, 0.62, 0.95, 0.96, 1.45, -1.35, 0, 0, 0.1); b.qq(0.05, 0.6, 0.95, 1.0, 1.5, -0.15, 0, 0, 0.1);
  S(H, 0.3, 0.2, 0.15); b.qq(0.03, 0.3, 3.4, 1.01, 0.98, -0.5); b.qq(0.03, 0.22, 2.2, 0.27, 1.72, 3.7);
  S(D, 0.35, 0.35, 0.2); b.q(0.95, 0.5, 2.1, 0, 2.3, 0.1, 0, 0, 0, 0.14); S(0x3a3d41, 0.4, 0.7, 0.5); b.qq(0.22, 0.22, 0.5, 0.36, 2.35, 1.25); b.zyl(0.09, 0.12, 0.62, 0, 2.8, -0.1); b.zyl(0.26, 0.26, 0.14, 0, 3.06, -0.1);
  S(D, 0.3, 0.35, 0.1); b.profil([[5.7, 1.8], [6.7, 3.3], [7.1, 3.3], [6.6, 1.7]], 0.1); b.q(2.1, 0.06, 0.42, 0, 1.92, 5.6); b.qq(0.06, 0.55, 0.45, 1.05, 1.98, 5.65);
  S(0x2c2f33, 0.45, 0.6, 0.3); for (const v of [1, -1]) { b.stab([v * 1.05, -0.12, -2.3], [v * 1.05, -0.12, 1.5], 0.05); b.stab([v * 1.05, -0.12, -2.3], [v * 1.05, 0.12, -2.75], 0.05); for (const z of [-1.5, 0.7]) b.stab([v * 0.55, 0.4, z], [v * 1.05, -0.12, z], 0.045); }
  S(0x111316, 0.4, 0.4, 0.2); b.zyl(0.17, 0.2, 0.3, 0.5, 0.05, -2.4, 0.5); S(0xffffff, 0.2, 0, 0, 4); b.zyl(0.15, 0.15, 0.03, 0.5, -0.1, -2.48, 0.5);
  S(0xff2a1a, 0.2, 0, 0, 2); b.q(0.14, 0.12, 0.14, 0, 3.36, 6.9); b.q(0.2, 0.1, 0.2, -0.3, -0.02, -0.4); S(0x1a4dff, 0.2, 0, 0, 3); b.q(0.2, 0.1, 0.2, 0.3, -0.02, -0.4);
  const g = b.fertig(), m = maschinenMaterial(schattenRaster(g, 0.16), { key: 'heli', env: 2.6 }), G = new THREE.Group(), k = new THREE.Mesh(g, m); k.castShadow = true; k.frustumCulled = false; G.add(k);
  // Rotoren: Blätter plus verwischte Scheibe
  const r = new Bau(); r.stoff(0x1a1b1d, 0.5, 0.2, 0.1); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; r.q(4.9, 0.04, 0.26, Math.cos(a) * 2.6, 0, -Math.sin(a) * 2.6, 0, a, 0, 0); } const rotor = new THREE.Mesh(r.fertig(), m); rotor.position.set(0, 3.16, -0.1); rotor.castShadow = true; rotor.frustumCulled = false;
  const sm = mat(new THREE.MeshBasicMaterial({ color: 0x20252b, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }), { key: 'scheibe', still: true }), scheibe = new THREE.Mesh(new THREE.CircleGeometry(5.05, 36).rotateX(-Math.PI / 2), sm); scheibe.position.copy(rotor.position); scheibe.frustumCulled = false;
  const h = new Bau(); h.stoff(0x1a1b1d, 0.5, 0.2, 0.1); for (let i = 0; i < 2; i++) h.q(0.04, 1.7, 0.13, 0, 0, 0, i * Math.PI / 2, 0, 0, 0); const heck = new THREE.Mesh(h.fertig(), m); heck.position.set(-0.16, 2.9, 6.75); heck.frustumCulled = false; G.add(rotor, scheibe, heck);
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#101418'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 82px Arial,sans-serif'; x.fillText('POLICE', 256, 52, 480); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  for (const v of [1, -1]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.28), mat(new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, roughness: 0.5 }), { still: true, key: 'helischrift' })); s.position.set(v * 1.03, 0.98, -0.5); s.rotation.y = v * Math.PI / 2; s.frustumCulled = false; G.add(s); }
  G.userData.dreh = dt => { rotor.rotation.y += dt * 34; heck.rotation.x += dt * 50; }; G.visible = false; return G;
}

/* Betonklotz und Absperrbake als Instanzen, dazu Kisten zum Einsammeln */
export class Sachen {
  constructor(scene) {
    const m = maschinenMaterial(null, { key: 'sache', dreck: 0x6a6056 }), mk = (g, n) => { const o = new THREE.InstancedMesh(g, m, n); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.count = 0; scene.add(o); return o; };
    const b = new Bau(); b.stoff(0xb9b4aa, 0.9, 0, 0.6); b.profil([[-0.75, 0], [-0.7, 0.18], [-0.32, 0.55], [-0.24, 1.35], [0.24, 1.35], [0.32, 0.55], [0.7, 0.18], [0.75, 0]], 3.3, 0, 0, 0, 0.03); for (let i = 0; i < 6; i++) { b.stoff(i % 2 ? 0xf0efe9 : 0xd02a18, 0.5, 0, 0.35); b.q(0.5, 0.36, 0.04, -1.3 + i * 0.52, 1.02, 0.31, -0.08, 0, 0, 0.01); } b.stoff(0xff9a10, 0.2, 0, 0, 5); b.qq(0.16, 0.2, 0.12, 1.4, 1.48, 0);
    const a = new Bau(); for (let i = 0; i < 8; i++) for (const y of [1.0, 0.6]) { a.stoff(i % 2 ? 0xf2f1ec : 0xd9551a, 0.5, 0, 0.3); a.q(0.4, 0.26, 0.05, -1.4 + i * 0.4, y, 0, 0, 0, 0, 0.01); } a.stoff(0x55585c, 0.5, 0.7, 0.4); a.qq(0.06, 1.2, 0.06, 1.2, 0.6, 0.04); a.qq(0.08, 0.06, 0.9, 1.2, 0.04, 0); a.stoff(0xff9a10, 0.2, 0, 0, 5); a.qq(0.14, 0.18, 0.1, 1.2, 1.26, 0);
    const kiste = (f, zeichen) => { const k = new Bau(); k.stoff(f, 0.5, 0.15, 0.4); k.q(1.5, 1.0, 1.1, 0, 0.5, 0, 0, 0, 0, 0.05); k.stoff(0x23262a, 0.5, 0.5, 0.4); k.qq(0.1, 1.06, 1.16, 0.55, 0.5, 0); k.stoff(0xffffff, 0.5, 0, 0.05, 4); zeichen(k); return k.fertig(); };
    const mun = kiste(0x47592c, k => { for (const x of [-0.24, 0, 0.24]) { k.q(0.13, 0.4, 0.04, x, 0.46, 0.57); k.q(0.13, 0.04, 0.5, x, 1.02, 0); } }), rep = kiste(0xb8321e, k => { k.q(0.62, 0.2, 0.04, 0, 0.5, 0.57); k.q(0.2, 0.62, 0.05, 0, 0.5, 0.57); k.q(0.62, 0.04, 0.2, 0, 1.02, 0); k.q(0.2, 0.05, 0.62, 0, 1.02, 0); });
    this.n = { beton: mk(b.fertig(), 12), bake: mk(a.fertig(), 14), mun: mk(mun, 4), rep: mk(rep, 4) }; this.M = new THREE.Matrix4(); this.V = new THREE.Vector3(); this.E = new THREE.Vector3();
  }
  beginn() { for (const k in this.n) this.n[k].count = 0; }
  zeig(k, x, y, z, q, gr = 1) { const o = this.n[k]; if (o.count >= o.instanceMatrix.count) return; o.setMatrixAt(o.count++, this.M.compose(this.V.set(x, y, z), q, this.E.setScalar(gr))); }
  ende() { for (const k in this.n) { this.n[k].visible = this.n[k].count > 0; this.n[k].instanceMatrix.needsUpdate = true; } }
}
