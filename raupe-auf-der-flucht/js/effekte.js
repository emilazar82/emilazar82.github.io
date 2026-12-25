// Rauch, Staub, Funken, Trümmer, weiche Bodenschatten und die Bildnachbearbeitung
import { THREE, U, mat } from './basis.js';
const MIX = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };

export class Teilchen {
  constructor(scene, n, hell) {
    this.n = n; this.i = 0; this.l = Array.from({ length: n }, () => ({ t: 1, d: 1 }));
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.c = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('a', this.a); g.setAttribute('b', this.b); g.setAttribute('c', this.c);
    const m = new THREE.ShaderMaterial({ ...MIX, blendSrc: THREE.SrcAlphaFactor, blendDst: hell ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor, uniforms: U,
      vertexShader: `attribute vec4 a, b; attribute vec3 c; uniform vec2 uB; varying vec2 v; varying vec4 k; varying float s;
        void main(){ v = position.xy; k = vec4( c, b.x ); s = b.y; vec4 p = viewMatrix * vec4( a.xyz, 1.0 ); float d = max( -p.z - 14.0, 0.0 ); p.xy += uB * d * d;
        ${hell ? 'vec3 r = ( viewMatrix * vec4( b.y, b.z, b.w, 0.0 ) ).xyz; vec2 q = normalize( r.xy + 1e-4 ); p.xyz += r * position.y * 0.028; p.xy += vec2( -q.y, q.x ) * position.x * a.w;' : 'float w = b.y * 6.28 + b.z; mat2 m = mat2( cos( w ), sin( w ), -sin( w ), cos( w ) ); p.xy += m * position.xy * a.w;'}
        gl_Position = projectionMatrix * p; }`,
      fragmentShader: hell ? 'varying vec2 v; varying vec4 k; void main(){ float e = ( 1.0 - abs( v.x ) ) * ( 1.0 - v.y * v.y ); gl_FragColor = vec4( k.rgb, k.a * e ); }'
        : 'varying vec2 v; varying vec4 k; varying float s; uniform sampler2D uR; void main(){ float r = length( v ), n = texture2D( uR, v * 0.11 + s * 7.0 ).r * 0.7 + texture2D( uR, v * 0.2 + s ).g * 0.5; float e = smoothstep( 1.0, 0.1, r + ( n - 0.6 ) * 1.1 ) * smoothstep( 1.0, 0.8, r ); gl_FragColor = vec4( k.rgb * ( 0.75 + v.y * 0.25 + n * 0.2 ), k.a * e ); }' });
    this.m = new THREE.Mesh(g, m); this.m.frustumCulled = false; this.m.renderOrder = hell ? 8 : 7; scene.add(this.m); this.hell = hell;
  }
  neu(o) { const p = this.l[this.i]; this.i = (this.i + 1) % this.n; Object.assign(p, { t: 0, d: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, w: 1, w2: 3, al: 0.5, r: 1, gr: 1, bl: 1, s: Math.random(), br: 0 }, o); if (!this.hell && p.r <= 1) { p.r *= G.hell; p.gr *= G.hell; p.bl *= G.hell; } }
  zug(dt) { for (let i = 0; i < this.n; i++) { const p = this.l[i]; if (p.t >= p.d) { this.a.setXYZW(i, 0, -99, 0, 0); continue; } p.t += dt; const f = Math.min(1, p.t / p.d), b = Math.exp(-p.br * dt); p.vy -= p.g * dt; p.vx *= b; p.vz = p.vz * b + (p.br ? (1 - b) * G.v : 0); p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (this.hell && p.y < 0.03) { p.y = 0.03; p.vy *= -0.4; }
      this.a.setXYZW(i, p.x, p.y, p.z, p.w + (p.w2 - p.w) * Math.sqrt(f)); if (this.hell) this.b.setXYZW(i, p.al * (1 - f), p.vx, p.vy, p.vz); else this.b.setXYZW(i, p.al * (1 - f) * Math.min(1, f * 12), p.s, f, 0); this.c.setXYZ(i, p.r, p.gr, p.bl); } this.a.needsUpdate = this.b.needsUpdate = this.c.needsUpdate = true; }
}
export const G = { v: 0, hell: 1 }; // Tempo der Landschaft, zieht Rauch nach hinten

