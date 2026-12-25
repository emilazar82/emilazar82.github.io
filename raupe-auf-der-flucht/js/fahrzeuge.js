// Verkehr: elf Automodelle in zwei Detailstufen, je Modell ein Zeichenaufruf
import { THREE, mat } from './basis.js';
export const LACK = [0xe9e9e6, 0xe9e9e6, 0xb9bdc0, 0x8d9296, 0x4b5055, 0x17191c, 0x17191c, 0x7a1712, 0x1c2f4f, 0x34506e, 0xa8987c, 0x3b4a3c, 0x5b2a22].map(c => new THREE.Color(c));
const by = s => { const r = atob(s), u = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) u[i] = r.charCodeAt(i); return u.buffer; };
export async function ladeAutos(scene, fortschritt) {
  const a = await fetch('autos.json'), gr = 4993112, le = a.body.getReader(), T = []; let n = 0; for (;;) { const { done, value } = await le.read(); if (done) break; T.push(value); n += value.length; fortschritt(Math.min(1, n / gr)); }
  const d = JSON.parse(await new Blob(T).text()), map = await new THREE.TextureLoader().loadAsync('tex/autos.jpg'); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const m = mat(new THREE.MeshStandardMaterial({ map, roughness: 1, metalness: 1, envMapIntensity: 1.15 }), { still: true, key: 'auto',
    vk: `attribute vec4 aC; attribute vec3 aR; attribute vec2 aI; varying vec4 vC; varying float vDa; varying vec3 vO; varying float vRad;
      vec3 beule( vec3 p ) { return vec3( sin( p.y * 17.0 + p.z * 13.0 ), sin( p.x * 13.0 + p.z * 15.0 ), sin( p.x * 15.0 + p.y * 11.0 ) ) * 0.013 + vec3( -p.x * 0.10 * smoothstep( 0.25, 0.5, abs( p.x ) ), -smoothstep( 0.12, 0.3, p.y ) * ( 0.055 + 0.03 * sin( p.x * 9.0 + p.z * 6.0 ) ), sin( p.x * 6.0 ) * 0.018 ); }`,
    v: `vC = aC; vDa = aI.y; vO = position; vRad = aR.z;
      if ( aR.z > 0.5 ) { vec2 q = transformed.xy - aR.xy; float c = cos( aI.x ), s = sin( aI.x ); transformed.xy = aR.xy + vec2( c * q.x + s * q.y, c * q.y - s * q.x ); } else transformed += beule( position ) * aI.y;`,
    fk: 'varying vec4 vC; varying float vDa, vRad; varying vec3 vO;',
    farbe: `vec3 tx = texture2D( map, vMapUv ).rgb; vec3 lack = vec3( 1.0 );
      #if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )
        lack = vColor.rgb;
      #endif
      diffuseColor.rgb = mix( tx * 1.25 + 0.012, lack, vC.x ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.012, 0.016, 0.02 ), vC.w );
      float unten = 1.0 - smoothstep( 0.03, 0.13, vO.y ); diffuseColor.rgb *= 1.0 - 0.45 * unten * ( 1.0 - vRad );
      float schr = smoothstep( 0.50, 0.95, texture2D( uR, vec2( vO.x * 1.7 + vO.y, vO.z * 9.0 + vO.y * 6.0 ) ).b * 0.7 + texture2D( uR, vO.xz * 1.3 ).r * 0.45 ) * vDa * ( 1.0 - vC.w * 0.7 ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.10, 0.095, 0.09 ), schr * 0.55 );`,
    rau: 'roughnessFactor = clamp( vC.y + schr * 0.4, 0.06, 1.0 ); metalnessFactor = mix( vC.z, 0.0, vC.w );',
    nach: 'float rl = smoothstep( 0.12, 0.35, tx.r - tx.g * 1.6 ) * ( 1.0 - vC.x ) * step( vO.x, -0.42 ); totalEmissiveRadiance += vec3( 1.4, 0.05, 0.02 ) * rl;' });
  const R = {}, MAX = 14;
  for (const k in d) { const q = d[k]; R[k] = { l: q.l, b: q.b * q.l, h: q.h * q.l, r: 0, netz: q.lod.map((o, st) => {
    const p = new Int16Array(by(o.p)), P = new Float32Array(p.length); for (let i = 0; i < p.length; i++) P[i] = p[i] / 30000;
    const g = new THREE.BufferGeometry(), nr = new Int8Array(by(o.nr)), N3 = new Float32Array(p.length); for (let i = 0; i < p.length / 3; i++) for (let c = 0; c < 3; c++) N3[i * 3 + c] = nr[i * 4 + c] / 127;
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N3, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(by(o.uv)), 2, true)); g.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(by(o.c)), 4, true)); g.setAttribute('aR', new THREE.BufferAttribute(new Float32Array(by(o.r)), 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(by(o.ix)), 1));
    const aI = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2); aI.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aI', aI);
    const e = new THREE.InstancedMesh(g, m, MAX); e.setColorAt(0, new THREE.Color()); e.instanceMatrix.setUsage(THREE.DynamicDrawUsage); e.frustumCulled = false; e.castShadow = st === 0; e.receiveShadow = true; e.count = 0; scene.add(e); return e; }) }; }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), V = new THREE.Vector3(), S = new THREE.Vector3();
  return { R, namen: Object.keys(R).filter(k => k !== 'Streife' && k !== 'Thunder'),
    beginn() { for (const k in R) for (const e of R[k].netz) e.count = 0; },
    /** q: Drehung in Fahrtrichtung -z */
    zeig(k, x, y, z, q, farbe, phase, schaden) { const a = R[k], e = a.netz[z < -55 || z > 40 ? 1 : 0]; if (e.count >= MAX) return; const i = e.count++; Q.copy(q).multiply(Y); e.setMatrixAt(i, M.compose(V.set(x, y, z), Q, S.setScalar(a.l))); e.setColorAt(i, farbe); e.geometry.attributes.aI.setXY(i, phase, schaden); },
    ende() { for (const k in R) for (const e of R[k].netz) { e.visible = e.count > 0; if (!e.count) continue; e.instanceMatrix.needsUpdate = e.instanceColor.needsUpdate = e.geometry.attributes.aI.needsUpdate = true; } } };
}
