// Autobahn, Gelände, Bäume, Brücken, Himmel. Alles wiederholt sich nach P Metern.
import { THREE, Bau, mat, zufall, mergeGeometries, U } from './basis.js';
export const P = 960, SPUR = 3.7, LINKS = -11.6, RECHTS = 12.1;
const STUECK = 240, N = P / STUECK;
export const DUNST = new THREE.Color(0x9fa9b0);

/* Höhe des Geländes neben der Straße, periodisch in s */
const wel = (() => { const r = zufall(21), k = []; for (let i = 0; i < 14; i++) k.push([Math.floor(r() * 9) + 1, r() * 6.28, (r() - 0.5) * 0.06, r()]); return (x, s) => { let h = 0; for (const [n, ph, kx, a] of k) h += Math.sin(s / P * 6.2832 * n + ph + x * kx) * a / Math.sqrt(n); return h; }; })();
export function hoehe(x, s) {
  const d = x > 0 ? x - 13.6 : -35.5 - x; if (d <= 0) return -0.02;
  const t = Math.min(1, d / 14), g = Math.min(1, d / 190), w = wel(x, s);
  return t * t * (3 - 2 * t) * (2.6 + 1.7 * w * 0.5) * (x > 0 ? 1.25 : 0.6) + g * g * (3 - 2 * g) * (34 + 13 * w) + Math.sin(x * 0.35 + s * 0.19) * 0.25 * t;
}

const lade = (n, srgb, rep = true) => new Promise(ok => new THREE.TextureLoader().load('tex/' + n + '.jpg', t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; ok(t); }));

/* Laubtextur: viele kleine Blätter bzw. Nadelzweige */
function laub(art) {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), r = zufall(art === 'nadel' ? 3 : 5);
  if (art === 'nadel') { for (let i = 0; i < 46; i++) { const t = i / 46, y = 246 - t * 236, l = (1 - t * 0.82) * 118; for (const v of [1, -1]) { const L = l * (0.72 + r() * 0.36), a = -0.12 - r() * 0.32; for (let k = 0; k < L; k += 2.6) { const px = 128 + v * k, py = y + Math.sin(a) * -k * 0.55 + (r() - 0.5) * 3, h = 6 + r() * 7, hell = 30 + r() * 38 + (1 - k / L) * -8; x.strokeStyle = `rgb(${hell * 0.72 | 0},${hell * 1.02 | 0},${hell * 0.50 | 0})`; x.lineWidth = 1.7; x.beginPath(); x.moveTo(px, py); x.lineTo(px + v * h * 0.7, py + h * (r() - 0.25)); x.stroke(); } } } }
  else for (let i = 0; i < 620; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * 112 * (0.8 + 0.2 * Math.sin(a * 5 + 1)), px = 128 + Math.cos(a) * q, py = 128 + Math.sin(a) * q, h = 40 + r() * 62 + (128 - py) * 0.12; x.fillStyle = `rgb(${h * 0.86 | 0},${h * 0.95 | 0},${h * 0.46 | 0})`; x.save(); x.translate(px, py); x.rotate(r() * 6.28); x.beginPath(); x.ellipse(0, 0, 4 + r() * 5, 2 + r() * 2.6, 0, 0, 7); x.fill(); x.restore(); }
  // Farbe unter die durchsichtigen Stellen ziehen, sonst helle Säume
  const d = x.getImageData(0, 0, n, n), q = d.data; for (let i = 0; i < q.length; i += 4) if (q[i + 3] < 40) { q[i] = 34; q[i + 1] = 40; q[i + 2] = 20; } 
  const t = new THREE.DataTexture(new Uint8Array(q.buffer.slice(0)), n, n); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