export class Truemmer {
  constructor(scene, n = 90) { this.n = n; this.i = 0; this.l = Array.from({ length: n }, () => ({ t: 9, d: 1 })); this.m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat(new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.3 }), { still: true, key: 'tr' }), n); this.m.setColorAt(0, new THREE.Color()); this.m.frustumCulled = false; this.m.castShadow = true; scene.add(this.m); this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); this.V = new THREE.Vector3(); this.S = new THREE.Vector3(); }
  neu(o) { this.l[this.i] = { t: 0, d: 3, rx: Math.random() * 6, rz: Math.random() * 6, wx: (Math.random() - 0.5) * 20, wz: (Math.random() - 0.5) * 20, ...o }; this.m.setColorAt(this.i, o.f); this.m.instanceColor.needsUpdate = true; this.i = (this.i + 1) % this.n; }
  zug(dt) { this.l.forEach((p, i) => { if (p.t < p.d) { p.t += dt; p.vy -= 12 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.wx * dt; p.rz += p.wz * dt; if (p.y < 0.05) { p.y = 0.05; p.vy *= -0.35; p.vx *= 0.7; p.vz += (G.v - p.vz) * 0.35; p.wx *= 0.6; p.wz *= 0.6; } this.M.compose(this.V.set(p.x, p.y, p.z), this.Q.setFromEuler(this.E.set(p.rx, 0, p.rz)), this.S.set(p.a, 0.04, p.b)); } else this.M.makeScale(0, 0, 0); this.m.setMatrixAt(i, this.M); }); this.m.instanceMatrix.needsUpdate = true; }
}

/** Weicher Schatten direkt unter dem Fahrzeug und farbiger Lichtschein am Boden */
export class Flecken {
  constructor(scene, n, licht) { const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.c = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('kf', this.c); this.n = n;
    this.m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ ...MIX, blendSrc: THREE.SrcAlphaFactor, blendDst: licht ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: U,
      vertexShader: 'attribute vec4 kf; uniform vec2 uB; varying vec2 v; varying vec4 k; void main(){ v = position.xz * 2.0; k = kf; vec4 p = viewMatrix * instanceMatrix * vec4( position, 1.0 ); float d = max( -p.z - 14.0, 0.0 ); p.xy += uB * d * d; gl_Position = projectionMatrix * p; }',
      fragmentShader: licht ? 'varying vec2 v; varying vec4 k; void main(){ float l = length( v ), e = max( 0.0, 1.0 - l ); e *= e; if ( k.r > 1.9 ) e = smoothstep( 0.17, 0.05, abs( l - 0.8 ) ) + 0.3 * step( l, 0.8 ); gl_FragColor = vec4( k.rgb, k.a * e ); }' : 'varying vec2 v; varying vec4 k; void main(){ vec2 q = smoothstep( vec2( 1.0 ), vec2( 0.52 ), abs( v ) ); gl_FragColor = vec4( k.rgb, k.a * q.x * q.y ); }' }), n); this.m.frustumCulled = false; this.m.renderOrder = licht ? 2 : 1; scene.add(this.m); this.M = new THREE.Matrix4(); }
  beginn() { this.m.count = 0; }
  zeig(x, z, b, l, w, a, r = 0, g = 0, bl = 0, y = 0.02) { if (this.m.count >= this.n) return; const i = this.m.count++; this.M.makeRotationY(w).scale(new THREE.Vector3(b, 1, l)).setPosition(x, y, z); this.m.setMatrixAt(i, this.M); this.c.setXYZW(i, r, g, bl, a); }
  ende() { this.m.instanceMatrix.needsUpdate = this.c.needsUpdate = true; }
}

