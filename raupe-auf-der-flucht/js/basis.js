// Gemeinsames: Zufall, Texturen, Materialien mit Kurvenbiegung, Baukasten für Maschinenteile
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../lib/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from '../lib/BufferGeometryUtils.js';
export { THREE, mergeGeometries, mergeVertices };

export function zufall(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Für alle Materialien gemeinsam: Kurve/Kuppe der Straße, gefahrene Strecke, Zeit
export const U = { uB: { value: new THREE.Vector2() }, uS: { value: 0 }, uT: { value: 0 }, uR: { value: null } };

// Kachelbares Rauschen: r grob, g mittel, b fein, a Flecken
export function rauschTextur(n = 256) {
  const r = zufall(7), d = new Uint8Array(n * n * 4);
  const okt = f => { const g = new Float32Array(f * f).map(() => r()); return (x, y) => { x = x / n * f; y = y / n * f; const i = Math.floor(x), j = Math.floor(y), s = t => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), G = (a, b) => g[(b % f) * f + (a % f)]; return (G(i, j) * (1 - u) + G(i + 1, j) * u) * (1 - v) + (G(i, j + 1) * (1 - u) + G(i + 1, j + 1) * u) * v; }; };
  const K = [[4, 8, 16, 32], [16, 32, 64, 128], [64, 128, 256], [6, 12, 48, 96]].map(a => a.map(okt));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) K.forEach((o, c) => { let s = 0, w = 0, a = 1; for (const f of o) { s += f(x, y) * a; w += a; a *= 0.55; } s = (s / w - 0.5) * 1.7 + 0.5; d[(y * n + x) * 4 + c] = Math.max(0, Math.min(255, s * 255)); });
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

const BIEGE = `
vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
if ( projectionMatrix[2][3] < -0.5 ) { float bd = max( -mvPosition.z - 14.0, 0.0 ); mvPosition.xy += uB * bd * bd; }
gl_Position = projectionMatrix * mvPosition;`;

/** Rüstet ein Material nach. o: { still: Bewegungsunschärfe aus, vk/v, fk/f, farbe, rau, nach, u, key } */
export function mat(m, o = {}) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.u || {});
    s.vertexShader = 'uniform vec2 uB; uniform float uS, uT;\n' + (o.vk || '') + '\n' + s.vertexShader.replace('#include <project_vertex>', BIEGE).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.v || ''));
    let f = 'uniform float uS, uT; uniform sampler2D uR;\n' + (o.fk || '') + '\n' + s.fragmentShader;
    if (o.farbe) f = f.replace('#include <color_fragment>', '#include <color_fragment>\n' + o.farbe);
    if (o.rau) f = f.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + o.rau);
    if (o.nach) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + o.nach);
    // Alpha trägt die Bewegungsunschärfe: 1 = Landschaft (zieht vorbei), 0 = fährt mit
    f = f.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n' + (m.transparent ? '' : `gl_FragColor.a = ${o.still ? '0.0' : o.schattenfest ? 'smoothstep( 0.0, 0.5, dot( reflectedLight.directDiffuse, vec3( 1.0 ) ) / ( dot( diffuseColor.rgb, vec3( 1.0 ) ) * 0.55 + 0.001 ) )' : '1.0'};`));
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => o.key || JSON.stringify([o.v, o.farbe, o.nach, o.rau, !!o.still]);
  return m;
}