function karten(liste) { // [x,y,z,b,h,drehY,kippX,dunkel]
  const g = []; for (const [x, y, z, b, h, ry, rx, du] of liste) { const e = new THREE.PlaneGeometry(b, h); { const u = e.attributes.uv; for (let i = 0; i < 4; i++) u.setY(i, 1 - u.getY(i)); } e.rotateX(rx); e.rotateY(ry); e.translate(x, y, z); const po = e.attributes.position, no = e.attributes.normal, c = new Float32Array(12); for (let i = 0; i < 4; i++) { const v = new THREE.Vector3(po.getX(i), (po.getY(i) - y * 0.75) * 0.9 + 0.25, po.getZ(i)).normalize(); no.setXYZ(i, v.x, v.y, v.z); c.fill(du, i * 3, i * 3 + 3); } e.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.push(e); } return mergeGeometries(g);
}
function baumformen() {
  const r = zufall(11), nadel = [], eiche = [], busch = [];
  for (let i = 0; i < 6; i++) nadel.push([0, 0.52, 0, 0.5, 1.02, i / 6 * Math.PI, 0, 0.75]);
  for (let e = 0; e < 7; e++) { const t = e / 7, y = 0.1 + t * 0.78, R = 0.27 * (1 - t * 0.86); for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + e * 1.1; nadel.push([Math.sin(a) * R * 0.45, y, Math.cos(a) * R * 0.45, R * 1.7, R * 1.5, a, -1.05, 0.55 + t * 0.55]); } }
  const kugel = (l, n, cx, cy, cz, R, gr) => { for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - u * u), k = R * (0.55 + 0.45 * Math.cbrt(r())); l.push([cx + Math.cos(a) * q * k, cy + u * k * 0.8, cz + Math.sin(a) * q * k, gr, gr, r() * 6.28, (r() - 0.5) * 1.2, 0.5 + (u * 0.5 + 0.5) * 0.65]); } };
  kugel(eiche, 14, 0, 0.72, 0, 0.26, 0.36); kugel(eiche, 9, 0.24, 0.6, 0.1, 0.18, 0.3); kugel(eiche, 9, -0.22, 0.58, -0.12, 0.18, 0.3); kugel(eiche, 7, 0.02, 0.58, 0.26, 0.15, 0.28);
  kugel(busch, 11, 0, 0.3, 0, 0.36, 0.55); kugel(busch, 6, 0.36, 0.2, 0.1, 0.22, 0.42);
  return [karten(nadel), karten(eiche), karten(busch)];
}