export class Bild {
  constructor(r) {
    this.r = r; const hf = { type: THREE.HalfFloatType, depthBuffer: false }; this.z = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, stencilBuffer: true }); this.k = [new THREE.WebGLRenderTarget(4, 4, hf), new THREE.WebGLRenderTarget(4, 4, hf)];
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q);
    const vs = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }', M = (f, un) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 u;\n' + f, uniforms: un, depthTest: false, depthWrite: false });
    this.hell = M('uniform sampler2D t; uniform vec2 p; void main(){ vec3 c = vec3( 0.0 ); for ( int i = 0; i < 4; i++ ) { vec2 o = vec2( i / 2 == 0 ? -1.0 : 1.0, i % 2 == 0 ? -1.0 : 1.0 ); c += min( texture2D( t, u + o * p ).rgb, vec3( 6.0 ) ); } c *= 0.25; float h = max( c.r, max( c.g, c.b ) ); gl_FragColor = vec4( c * smoothstep( 1.1, 2.0, h ), 1.0 ); }', { t: { value: null }, p: { value: new THREE.Vector2() } });
    this.weich = M('uniform sampler2D t; uniform vec2 p; void main(){ vec3 c = texture2D( t, u ).rgb * 0.2; float w = 0.2; for ( int i = 1; i < 6; i++ ) { float g = exp( -float( i * i ) / 11.0 ) * 0.2; c += ( texture2D( t, u + p * float( i ) * 1.5 ).rgb + texture2D( t, u - p * float( i ) * 1.5 ).rgb ) * g; w += 2.0 * g; } gl_FragColor = vec4( c / w, 1.0 ); }', { t: { value: null }, p: { value: new THREE.Vector2() } });
    // Alpha der Szene: 1 = Landschaft. Nur sie verwischt, vom Fluchtpunkt weg und umso stärker, je näher
    this.ende = M(`uniform sampler2D t, b; uniform vec2 fp; uniform float st, rot, zeit, vor; 
      vec3 film( vec3 x ){ x *= 0.98; return clamp( ( x * ( 2.51 * x + 0.03 ) ) / ( x * ( 2.43 * x + 0.59 ) + 0.14 ), 0.0, 1.0 ); }
      void main(){ vec4 c0 = texture2D( t, u ); vec3 c = c0.rgb; float hz = fp.y - u.y; vec2 d = ( u - fp ) * ( max( hz, 0.0 ) + 0.10 * abs( u.x - fp.x ) ) * st * vor; float dz = fract( sin( dot( gl_FragCoord.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
        if ( c0.a > 0.02 && dot( d, d ) > 2e-6 ) { vec3 s = vec3( 0.0 ); float w = 0.0; for ( int i = 0; i < 8; i++ ) { vec4 q = texture2D( t, u + d * ( ( float( i ) + dz ) / 8.0 - 0.5 ) ); float a = q.a + 0.0001; s += min( q.rgb, vec3( 8.0 ) ) * a; w += a; } c = mix( c, s / w, c0.a ); }
        c += texture2D( b, u ).rgb * 0.36; c = film( c ); c = pow( c, vec3( 1.0 / 2.2 ) );
        float l = dot( c, vec3( 0.3, 0.59, 0.11 ) ); c = mix( vec3( l ), c, 1.06 ); c = mix( c, c * c * ( 3.0 - 2.0 * c ), 0.32 ); c *= mix( vec3( 0.95, 0.99, 1.05 ), vec3( 1.04, 1.0, 0.95 ), l );
        vec2 v = u - 0.5; c *= 1.0 - dot( v, v ) * 0.42; c = mix( c, vec3( 0.55, 0.02, 0.0 ), rot * smoothstep( 0.25, 0.75, length( v ) ) ); gl_FragColor = vec4( c + ( dz - 0.5 ) * 0.012, 1.0 ); }`,
      { t: { value: null }, b: { value: null }, fp: { value: new THREE.Vector2(0.5, 0.8) }, st: { value: 0 }, rot: { value: 0 }, zeit: { value: 0 }, vor: { value: 1 } });
  }
  groesse(w, h) { this.z.setSize(w, h); for (const k of this.k) k.setSize(w >> 2, h >> 2); }
  p(m, ziel) { this.q.material = m; this.r.setRenderTarget(ziel); this.r.render(this.s, this.cam); }
  zeichne(scene, cam) { const r = this.r, k = this.k; r.setRenderTarget(this.z); r.render(scene, cam); r.info.szene = { tri: r.info.render.triangles, calls: r.info.render.calls };
    this.hell.uniforms.t.value = this.z.texture; this.hell.uniforms.p.value.set(1 / this.z.width, 1 / this.z.height); this.p(this.hell, k[0]);
    for (const [x, y] of [[1, 0], [0, 1]]) { this.weich.uniforms.t.value = k[0].texture; this.weich.uniforms.p.value.set(x / k[0].width, y / k[0].height); this.p(this.weich, k[1]); k.reverse(); }
    this.ende.uniforms.t.value = this.z.texture; this.ende.uniforms.b.value = k[0].texture; this.p(this.ende, null); }
}