/* ---------- Baukasten ---------- */
export class Bau {
  constructor() { this.t = []; this.st = { f: 0xffffff, r: 0.6, m: 0, w: 0.5, l: 0 }; this.M = new THREE.Matrix4(); }
  stoff(f, r = 0.6, m = 0, w = 0.5, l = 0) { this.st = { f, r, m, w, l }; return this; }
  dazu(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    if (g.index) g = g.toNonIndexed();
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z)); g.applyMatrix4(this.M);
    const n = g.attributes.position.count, c = new THREE.Color(this.st.f), C = new Float32Array(n * 3), A = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { C.set([c.r, c.g, c.b], i * 3); A.set([this.st.r, this.st.m, this.st.w, this.st.l], i * 4); }
    g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aM', new THREE.BufferAttribute(A, 4)); this.t.push(g); return this;
  }
  q(w, h, d, x, y, z, rx, ry, rz, b) { b = b ?? Math.min(0.04, Math.min(w, h, d) * 0.3); return this.dazu(b < 0.006 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 1, b), x, y, z, rx, ry, rz); }
  /** symmetrisch links und rechts */
  qq(w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, b) { this.q(w, h, d, x, y, z, rx, ry, rz, b); return this.q(w, h, d, -x, y, z, rx, -ry, -rz, b); }
  zyl(r1, r2, h, x, y, z, rx = 0, ry = 0, rz = 0, n = 14) { return this.dazu(new THREE.CylinderGeometry(r1, r2, h, n), x, y, z, rx, ry, rz); }
  /** Rundstab zwischen zwei Punkten */
  stab(a, b, r, n = 8) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); return this.dazu(g, ...A.add(B).multiplyScalar(0.5).toArray()); }
  /** Seitenprofil [[z,y],…] quer über die Breite w gezogen; warp verformt die Ecken */
  profil(p, w, x = 0, y = 0, z = 0, b = 0.03, warp) { const s = new THREE.Shape(p.map(a => new THREE.Vector2(a[0], a[1]))), g = new THREE.ExtrudeGeometry(s, { depth: w - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 1, steps: 1 }); g.translate(0, 0, -(w - 2 * b) / 2); g.rotateY(-Math.PI / 2); if (warp) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const v = warp(P.getX(i), P.getY(i), P.getZ(i)); P.setXYZ(i, ...v); } g.computeVertexNormals(); } return this.dazu(g, x, y, z); }
  fertig() { return mergeGeometries(this.t); }
}

/** Umgebungsverdeckung als 3D-Raster: dunkelt Fugen, Radkästen und Unterseiten weich ab */
export function schattenRaster(g, zelle = 0.13) {
  g.computeBoundingBox(); const b = g.boundingBox.clone().expandByScalar(zelle * 3), s = b.getSize(new THREE.Vector3()), nx = Math.ceil(s.x / zelle), ny = Math.ceil(s.y / zelle), nz = Math.ceil(s.z / zelle);
  let v = new Float32Array(nx * ny * nz); const P = g.attributes.position, a = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), e = new THREE.Vector3(), I = (x, y, z) => (z * ny + y) * nx + x;
  for (let i = 0; i < P.count; i += 3) { a.fromBufferAttribute(P, i); c.fromBufferAttribute(P, i + 1).sub(a); d.fromBufferAttribute(P, i + 2).sub(a); const n = Math.min(60, Math.ceil(Math.max(c.length(), d.length()) / (zelle * 0.8)));
    for (let u = 0; u <= n; u++) for (let w = 0; w <= n - u; w++) { e.copy(a).addScaledVector(c, u / n).addScaledVector(d, w / n).sub(b.min).divideScalar(zelle); v[I(e.x | 0, e.y | 0, e.z | 0)] = 1; } }
  for (let k = 0; k < 2; k++) for (const st of [1, nx, nx * ny]) { const w = v.slice(); for (let i = st; i < v.length - st; i++) w[i] = (v[i - st] + 2 * v[i] + v[i + st]) / 4; v = w; }
  const t = new THREE.Data3DTexture(Uint8Array.from(v, x => Math.min(255, x * 255)), nx, ny, nz); t.format = THREE.RedFormat; t.unpackAlignment = 1; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return { uV: { value: t }, uVo: { value: b.min }, uVs: { value: new THREE.Vector3(nx, ny, nz).multiplyScalar(zelle) } };
}

