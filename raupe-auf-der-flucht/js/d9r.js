// Gepanzerte Planierraupe D9R: Modell von xoliul (Sketchfab, CC BY 4.0), Textur verkleinert, Ketten und Räder beweglich gemacht
import { THREE, mat, schattenRaster, mergeVertices, mergeGeometries } from './basis.js';
const by = s => { const r = atob(s), u = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) u[i] = r.charCodeAt(i); return u.buffer; };
const netz = o => { const g = new THREE.BufferGeometry(), p = new Int16Array(by(o.p)), n = new Int8Array(by(o.n)), P = Float32Array.from(p, v => v / 4000), N = new Float32Array(p.length); for (let i = 0; i < p.length / 3; i++) for (let k = 0; k < 3; k++) N[i * 3 + k] = n[i * 4 + k] / 127; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(by(o.u)), 2)); if (o.r) g.setAttribute('aR', new THREE.BufferAttribute(new Float32Array(by(o.r)), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(by(o.i)), 1)); return g; };

export async function ladeRaupe() {
  const tl = new THREE.TextureLoader(), bild = async (n, f) => { const t = await tl.loadAsync('tex/' + n + '.jpg'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (f) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const [d, ...T] = await Promise.all([fetch('d9r.json').then(r => r.json()), bild('Dozer_body', 1), bild('Dozer_body_n'), bild('Dozer_body_g'), bild('DozerTracks', 1), bild('DozerTracks_n'), bild('DozerTracks_g')]);
  const g = netz(d.rumpf), k = netz(d.kette), ohneMG = g.clone(); { const r = g.attributes.aR, ix = [...g.index.array], o = []; for (let i = 0; i < ix.length; i += 3) if (r.getZ(ix[i]) < 1.5) o.push(ix[i], ix[i + 1], ix[i + 2]); ohneMG.setIndex(o); }
  const roh = [ohneMG, k].map(a => { const c = a.toNonIndexed(); for (const n of Object.keys(c.attributes)) if (n !== 'position') c.deleteAttribute(n); return c; }), raster = schattenRaster(mergeGeometries(roh), 0.14);
  const uMg = { value: 0 }, uRo = { value: 0 }, uKv = { value: 0 }, G = new THREE.Group();
  const stoff = (map, normalMap, gl, kette) => { const m = mat(new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap: gl, metalnessMap: gl, roughness: 1, metalness: 1, envMapIntensity: 1.25, normalScale: new THREE.Vector2(1.1, 1.1) }), {
    still: true, key: 'd9r' + kette, u: { ...raster, uMg, uRo, uKv }, vk: `uniform float uMg, uRo, uKv; varying vec3 vO, vON; ${kette ? '' : 'attribute vec3 aR;'}`,
    v: `vO = position; vON = normal; ${kette ? '' : 'if ( aR.z > 1.5 ) { vec2 q = transformed.xz - aR.xy; float c = cos( uMg ), s = sin( uMg ); transformed.xz = aR.xy + vec2( c * q.x + s * q.y, c * q.y - s * q.x ); } else if ( aR.z > 0.5 ) { vec2 q = transformed.yz - aR.xy; float c = cos( uRo ), s = sin( uRo ); transformed.yz = aR.xy + vec2( c * q.x + s * q.y, c * q.y - s * q.x ); }'}`,
    fk: 'varying vec3 vO, vON; uniform highp sampler3D uV; uniform vec3 uVo, uVs;',
    farbe: `vec3 vn = normalize( vON ); float o1 = texture( uV, ( vO + vn * 0.18 - uVo ) / uVs ).r, o2 = texture( uV, ( vO + vn * 0.45 - uVo ) / uVs ).r, verd = clamp( 1.15 - o1 * 0.6 - o2 * 0.6, 0.25, 1.0 );
      diffuseColor.rgb = pow( diffuseColor.rgb, vec3( 1.0 ) ) * ${kette ? '1.7' : '1.1'} * verd;` });
    if (kette) { const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv.y += uKv; vNormalMapUv.y += uKv; vRoughnessMapUv.y += uKv; vMetalnessMapUv.y += uKv;'); }; }
    return Object.assign(m, { stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp }); };
  for (const [a, m] of [[g, stoff(T[0], T[1], T[2], '')], [k, stoff(T[3], T[4], T[5], 'k')]]) { const o = new THREE.Mesh(a, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; G.add(o); }
  // Leuchtrand nur um den Umriss
  const h = mergeVertices(mergeGeometries(roh), 0.004); h.computeVertexNormals(); const uGl = { value: 1 };
  for (const [w, st] of [[0.03, 0.8], [0.10, 0.10]]) { const o = new THREE.Mesh(h, mat(new THREE.MeshBasicMaterial({ stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.ZeroFactor }), { key: 'rand' + w, u: { uGl }, v: `transformed += normalize( normal ) * ${w};`, fk: 'uniform float uGl;', farbe: `diffuseColor = vec4( vec3( 0.05, 0.42, 2.3 ) * uGl, ${st.toFixed(2)} );` })); o.frustumCulled = false; o.renderOrder = 5; G.add(o); }
  // Kette läuft am Boden nach hinten, die Räder rollen mit
  G.scale.setScalar(1.06); G.userData = { glanz: uGl, mg: uMg, mgOrt: new THREE.Vector3(-0.82, 5.05, 0.42), fahr(s) { uKv.value = (-s * d.v) % 1; uRo.value = (s / 0.42) % (Math.PI * 2); } };
  return G;
}