export async function baueWelt(scene, klein) {
  const [asp, aspN, bet, betN, tro, fels, him] = await Promise.all([lade('asphalt', 1), lade('asphalt_n'), lade('beton', 1), lade('beton_n'), lade('trocken', 1), lade('fels', 1), lade('himmel', 1, false)]);
  const B = new THREE.Group(); scene.add(B);

  /* Himmel mit Bergketten im Dunst */
  const hm = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { h: { value: him }, uR: U.uR, uB: U.uB, uS: U.uS, d: { value: DUNST }, ton: { value: new THREE.Vector3(1, 1, 1) } },
    vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * vec4( mat3( modelViewMatrix ) * position, 1.0 ); gl_Position.z = gl_Position.w * 0.99999; }',
    fragmentShader: `varying vec3 v; uniform sampler2D h, uR; uniform vec3 d, ton; uniform vec2 uB; uniform float uS;
      float kamm( float a, float f, float o ) { return texture2D( uR, vec2( a * f + o, o ) ).r * 0.7 + texture2D( uR, vec2( a * f * 5.0, o + 0.4 ) ).g * 0.10; }
      void main(){ vec3 n = normalize( v ); float e = asin( clamp( n.y, -1.0, 1.0 ) ) / 3.14159265, a = atan( n.x, -n.z ) / 6.2831853;
        vec3 c = texture2D( h, vec2( fract( a + 0.27 ), clamp( ( max( e, 0.004 ) + 0.0234 ) / 0.5234, 0.0, 0.998 ) ) ).rgb;
        c = pow( c, vec3( 1.25 ) ) * vec3( 0.88, 0.95, 1.06 ) * 1.15 * ton; float g = n.y - uB.y * 260.0; a -= uB.x * 90.0;
        c = mix( d * 1.12, c, smoothstep( -0.01, 0.17, g ) );
        float k1 = kamm( a, 1.3, 0.13 ) * 0.115 - 0.004, k2 = kamm( a, 2.0, 0.55 ) * 0.085 - 0.006;
        float nah = texture2D( uR, vec2( a * 30.0, g * 9.0 ) ).b;
        c = mix( c, mix( d, vec3( 0.27, 0.32, 0.36 ) * ton, 0.42 ), smoothstep( 0.0, 0.002, k1 - g ) );
        c = mix( c, mix( d, vec3( 0.22, 0.22, 0.17 ) * ton * ( 0.7 + nah * 0.7 ), 0.62 ), smoothstep( 0.0, 0.002, k2 - g ) );
        gl_FragColor = vec4( c, 0.0 ); }` });
  const himmel = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 32), hm); himmel.frustumCulled = false; himmel.renderOrder = -1; scene.add(himmel);

  /* Fahrbahn: steht still, die Oberfläche läuft durch */
  const streifen = (x0, x1, nx) => { const g = new THREE.PlaneGeometry(x1 - x0, 1000, nx, 90); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, -455); return g; };
  const sm = mat(new THREE.MeshStandardMaterial({ map: asp, normalMap: aspN, normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.9, envMapIntensity: 0.75 }), { key: 'strasse', schattenfest: true, vk: 'varying vec3 vW;', v: 'vW = position;',
    fk: `varying vec3 vW; float lin( float d, float b ) { float w = fwidth( d ) * 0.75 + 0.012; return ( 1.0 - smoothstep( b - w, b + w, abs( d ) ) ) * min( 1.0, b / w * 1.2 ); }`,
    farbe: `float s = uS - vW.z, x = vW.x; vec2 q = vec2( x, s );
      vec3 a2 = texture2D( map, q * 0.27 ).rgb; vec4 n1 = texture2D( uR, q * vec2( 0.035, 0.0083333 ) ), n2 = texture2D( uR, q * vec2( 0.2, 0.05 ) ), n3 = texture2D( uR, vec2( x * 0.55, s * 0.0125 ) );
      float fern = smoothstep( 40.0, 160.0, -vW.z ); vec3 k = mix( diffuseColor.rgb, a2, 0.45 ); k = mix( k, vec3( dot( k, vec3( 0.333 ) ) ), 0.6 );
      diffuseColor.rgb = pow( k, vec3( 0.75 ) ) * vec3( 0.60, 0.565, 0.52 );
      float eig = step( -14.0, x ), rand0 = mix( -33.3, -9.25, eig ), sp = ( x - rand0 ) / 3.7, inn = mix( step( 0.0, sp ) * step( sp, 4.0 ), step( 0.0, sp ) * step( sp, 5.0 ), eig );
      float f = ( fract( sp ) - 0.5 ) * 3.7, spur = exp( -pow( ( abs( f ) - 0.88 ) / 0.34, 2.0 ) ), oel = exp( -pow( f / 0.42, 2.0 ) );
      diffuseColor.rgb *= 1.0 - inn * ( spur * 0.16 + oel * 0.13 * ( 0.55 + n3.r * 0.7 ) );
      diffuseColor.rgb *= 0.80 + 0.40 * n1.r; diffuseColor.rgb *= 0.90 + 0.20 * n2.a;
      diffuseColor.rgb *= 1.0 - 0.16 * smoothstep( 0.60, 0.85, n3.b * 0.5 + n1.g * 0.55 ) * inn * ( 1.0 - fern );
      vec2 fz = vec2( floor( sp ), floor( s / 40.0 ) ); float h = fract( sin( dot( mod( fz, 24.0 ), vec2( 12.98, 78.23 ) ) ) * 43758.5 ), fs = fract( s / 40.0 );
      diffuseColor.rgb *= 1.0 - 0.17 * inn * step( 0.80, h ) * step( 0.15, fs ) * step( fs, 0.35 + h * 0.4 );
      float ff = ( fract( s / 6.0 ) - 0.5 ) * 6.0; diffuseColor.rgb *= 1.0 - lin( ff, 0.022 ) * 0.5 * ( 1.0 - fern );
      diffuseColor.rgb *= 1.0 - inn * ( 1.0 - fern ) * lin( ( fract( sp + 0.5 ) - 0.5 ) * 3.7 + 0.13, 0.012 ) * 0.4;
      float dr = smoothstep( 1.4, 0.0, min( abs( x - ${RECHTS + 0.4} ), abs( x + 11.9 ) ) ) * ( 0.4 + n2.g ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.30, 0.24, 0.17 ), clamp( dr, 0.0, 1.0 ) * 0.55 );
      float ab = 0.62 + 0.38 * smoothstep( 0.30, 0.50, n2.b * 0.6 + n1.g * 0.4 );
      float nL = floor( sp + 0.5 ), mL = mix( 4.0, 5.0, eig ), dl = ( sp - nL ) * 3.7, inK = step( 0.5, nL ) * step( nL, mL - 0.5 );
      float st = fract( s / 12.0 ), dw = fwidth( s / 12.0 ) + 0.004, strich = smoothstep( 0.0, dw, st ) * ( 1.0 - smoothstep( 0.33, 0.33 + dw, st ) ); strich = mix( strich, 0.33, clamp( dw * 1.5 - 0.2, 0.0, 1.0 ) );
      float weiss = lin( dl, 0.085 ) * inK * strich, re = rand0 + mL * 3.7, gelbX = mix( re, rand0, eig ), weissX = mix( rand0, re, eig );
      weiss = max( weiss, lin( x - weissX - mix( -0.12, 0.12, eig ), 0.09 ) ); float gelb = lin( x - gelbX + mix( -0.12, 0.12, eig ), 0.09 );
      diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.74, 0.73, 0.70 ), weiss * ab ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.78, 0.46, 0.06 ), gelb * ab );`,
    rau: 'roughnessFactor = 0.93 - inn * ( spur * 0.10 + oel * 0.14 ) - ( weiss + gelb ) * 0.25;' });
  // die Kachel der Grundtextur läuft mit der Strecke
  const altC = sm.onBeforeCompile; sm.onBeforeCompile = s => { altC(s); s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvec2 kq = vec2( position.x, mod( uS, 960.0 ) - position.z ) / 3.0;\nvMapUv = kq; vNormalMapUv = kq;'); };
  for (const [a, c, n] of [[LINKS - 0.6, RECHTS + 0.9, 12], [-35.6, -16.9, 8]]) { const m = new THREE.Mesh(streifen(a, c, n), sm); m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }

  /* Stoffe für Beton, Stahl, Gelände */
  const beton = mat(new THREE.MeshStandardMaterial({ map: bet, normalMap: betN, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.92, vertexColors: true, envMapIntensity: 0.8 }), { key: 'beton', vk: 'varying vec3 vO;', v: 'vO = position;', fk: 'varying vec3 vO;', farbe: `{ vec2 q = vec2( vO.z + vO.x, vO.y ); vec4 a = texture2D( uR, q * vec2( 0.05, 0.0125 ) * 2.0 ), l = texture2D( uR, vec2( q.x * 0.45, q.y * 0.04 ) ); diffuseColor.rgb *= vec3( 0.80, 0.77, 0.71 ) * ( 0.72 + 0.5 * a.r ); diffuseColor.rgb *= 1.0 - 0.55 * smoothstep( 0.52, 0.82, l.g ); }` });
  const stahl = mat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.6 }), { key: 'stahl', vk: 'attribute vec4 aM; varying vec4 vM; varying vec3 vO;', v: 'vM = aM; vO = position;', fk: 'varying vec4 vM; varying vec3 vO;', farbe: 'diffuseColor.rgb *= 0.75 + 0.5 * texture2D( uR, vO.zy * 0.13 + vO.x * 0.1 ).r;', rau: 'roughnessFactor = vM.x; metalnessFactor = vM.y;' });
  const boden = mat(new THREE.MeshStandardMaterial({ map: tro, roughness: 1, envMapIntensity: 0.65 }), { key: 'boden', vk: 'varying vec3 vO; varying float vH;', v: 'vO = position; vH = normal.y;',
    fk: 'varying vec3 vO; varying float vH; uniform sampler2D fe;', u: { fe: { value: fels } },
    farbe: `vec3 g2 = texture2D( map, vMapUv * 0.17 ).rgb; vec4 a = texture2D( uR, vO.xz * 0.0083333 ), b = texture2D( uR, vO.xz * 0.0416667 ); diffuseColor.rgb = sqrt( diffuseColor.rgb * g2 ) * ( 0.70 + 0.55 * a.r );
      vec3 erde = pow( texture2D( fe, vO.xz * 0.125 ).rgb, vec3( 0.55 ) ) * vec3( 0.62, 0.47, 0.33 ); diffuseColor.rgb = mix( vec3( dot( diffuseColor.rgb, vec3( 0.45, 0.45, 0.1 ) ) ) * vec3( 1.12, 0.93, 0.66 ), diffuseColor.rgb, 0.35 ); float kahl = smoothstep( 0.42, 0.62, b.r * 0.6 + a.a * 0.4 + ( 1.0 - vH ) * 0.9 );
      diffuseColor.rgb = mix( diffuseColor.rgb, erde, kahl * 0.75 ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.105, 0.115, 0.055 ), smoothstep( 0.46, 0.66, a.g * 0.5 + b.a * 0.5 ) * 0.6 );` });

  /* Leitwände: Profil über 960 m, laufen mit den Stücken */
  const wuerfelUV = g => { const p = g.attributes.position, n = g.attributes.normal, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); const [a, b] = ay > ax && ay > az ? [p.getX(i), p.getZ(i)] : ax > az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)]; u[i * 2] = a / 4; u[i * 2 + 1] = b / 2; } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g; };
  const wand = (x, sp = 1) => { const pr = [[-0.32, 0], [-0.3, 0.08], [-0.14, 0.34], [-0.09, 0.95], [0.09, 0.95], [0.14, 0.34], [0.3, 0.08], [0.32, 0]], v = [], ix = [], n = STUECK / 10; for (let k = 0; k < pr.length - 1; k++) for (let i = 0; i < n; i++) { const z0 = -i * 10, z1 = -(i + 1) * 10, o = v.length / 3; const [a, b] = [pr[k], pr[k + 1]]; v.push(x + a[0] * sp, a[1] * sp, z0, x + b[0] * sp, b[1] * sp, z0, x + b[0] * sp, b[1] * sp, z1, x + a[0] * sp, a[1] * sp, z1); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); return g.toNonIndexed(); };
  const alsBau = (b, g, f) => { if (f) b.stoff(f, 0.9); b.dazu(g); };

  const [gN, gE, gB] = baumformen(), lm = (t) => mat(new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true, roughness: 0.95, envMapIntensity: 0.9 }), { key: 'laub', fk: '', nach: 'totalEmissiveRadiance += diffuseColor.rgb * 0.05;' });
  const mN = lm(laub('nadel')), mL = lm(laub('blatt'));
  // Laub von beiden Seiten gleich beleuchten
  for (const m of [mN, mL]) { const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;'); }; }
  const schildTex = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle';
    const tafel = (y, a, b, pf) => { x.fillStyle = '#0c5c3c'; x.fillRect(0, y, 1024, 300); x.strokeStyle = '#e9efe9'; x.lineWidth = 9; x.beginPath(); x.roundRect(14, y + 14, 996, 272, 34); x.stroke(); x.fillStyle = '#f0f4f0'; x.font = '700 104px "Arial Narrow",Arial,sans-serif'; x.fillText(a, 512, y + 98, 930); x.font = '700 76px "Arial Narrow",Arial,sans-serif'; x.fillText(b, 512, y + 214, 930); };
    tafel(0, 'CANYON ROAD', 'EXIT 27   1 MILE'); tafel(310, 'SILVER LAKE', 'NEXT 3 EXITS');
    x.save(); x.translate(190, 820); x.rotate(Math.PI / 4); x.fillStyle = '#d95a12'; x.beginPath(); x.roundRect(-132, -132, 264, 264, 20); x.fill(); x.strokeStyle = '#15100c'; x.lineWidth = 7; x.beginPath(); x.roundRect(-120, -120, 240, 240, 14); x.stroke(); x.restore(); x.fillStyle = '#15100c'; x.font = '800 66px Arial,sans-serif'; x.fillText('ROAD', 190, 786); x.fillText('WORK', 190, 856);
    x.fillStyle = '#f2f2ee'; x.beginPath(); x.roundRect(480, 660, 230, 300, 18); x.fill(); x.strokeStyle = '#111'; x.lineWidth = 8; x.beginPath(); x.roundRect(492, 672, 206, 276, 12); x.stroke(); x.fillStyle = '#111'; x.font = '800 50px Arial,sans-serif'; x.fillText('SPEED', 595, 716); x.fillText('LIMIT', 595, 768); x.font = '800 130px Arial,sans-serif'; x.fillText('65', 595, 872);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const schildM = mat(new THREE.MeshStandardMaterial({ map: schildTex, alphaTest: 0.5, roughness: 0.5, side: THREE.DoubleSide }), { key: 'tafel' });
  const tafel = (px, py, pw, ph, w, h, x, y, z) => { const g = new THREE.PlaneGeometry(w, h), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, (px + u.getX(i) * pw) / 1024, 1 - (py + (1 - u.getY(i)) * ph) / 1024); g.translate(x, y, z); return g; };

  const stuecke = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), E = new THREE.Vector3(), HO = new THREE.Vector3(0, 1, 0);
  for (let n = 0; n < N; n++) {
    const G = new THREE.Group(), r = zufall(100 + n), S0 = n * STUECK, add = (g, m, sch = true) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; o.castShadow = sch; G.add(o); return o; };
    // Gelände beider Seiten
    const ab = [0, 1.2, 3, 5, 7.5, 10, 14, 19, 26, 36, 50, 70, 95, 130, 175, 235, 320], nz = 30, gl = [];
    for (const v of [1, -1]) { const p = [], ix = [], uv = []; for (let j = 0; j <= nz; j++) for (const d of ab) { const x = v > 0 ? 12.9 + d : -35.3 - d, s = S0 + j / nz * STUECK; p.push(x, hoehe(x, s), -j / nz * STUECK); uv.push(x / 5, s / 5); }
      const w = ab.length; for (let j = 0; j < nz; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; v > 0 ? ix.push(a, b, d, a, d, c) : ix.push(a, d, b, a, c, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
      const no = new Float32Array(p.length); for (let i = 0; i < p.length; i += 3) { const x = p[i], s = S0 - p[i + 2], e = 1.5; V.set(hoehe(x - e, s) - hoehe(x + e, s), 2 * e, hoehe(x, s + e) - hoehe(x, s - e)).normalize(); no.set([V.x, V.y, V.z], i); } g.setAttribute('normal', new THREE.BufferAttribute(no, 3)); gl.push(g); }
    { const g = new THREE.PlaneGeometry(5.2, STUECK, 3, 20); g.rotateX(-Math.PI / 2); g.translate(-14.3, 0.03, -STUECK / 2); const u = g.attributes.uv, po = g.attributes.position; for (let i = 0; i < u.count; i++) { u.setXY(i, po.getX(i) / 5, (S0 - po.getZ(i)) / 5); if (Math.abs(po.getX(i) + 14.3) < 1.5) po.setY(i, 0.16); } gl.push(g); }
    add(mergeGeometries(gl), boden, false);
    // Beton: Leitwände, Brücken
    const b = new Bau(); alsBau(b, wand(LINKS - 0.55), 0xdad4c8); alsBau(b, wand(-16.6), 0xd2ccc0);
    const st = new Bau();
    const bruecke = (z, hoch, br, neig) => { b.stoff(0xcfc8bb, 0.9); const L = 108; for (let i = 0; i < 12; i++) { const x = -L / 2 - 11 + (i + 0.5) * L / 12; b.q(L / 12, 0.55, br, x, hoch + 1.35, z, 0, 0, 0, 0); b.stoff(0xc4bdae, 0.9); for (let k = -2; k <= 2; k++) b.q(L / 12, 1.15, 0.55, x, hoch + 0.52, z + k * br * 0.2, 0, 0, 0, 0); b.stoff(0xdcd5c9, 0.9); for (const v of [1, -1]) { b.q(L / 12, 0.95, 0.28, x, hoch + 2.0, z + v * (br / 2 - 0.1), 0, 0, 0, 0); b.q(L / 12, 0.14, 0.42, x, hoch + 2.5, z + v * (br / 2 - 0.1), 0, 0, 0, 0); } }
      b.stoff(0xc9c1b3, 0.9); for (const x of [-14.35, 15.4, -37.4]) { b.q(1.5, 0.9, br * 0.98, x, hoch - 0.35, z, 0, 0, 0, 0.05); for (const v of [1, -1]) b.zyl(0.62, 0.62, hoch, x, hoch / 2 - 0.4, z + v * br * 0.28, 0, 0, 0, 18); }
      st.stoff(0x9aa0a4, 0.45, 0.8); for (const v of [1, -1]) { for (let i = 0; i < 12; i++) { st.q(9, 0.05, 0.05, -L / 2 - 11 + (i + 0.5) * 9, hoch + 3.15, z + v * (br / 2 - 0.1), 0, 0, 0, 0); } for (let i = 0; i < 45; i++) st.q(0.04, 0.6, 0.04, -L / 2 - 11 + i * 2.45, hoch + 2.85, z + v * (br / 2 - 0.1), 0, 0, 0, 0); } };
    if (n === 0) bruecke(-150, 6.3, 11); if (n === 2) { bruecke(-90, 6.6, 9); }
    add(wuerfelUV(b.fertig()), beton);
    // Stahl: Leitplanke, Laternen, Schilderbrücke, Masten
    st.stoff(0xb4b8ba, 0.42, 0.85); { const pr = [[0, 0.46], [-0.07, 0.53], [0, 0.6], [0, 0.64], [-0.07, 0.71], [0, 0.78]], v = [], X = RECHTS + 0.55; for (let k = 0; k < 5; k++) for (let i = 0; i < 24; i++) { const z0 = -i * 10, z1 = z0 - 10, a = pr[k], c = pr[k + 1]; v.push(X + a[0], a[1], z0, X + a[0], a[1], z1, X + c[0], c[1], z1, X + a[0], a[1], z0, X + c[0], c[1], z1, X + c[0], c[1], z0); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); st.dazu(g); }
    st.stoff(0x7d776c, 0.8, 0.2); for (let i = 0; i < 60; i++) st.q(0.1, 0.8, 0.14, RECHTS + 0.68, 0.38, -i * 4, 0, 0, 0, 0);
    st.stoff(0x8b9094, 0.45, 0.75); for (let i = 0; i < 4; i++) { const z = -20 - i * 60; st.zyl(0.09, 0.14, 11, -14.3, 5.5, z, 0, 0, 0, 8); for (const v of [1, -1]) { st.stab([-14.3, 10.8, z], [-14.3 + v * 1.6, 11.6, z], 0.05, 6); st.stab([-14.3 + v * 1.6, 11.6, z], [-14.3 + v * 3.1, 11.8, z], 0.05, 6); st.q(0.95, 0.12, 0.3, -14.3 + v * 3.4, 11.8, z); } }
    const ta = [];
    if (n === 1) { const z = -170; for (const x of [RECHTS + 1.6, -14.3]) { st.zyl(0.2, 0.24, 9.4, x, 4.7, z, 0, 0, 0, 10); } const lx = -14.3, rx = RECHTS + 1.6; for (const [y, dz] of [[8, 0.4], [8, -0.4], [9.1, 0.4], [9.1, -0.4]]) st.stab([lx, y, z + dz], [rx, y, z + dz], 0.07, 6); for (let i = 0; i < 18; i++) { const a = lx + (rx - lx) * i / 18, c = lx + (rx - lx) * (i + 1) / 18; for (const dz of [0.4, -0.4]) st.stab(i % 2 ? [a, 8, z + dz] : [a, 9.1, z + dz], i % 2 ? [c, 9.1, z + dz] : [c, 8, z + dz], 0.035, 5); }
      ta.push(tafel(0, 0, 1024, 300, 8.6, 2.5, -4.4, 8.6, z + 0.55), tafel(0, 310, 1024, 300, 8.6, 2.5, 6.4, 8.6, z + 0.55)); }
    if (n === 0 || n === 3) { const z = n ? -60 : -96; st.stab([-14.2, 0, z], [-14.2, 2.2, z], 0.05, 6); ta.push(tafel(0, 630, 380, 380, 3.5, 3.5, -14.2, 3.7, z + 0.08)); }
    if (n === 2) { st.stab([RECHTS + 1.6, 0, -190], [RECHTS + 1.6, 2, -190], 0.045, 6); ta.push(tafel(480, 660, 230, 300, 1.6, 2.1, RECHTS + 1.6, 2.6, -189.9)); }
    { // Hochspannungsmast
      const x = n % 2 ? -92 : 74, z = -110, y = hoehe(x, S0 + 110) - 1, H = 40; st.stoff(0x70777b, 0.6, 0.5); for (const [a, c] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { st.stab([x + a * 4, y, z + c * 4], [x + a * 0.9, y + H * 0.62, z + c * 0.9], 0.17, 4); st.stab([x + a * 0.9, y + H * 0.62, z + c * 0.9], [x + a * 0.3, y + H, z + c * 0.3], 0.13, 4); }
      for (let i = 0; i < 7; i++) { const h0 = i / 7, h1 = (i + 1) / 7, R = h => 4 - 3.1 * h; for (const c of [1, -1]) { st.stab([x - R(h0), y + h0 * H * 0.62, z + c * R(h0)], [x + R(h1), y + h1 * H * 0.62, z + c * R(h1)], 0.08, 3); st.stab([x + R(h0), y + h0 * H * 0.62, z + c * R(h0)], [x - R(h1), y + h1 * H * 0.62, z + c * R(h1)], 0.08, 3); } }
      for (const [h, l] of [[0.66, 9], [0.8, 7.5], [0.93, 5.5]]) { st.stab([x - l, y + H * h, z], [x + l, y + H * h, z], 0.12, 4); st.stab([x - l, y + H * h, z], [x, y + H * h + 2.4, z], 0.07, 3); st.stab([x + l, y + H * h, z], [x, y + H * h + 2.4, z], 0.07, 3); } }
    add(st.fertig(), stahl); if (ta.length) add(mergeGeometries(ta), schildM);
    // Bewuchs
    const pf = [[], [], []], dichte = klein ? 0.75 : 1;
    const setz = (art, x, s, h, br) => { pf[art].push([x, hoehe(x, S0 + s) - h * 0.02, -s, h, br, r() * 6.28, 0.8 + r() * 0.4]); };
    for (let i = 0; i < 95 * dichte; i++) { const v = r() < 0.5 ? 1 : -1, d = 9 + Math.pow(r(), 1.5) * 170, x = v > 0 ? 13 + d : -36 - d, s = r() * STUECK; if ((n === 0 && Math.abs(s - 150) < 12 && d < 34) || (n === 2 && Math.abs(s - 90) < 11 && d < 34)) continue; const g = Math.sin(s * 0.05 + n * 2 + v) + r(); if (g > 0.9) setz(0, x, s, 9 + r() * 9, 9 + r() * 6); else setz(1, x, s, 6 + r() * 5, 7 + r() * 5); }
    for (let i = 0; i < 260 * dichte; i++) { const v = r() < 0.6 ? 1 : -1, d = 2.6 + Math.pow(r(), 2) * 60, h = 1.0 + r() * 2.1; setz(2, v > 0 ? 13 + d : -36 - d, r() * STUECK, h, h * 1.5); }
    pf.forEach((l, k) => { if (!l.length) return; const o = new THREE.InstancedMesh([gN, gE, gB][k], k ? mL : mN, l.length), c = new THREE.Color(); l.forEach(([x, y, z, h, br, a, f], i) => { o.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromAxisAngle(HO, a), E.set(br, h, br))); o.setColorAt(i, c.setRGB(f * (0.95 + r() * 0.2), f, f * 0.9)); }); o.frustumCulled = false; G.add(o); });
    { // Stämme
      const l = [...pf[0].map(a => [...a, 0]), ...pf[1].map(a => [...a, 1])], o = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.6, 1, 1, 6).translate(0, 0.5, 0), stamm(), l.length); l.forEach(([x, y, z, h, , , , e], i) => { const d = h * (e ? 0.028 : 0.017); o.setMatrixAt(i, M.compose(V.set(x, y - 0.3, z), Q.identity(), E.set(d, h * (e ? 0.6 : 0.85), d))); }); o.frustumCulled = false; G.add(o); }
    scene.add(G); stuecke.push(G);
  }
  return { himmel, lauf(s) { stuecke.forEach((g, n) => { let d = ((n * STUECK - s) % P + P) % P; if (d > P - STUECK - 45) d -= P; g.position.z = -d; }); } };
}
let _st; const stamm = () => _st ||= mat(new THREE.MeshStandardMaterial({ color: 0x3d2f24, roughness: 1 }), { key: 'stamm' });

/** Lichtumgebung für Spiegelungen: Himmel, warme Sonne, heller Boden */
export function umgebung(renderer, him) {
  const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { h: { value: him } }, vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 v; uniform sampler2D h; void main(){ vec3 n = normalize( v ); float e = asin( clamp( n.y, -1.0, 1.0 ) ) / 3.14159265, a = atan( n.x, -n.z ) / 6.2831853; vec3 c = pow( texture2D( h, vec2( fract( a + 0.27 ), clamp( ( max( e, 0.0 ) + 0.0234 ) / 0.5234, 0.0, 0.998 ) ) ).rgb, vec3( 1.15 ) ) * 1.6 + vec3( 0.05, 0.05, 0.04 );
      c = mix( vec3( 0.34, 0.29, 0.23 ), c, smoothstep( -0.03, 0.03, n.y ) ); c += vec3( 1.0, 0.86, 0.66 ) * 26.0 * smoothstep( 0.982, 0.995, dot( n, normalize( vec3( 0.62, 0.72, 0.30 ) ) ) ); gl_FragColor = vec4( c, 1.0 ); }` })));
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, 0.01).texture; p.dispose(); return t;
}