/** Material für Raupe und Panzerwagen: Farbe je Teil, Schmutz, Lackabrieb, Verdeckung, Blinklicht */
export function maschinenMaterial(raster, o = {}) {
  return mat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: o.env ?? 1 }), {
    still: true, key: 'masch' + (o.key || '') + !!raster, u: { ...(raster || {}), uDreck: { value: new THREE.Color(o.dreck ?? 0x6b553b) } },
    vk: 'attribute vec4 aM; varying vec4 vM; varying vec3 vO, vON;',
    v: `vM = aM; vO = position; vON = normal;
      #ifdef USE_INSTANCING
        vO = ( instanceMatrix * vec4( position, 1.0 ) ).xyz; vON = mat3( instanceMatrix ) * normal;
      #endif`,
    fk: `varying vec4 vM; varying vec3 vO, vON; uniform vec3 uDreck; ${raster ? 'uniform highp sampler3D uV; uniform vec3 uVo, uVs;' : ''}`,
    farbe: `vec3 an = abs( vON ); vec2 gp = an.y > 0.62 ? vO.xz : an.x > 0.62 ? vO.zy : vO.xy;
      vec4 gr = texture2D( uR, gp * 0.21 ), gf = texture2D( uR, gp * 0.83 + 0.3 );
      float verd = 1.0;
      ${raster ? `vec3 vn = normalize( vON ); float o1 = texture( uV, ( vO + vn * 0.17 - uVo ) / uVs ).r, o2 = texture( uV, ( vO + vn * 0.42 - uVo ) / uVs ).r;
      verd = clamp( 1.12 - o1 * 0.85 - o2 * 0.75, 0.16, 1.0 );` : ''}
      float w = vM.z, staub = clamp( ( gr.r - 0.42 ) * 1.6 + ( 1.0 - smoothstep( 0.2, 1.7, vO.y ) ) * 0.55 + ( 1.0 - verd ) * 0.5, 0.0, 1.0 ) * w;
      float laeufer = smoothstep( 0.55, 0.8, texture2D( uR, vec2( gp.x * 1.3, gp.y * 0.09 ) ).g ) * ( 1.0 - an.y ) * w * 0.35;
      float ab = smoothstep( 0.70, 0.76, gf.g * 0.6 + gr.b * 0.25 + gr.a * 0.2 ) * w;
      diffuseColor.rgb *= 0.86 + 0.28 * gr.a;
      diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.10, 0.075, 0.055 ), ab * 0.8 + laeufer );
      diffuseColor.rgb = mix( diffuseColor.rgb, uDreck * ( 0.6 + 0.6 * gf.b ), staub * 0.55 );
      diffuseColor.rgb *= mix( 1.0, verd, 0.85 );`,
    rau: 'roughnessFactor = clamp( vM.x + staub * 0.35 + ( gf.b - 0.5 ) * 0.18, 0.08, 1.0 ); metalnessFactor = mix( vM.y, 0.55, ab * 0.6 ) * ( 1.0 - staub * 0.7 );',
    // Leuchten: 1 Rücklicht, 2 rot blinkend, 3 blau blinkend, 4 Scheinwerfer, 5 gelbes Rundumlicht
    nach: `float L = floor( vM.w + 0.5 ), b1 = step( 0.5, fract( uT * 2.1 ) ) * step( 0.4, fract( uT * 10.5 ) ), b2 = step( 0.5, fract( uT * 2.1 + 0.5 ) ) * step( 0.4, fract( uT * 10.5 ) );
      if ( L == 1.0 ) totalEmissiveRadiance += vec3( 2.2, 0.06, 0.03 );
      if ( L == 2.0 ) totalEmissiveRadiance += vec3( 9.0, 0.25, 0.12 ) * ( 0.12 + b1 );
      if ( L == 3.0 ) totalEmissiveRadiance += vec3( 0.15, 1.1, 10.0 ) * ( 0.12 + b2 );
      if ( L == 4.0 ) totalEmissiveRadiance += vec3( 1.6, 1.5, 1.3 );
      if ( L == 5.0 ) totalEmissiveRadiance += vec3( 5.0, 2.0, 0.1 ) * ( 0.2 + 0.8 * smoothstep( 0.2, 1.0, sin( uT * 9.0 ) ) );`,
  });
}
export const holz = 0;
