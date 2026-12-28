import * as THREE from './lib/three.js';
import { baueFigur, studio } from './figur.js?v=3';
import { Reflector } from './lib/Reflector.js?v=3';
import { RoomEnvironment } from './lib/RoomEnvironment.js?v=3';
import SPIELE from './spiele.js?v=11';

const $ = i => document.getElementById(i);
let halt = false;
const handy = matchMedia('(pointer:coarse)').matches || (navigator.maxTouchPoints > 0 && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent));
// Diese zwei Spiele zeigen ihre Handy-Tasten mit #touch auf jedem Gerät sicher an
if (handy) for (const s of SPIELE) if (/freie-stadt|motorrad-pruegelrennen/.test(s.id)) s.url += '#touch';
// Sparbetrieb für schwächere Handys und nach einem Absturz der Grafik
let spar = handy && ((navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4);
try { if (sessionStorage.getItem('halle-spar')) spar = true; } catch (_) {}
if (handy) document.documentElement.classList.add('handy');
const ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches;
if (location.hash === '#alle') location.replace('regal/#alle');
const N = SPIELE.length, RADIUS = 8.4, BOGEN = 162 * Math.PI / 180, LAUF = 6.95;
const farbe = c => new THREE.Color(c);

/* ---------- Grundlage ---------- */
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: !spar, powerPreference: 'high-performance' }); }
catch (e) { window.notfall(); throw e; }
let schaerfe = Math.min(devicePixelRatio, spar ? 1.25 : handy ? 1.6 : 2);
renderer.setPixelRatio(schaerfe);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = !spar;
$('c').addEventListener('webglcontextlost', e => {
  e.preventDefault(); halt = true; let schon = true;
  try { schon = !!sessionStorage.getItem('halle-spar'); sessionStorage.setItem('halle-spar', '1'); } catch (_) {}
  if (schon) window.notfall(); else location.reload();
});
// Ältere Grafikchips können nicht in Fließkomma-Bilder zeichnen: dann ohne Spiegelbilder
const fein = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
 renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const szene = new THREE.Scene(); szene.background = farbe('#0a1420'); szene.fog = new THREE.Fog('#0a1420', 16, 34);
if (fein) szene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture; szene.environmentIntensity = .34;
const kamera = new THREE.PerspectiveCamera(45, 1, .1, 60);

const lader = new THREE.LoadingManager();
lader.onProgress = (_, da, alle) => { $('balken').style.width = Math.round(da / alle * 100) + '%'; };
lader.onError = u => console.warn('Datei fehlt: ' + u);
const TL = new THREE.TextureLoader(lader);
const bild = u => { const t = TL.load(u); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = handy ? 4 : 8; return t; };
function leinwand(w, h, malen) { const c = document.createElement('canvas'); c.width = w; c.height = h; malen(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = handy ? 4 : 8; return t; }

/* ---------- Licht ---------- */
szene.add(new THREE.HemisphereLight('#a9c8ff', '#3a2030', fein ? .75 : 1.6));
const sonne = new THREE.DirectionalLight('#fff0dc', 1.7); sonne.position.set(2.5, 9, 6); sonne.castShadow = true;
sonne.shadow.mapSize.set(handy ? 1024 : 2048, handy ? 1024 : 2048);
Object.assign(sonne.shadow.camera, { left: -10.5, right: 10.5, top: 10, bottom: -10, near: 1, far: 24 }); sonne.shadow.bias = -.0006; sonne.shadow.normalBias = .03;
szene.add(sonne);
const naheLicht = new THREE.PointLight('#fff', 0, 5, 1.6); szene.add(naheLicht);

/* ---------- Boden: dunkler Terrazzo mit Intarsie, darüber die Spiegelung ---------- */
const zufall = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(77);
const bodenBild = leinwand(spar ? 1024 : 2048, spar ? 1024 : 2048, (g, w) => {
  g.fillStyle = '#14222f'; g.fillRect(0, 0, w, w);
  for (let i = 0; i < 9000; i++) { g.fillStyle = ['#1d3242', '#0f1b26', '#2a4353', '#3b2c3c', '#51606b'][i % 5]; const r = 1 + zufall() * 4; g.beginPath(); g.ellipse(zufall() * w, zufall() * w, r, r * (.4 + zufall() * .6), zufall() * 3, 0, 7); g.fill(); }
  g.translate(w / 2, w / 2); const e = w / 26; // 26 m Kantenlänge
  g.beginPath(); g.arc(0, 0, 4.3 * e, 0, 7); g.fillStyle = '#0c1a2c'; g.fill();
  // 90er-Teppich: Konfetti aus Zacken, Ringen und Dreiecken
  g.save(); g.clip(); const F = ['#ff5a4d', '#2fd0c0', '#ffc53a', '#4f8dff', '#ff8fb8']; g.lineCap = 'round'; g.lineJoin = 'round';
  for (let y = -4.4; y < 4.4; y += .8) for (let x = -4.4; x < 4.4; x += .8) {
    const f = F[zufall() * 5 | 0], a = zufall() * 4 | 0; g.save(); g.translate((x + zufall() * .3) * e, (y + zufall() * .3) * e); g.rotate(zufall() * 6.3); g.strokeStyle = g.fillStyle = f; g.lineWidth = .06 * e;
    g.beginPath();
    if (a === 0) { for (let i = 0; i < 5; i++) g.lineTo((i - 2) * .13 * e, (i % 2 ? .09 : -.09) * e); g.stroke(); }
    else if (a === 1) { g.arc(0, 0, .14 * e, 0, 7); g.stroke(); }
    else if (a === 2) { g.moveTo(0, -.17 * e); g.lineTo(.16 * e, .12 * e); g.lineTo(-.16 * e, .12 * e); g.fill(); }
    else { g.arc(0, 0, .22 * e, 0, 2.2); g.stroke(); }
    g.restore();
  }
  g.restore();
  for (const [r, b, f] of [[4.3, .12, '#ffc53a'], [4.55, .05, '#2fd0c0'], [6.9, .05, '#ff5a4d']]) { g.beginPath(); g.arc(0, 0, r * e, 0, 7); g.lineWidth = b * e; g.strokeStyle = f; g.stroke(); }
});
const boden = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), new THREE.MeshStandardMaterial({ map: bodenBild, roughness: .5, metalness: .05 }));
boden.rotation.x = -Math.PI / 2; boden.receiveShadow = true; boden.name = 'boden'; szene.add(boden);
const spiegel = new Reflector(new THREE.PlaneGeometry(26, 26), {
  textureWidth: handy ? 512 : 1024, textureHeight: handy ? 512 : 1024, multisample: handy ? 0 : 4, clipBias: .003,
  shader: {
    name: 'Bodenspiegel', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
    vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vP; void main(){ vUv=textureMatrix*vec4(position,1.); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform sampler2D tDiffuse; varying vec4 vUv; varying vec3 vP;
      void main(){ vec2 u=vUv.xy/vUv.w; vec3 s=vec3(0.); float d=.0022;
        for(int i=-2;i<=2;i++) for(int j=-1;j<=1;j++) s+=texture2D(tDiffuse,u+vec2(float(i)*d,float(j)*d*1.6)).rgb; s/=15.;
        float blick=1.-max(dot(normalize(cameraPosition-vP),vec3(0.,1.,0.)),0.);
        float teppich=smoothstep(4.2,4.4,length(vP.xz));
        gl_FragColor=vec4(s*(.10+.42*blick*blick)*mix(.25,1.,teppich),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }
});
spiegel.visible = fein && !spar; spiegel.rotation.x = -Math.PI / 2; spiegel.position.y = .004;
Object.assign(spiegel.material, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); szene.add(spiegel);

/* ---------- Wand, Neon, Schild ---------- */
const wandBild = leinwand(1024, 512, (g, w, h) => {
  const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, '#0b1622'); v.addColorStop(.45, '#17324a'); v.addColorStop(1, '#0f2233'); g.fillStyle = v; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 16; i++) { g.fillStyle = '#0008'; g.fillRect(i * 64, 0, 5, h); g.fillStyle = '#ffffff10'; g.fillRect(i * 64 + 5, 0, 2, h); }
});
wandBild.wrapS = THREE.RepeatWrapping; wandBild.repeat.set(7, 1);
const wand = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 6.4, 96, 1, true, 0, Math.PI * 2), new THREE.MeshStandardMaterial({ map: wandBild, side: THREE.BackSide, roughness: .75 }));
wand.position.y = 3.2; szene.add(wand);
const neon = (c, st = 1) => new THREE.MeshBasicMaterial({ color: farbe(c).multiplyScalar(st), toneMapped: false });
const glanz = leinwand(128, 128, g => { const v = g.createRadialGradient(64, 64, 0, 64, 64, 64); v.addColorStop(0, '#fff'); v.addColorStop(.35, '#777'); v.addColorStop(.7, '#1c1c1c'); v.addColorStop(1, '#000'); g.fillStyle = v; g.fillRect(0, 0, 128, 128); });
const schein = (c, o) => new THREE.MeshBasicMaterial({ map: glanz, color: c, opacity: o, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
for (const [y, c] of [[3.1, '#2fd0c0'], [5.95, '#ff5a4d']]) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(10.85, .035, 8, 160), neon(c, 1.25)); ring.rotation.x = -Math.PI / 2; ring.position.y = y; szene.add(ring);
  const hof = new THREE.Mesh(new THREE.CylinderGeometry(10.8, 10.8, 1.5, 96, 1, true, 0, Math.PI * 2), new THREE.MeshBasicMaterial({ map: leinwand(4, 128, (g) => { const v = g.createLinearGradient(0, 0, 0, 128); v.addColorStop(0, '#000'); v.addColorStop(.5, '#777'); v.addColorStop(1, '#000'); g.fillStyle = v; g.fillRect(0, 0, 4, 128); }), color: c, side: THREE.BackSide, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false })); hof.position.y = y; szene.add(hof);
}
const schildBild = bild('schild.webp'); schildBild.wrapS = THREE.RepeatWrapping; schildBild.repeat.x = -1;
const schildMat = new THREE.MeshBasicMaterial({ map: schildBild, side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
const schild = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 10.5, 2.35, 48, 1, true, Math.PI - .55, 1.1), schildMat); schild.position.y = 4.5; szene.add(schild);

/* ---------- Automaten ---------- */
// Seitenprofil: x = Tiefe (vorn positiv), y = Höhe
const AUSSEN = [[-.45, 0], [.4, 0], [.4, .92], [.62, 1], [.62, 1.11], [.31, 1.21], [.13, 1.86], [.43, 2], [.43, 2.34], [-.45, 2.34]];
const INNEN = [[-.44, .02], [.35, .02], [.35, .92], [.58, 1], [.58, 1.07], [.25, 1.17], [.06, 1.87], [.37, 2.02], [.37, 2.32], [-.44, 2.32]];
const form = p => { const s = new THREE.Shape(); p.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return s; };
const seiteGeo = new THREE.ExtrudeGeometry(form(AUSSEN), { depth: .05, bevelEnabled: false });
{ const uv = seiteGeo.attributes.uv, p = seiteGeo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + .45) / 1.07, p.getY(i) / 2.34); seiteGeo.rotateY(-Math.PI / 2); }
const rumpfGeo = new THREE.ExtrudeGeometry(form(INNEN), { depth: 1.22, bevelEnabled: false }); rumpfGeo.rotateY(-Math.PI / 2); rumpfGeo.translate(.61, 0, 0);
function platte([z1, y1], [z2, y2], breite, raus = .004, rand = 0) { // Fläche entlang einer Profilkante
  const l = Math.hypot(z2 - z1, y2 - y1), g = new THREE.PlaneGeometry(breite, l - rand * 2), m = new THREE.Object3D(), w = Math.atan2(z2 - z1, y2 - y1);
  m.rotation.x = w; m.position.set(0, (y1 + y2) / 2 - Math.sin(w) * raus * 0 , (z1 + z2) / 2); m.updateMatrix(); g.applyMatrix4(m.matrix);
  g.translate(0, -Math.sin(w) * raus, Math.cos(w) * raus); return g;
}
const G = {
  schirm: platte(INNEN[5], INNEN[6], 1.02, .012, .035), rahmen: platte(INNEN[5], INNEN[6], 1.2, .006),
  titel: platte([.37, 2.03], [.37, 2.31], 1.2, .008), pult: platte(INNEN[4], INNEN[5], 1.2, .006), front: platte([.35, .06], [.35, .9], 1.18, .005),
  knauf: new THREE.SphereGeometry(.042, 16, 12), stiel: new THREE.CylinderGeometry(.011, .011, .11, 8), knopf: new THREE.CylinderGeometry(.027, .03, .022, 16),
  klappe: new THREE.BoxGeometry(.42, .4, .03), schlitz: new THREE.BoxGeometry(.07, .1, .02), boden: new THREE.PlaneGeometry(3.1, 2.7), hof: new THREE.PlaneGeometry(2.6, 2.1)
};
const M = { schwarz: new THREE.MeshStandardMaterial({ color: '#10141a', roughness: .42, metalness: .15 }), metall: new THREE.MeshStandardMaterial({ color: '#59636e', roughness: .35, metalness: .75 }), matt: new THREE.MeshStandardMaterial({ color: '#06080b', roughness: .8 }) };
const titelBild = bild('titel.webp?v=9');
const SCHIRM_V = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const SCHIRM_F = `uniform sampler2D map; uniform float t, an, s; varying vec2 vUv;
  void main(){ vec2 c=vUv*2.-1.; c*=1.+dot(c,c)*.035; if(abs(c.x)>1.||abs(c.y)>1.){ gl_FragColor=vec4(0.,0.,0.,1.); return; }
    vec2 u=c*.5+.5; float z=.86; vec2 v=u*z+vec2((1.-z)*(.5+.5*sin(t*.23+s)),(1.-z)*(.5+.5*cos(t*.19+s*2.)));
    vec3 f=vec3(texture2D(map,v+vec2(.0016,0.)).r,texture2D(map,v).g,texture2D(map,v-vec2(.0016,0.)).b);
    f*=.86+.14*sin(u.y*330.); f*=1.-.42*pow(length(c)*.72,3.); f+=.05*smoothstep(.06,0.,abs(fract(u.y+t*.11+s)-.5));
    gl_FragColor=vec4(f*(.85+an*.55),1.);
    #include <colorspace_fragment>
  }`;
const automaten = [], treffer = [];
SPIELE.forEach((sp, i) => {
  const a = -BOGEN / 2 + BOGEN * i / (N - 1), g = new THREE.Group(), akz = farbe(sp.akz), hell = akz.clone().lerp(farbe('#fff'), .15);
  g.position.set(Math.sin(a) * RADIUS, 0, -Math.cos(a) * RADIUS); g.rotation.y = -a;
  const m = (geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); g.add(o); return o; };
  const seite = new THREE.MeshStandardMaterial({ map: bild('seite/' + sp.id + '.webp'), roughness: .38 }), kante = neon(akz, 1.05);
  for (const x of [-.61, .66]) { const o = m(seiteGeo, [seite, kante], x); o.castShadow = o.receiveShadow = true; }
  m(rumpfGeo, M.schwarz).castShadow = true;
  const ton = new THREE.MeshStandardMaterial({ color: farbe(sp.ton).lerp(farbe('#fff'), .07), roughness: .4 });
  m(G.front, ton).receiveShadow = true; m(G.pult, ton); m(G.rahmen, M.matt);
  const schirm = new THREE.ShaderMaterial({ uniforms: { map: { value: bild('schirm/' + sp.id + '.webp') }, t: { value: 0 }, an: { value: 0 }, s: { value: i * 1.7 } }, vertexShader: SCHIRM_V, fragmentShader: SCHIRM_F }); m(G.schirm, schirm);
  const tg = G.titel.clone(), uv = tg.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / N);
  const titel = new THREE.MeshBasicMaterial({ map: titelBild, toneMapped: false }); m(tg, titel);
  // Steuerpult
  const py = z => 1.07 + (.58 - z) / .33 * .1;
  m(G.stiel, M.metall, -.33, py(.42) + .05, .42); m(G.knauf, new THREE.MeshStandardMaterial({ color: '#ff4336', roughness: .25 }), -.33, py(.42) + .12, .42);
  [[.02, .47], [.14, .42], [.27, .41], [.05, .35], [.17, .3], [.3, .29]].forEach(([x, z], k) => { const c = k % 2 ? farbe('#fff') : hell; const o = m(G.knopf, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .35, roughness: .3 }), x, py(z) + .012, z); o.rotation.x = .29; });
  // Münzklappe
  m(G.klappe, M.metall, 0, .4, .362); for (const x of [-.09, .09]) m(G.schlitz, neon('#ff5a2c', 1.1), x, .46, .378);
  // Lichtschein auf Boden und vor dem Schirm
  const bs = schein(hell, .32), licht = m(G.boden, bs, 0, .012, 1.35); licht.rotation.x = -Math.PI / 2;
  const hs = schein(hell, .1); m(G.hof, hs, 0, 1.62, .5);
  const kasten = m(new THREE.BoxGeometry(1.45, 2.4, 1.2), new THREE.MeshBasicMaterial({ visible: false }), 0, 1.2, .08); kasten.userData.i = i; treffer.push(kasten);
  szene.add(g); g.updateMatrixWorld(true);
  automaten.push({ sp, a, g, schirm, titel, bs, hs, an: 0, stand: new THREE.Vector3(.92, 0, 1.5).applyMatrix4(g.matrixWorld) });
});

/* ---------- Discokugel ---------- */
const kugel = new THREE.Mesh(new THREE.IcosahedronGeometry(.42, 4), new THREE.MeshStandardMaterial({ color: '#dfe8f0', metalness: 1, roughness: .12, flatShading: true, envMapIntensity: 5 })); kugel.position.set(0, 5.1, -1.5); szene.add(kugel);
const punkte = new THREE.Mesh(new THREE.CircleGeometry(7.2, 48), new THREE.MeshBasicMaterial({ transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false, map: leinwand(1024, 1024, (g, w) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, w); for (let r = 1; r < 9; r++) for (let k = 0; k < r * 6; k++) { const w2 = (k + (r % 2) * .5) / (r * 6) * 6.283, x = 512 + Math.cos(w2) * r * 58, y = 512 + Math.sin(w2) * r * 58; const v = g.createRadialGradient(x, y, 0, x, y, 13); v.addColorStop(0, ['#ffe9c9', '#bff5ee', '#ffd0c9'][k % 3]); v.addColorStop(1, '#0000'); g.fillStyle = v; g.fillRect(x - 14, y - 14, 28, 28); } }) })); punkte.rotation.x = -Math.PI / 2; punkte.position.y = .016; szene.add(punkte);

/* ---------- Figur ---------- */
const figur = new THREE.Group(); figur.position.set(0, 0, 3.2); figur.rotation.y = Math.PI; szene.add(figur);
let robo, roboArt = '';
const env = fein ? studio(renderer) : null;
const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({ color: '#000', alphaMap: glanz, transparent: true, opacity: .55, depthWrite: false })); blob.rotation.x = -Math.PI / 2; blob.position.y = .02; figur.add(blob);
function waehle(art) { if (art === roboArt) return; roboArt = art; if (robo) figur.remove(robo.gruppe); robo = baueFigur(art, env, handy); figur.add(robo.gruppe); robo.farbe(nah >= 0 ? SPIELE[nah].akz : '#ffc53a'); robo.geste('Wave'); }
const mach = n => robo.geste(n);

/* ---------- Steuerung ---------- */
const tasten = {}, stick = { x: 0, y: 0 }, RICHTUNG = { ArrowUp: 'v', KeyW: 'v', ArrowDown: 'z', KeyS: 'z', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
let ziel = null, zielNr = -1, nah = -1, ruhe = 0, auto = false, vorschau = 0;
const wach = () => { ruhe = 0; if (auto) { auto = false; ziel = null; zielNr = -1; } };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const k = RICHTUNG[e.code];
  if (k) { e.preventDefault(); wach(); tasten[k] = 1; ziel = null; }
  else if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat && !/^(A|BUTTON)$/.test(document.activeElement.tagName) && nah >= 0) { e.preventDefault(); wach(); $('los').click(); }
});
addEventListener('keyup', e => { const k = RICHTUNG[e.code]; if (k) tasten[k] = 0; });
addEventListener('blur', () => { for (const k in tasten) tasten[k] = 0; });
{ const s = $('stick'), kn = s.firstElementChild; let id = null;
  const zieh = e => { const r = s.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 46, y = (e.clientY - r.top - r.height / 2) / 46; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; kn.style.transform = `translate(${x * 38}px,${y * 38}px)`; };
  s.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; s.setPointerCapture(id); wach(); ziel = null; zieh(e); });
  s.addEventListener('pointermove', e => { if (e.pointerId === id) { ruhe = 0; zieh(e); } });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) s.addEventListener(t, () => { id = null; stick.x = stick.y = 0; kn.style.transform = ''; }); }
const strahl = new THREE.Raycaster(), maus = new THREE.Vector2();
const treffe = e => { maus.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); strahl.setFromCamera(maus, kamera); return strahl.intersectObjects([...treffer, boden], false)[0]; };
let druck = null;
$('c').addEventListener('pointerdown', e => { druck = [e.clientX, e.clientY]; });
$('c').addEventListener('pointerup', e => {
  if (!druck || Math.hypot(e.clientX - druck[0], e.clientY - druck[1]) > 14) return; druck = null; const t = treffe(e); if (!t) return; wach();
  if (t.object === boden) { ziel = t.point.clone().setY(0); klemme(ziel); zielNr = -1; }
  else { const i = t.object.userData.i; if (i === nah && !ziel) $('los').click(); else gehZu(i); }
});
$('c').addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const t = treffe(e); $('c').style.cursor = t && t.object !== boden ? 'pointer' : 'default'; } });
const gehZu = i => { zielNr = (i + N) % N; ziel = automaten[zielNr].stand.clone(); };
const weiter = d => { wach(); const von = zielNr >= 0 ? zielNr : nah; gehZu(von < 0 ? (d > 0 ? 5 : 4) : von + d); };
$('vor').onclick = () => weiter(-1); $('nach').onclick = () => weiter(1);
$('zufall').onclick = () => { wach(); gehZu(Math.random() * N | 0); $('c').focus({ preventScroll: true }); };
$('los').addEventListener('click', () => mach('ThumbsUp'));
function klemme(p) { const l = Math.hypot(p.x, p.z); if (l > LAUF) { p.x *= LAUF / l; p.z *= LAUF / l; } if (p.z > 3.6) p.z = 3.6; }

function tafel(i) {
  nah = i; const l = $('los');
  if (i < 0) { $('name').textContent = 'Such dir ein Spiel aus'; $('satz').textContent = 'Tipp einen Automaten an oder lauf selbst hin.'; l.hidden = true; $('zufall').hidden = false; return; }
  const s = SPIELE[i]; $('name').textContent = s.t; $('satz').textContent = s.satz; l.href = s.url; l.hidden = false; $('zufall').hidden = true; l.setAttribute('aria-label', s.t + ' spielen');
  document.documentElement.style.setProperty('--akz', s.akz); document.documentElement.style.setProperty('--at', s.at);
}

/* ---------- Ablauf ---------- */
const tempo = new THREE.Vector3(), wunsch = new THREE.Vector3(), blick = new THREE.Vector3(0, 1.4, 0), kpos = new THREE.Vector3(0, 3.4, 11), v = new THREE.Vector3(), kfarbe = farbe('#ffc53a'); let zeit = 0, schwenk = 0;
const glatt = (r, dt) => 1 - Math.exp(-r * dt);
function schritt(dt) {
  zeit += dt; ruhe += dt; const p = figur.position;
  // Ohne Eingabe bummelt der Roboter selbst durch die Halle
  if (!ruhig && ruhe > 14 && !ziel) { vorschau -= dt; if (vorschau <= 0) { auto = true; let i; do i = Math.random() * N | 0; while (i === nah); gehZu(i); vorschau = 6; } }
  wunsch.set((tasten.r || 0) - (tasten.l || 0) + stick.x, 0, (tasten.z || 0) - (tasten.v || 0) + stick.y);
  if (wunsch.lengthSq() > .02) { if (wunsch.lengthSq() > 1) wunsch.normalize(); wunsch.multiplyScalar(4.6); ziel = null; zielNr = -1; }
  else if (ziel) { wunsch.subVectors(ziel, p).setY(0); const d = wunsch.length(); if (d < .07) { ziel = null; wunsch.set(0, 0, 0); if (auto) mach(Math.random() < .5 ? 'Yes' : 'ThumbsUp'); } else wunsch.multiplyScalar(Math.min(auto ? 2 : 4.6, d * 5) / d); }
  else wunsch.set(0, 0, 0);
  tempo.lerp(wunsch, glatt(11, dt)); p.addScaledVector(tempo, dt); klemme(p);
  const v0 = tempo.length();
  // Nächster Automat
  let n = -1, best = 1.7; automaten.forEach((a, i) => { const d = Math.hypot(a.stand.x - p.x, a.stand.z - p.z); if (d < best) { best = d; n = i; } });
  if (n !== nah) tafel(n);
  let dreh = null, kurve = 0; if (v0 > .35) dreh = Math.atan2(tempo.x, tempo.z); else if (nah >= 0) { const g = automaten[nah].g.position; dreh = Math.atan2(g.x - p.x, g.z - p.z); }
  if (dreh !== null) { let d = (dreh - figur.rotation.y) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; kurve = Math.max(-1, Math.min(1, d * 1.5)); figur.rotation.y += d * glatt(12, dt); }
  robo.farbe(nah >= 0 ? SPIELE[nah].akz : '#ffc53a'); robo.schritt(dt, v0, kurve);
  automaten.forEach((a, i) => {
    a.an += ((i === nah ? 1 : 0) - a.an) * glatt(6, dt); a.schirm.uniforms.t.value = zeit; a.schirm.uniforms.an.value = a.an;
    a.titel.color.setScalar(.95 + a.an * .3); a.bs.opacity = .3 + a.an * .4; a.hs.opacity = .09 + a.an * .1;
  });
  if (nah >= 0) { const a = automaten[nah]; naheLicht.color.set(SPIELE[nah].akz).lerp(farbe('#fff'), .4); v.set(Math.sin(a.a) * (RADIUS - 1), 1.7, -Math.cos(a.a) * (RADIUS - 1)); naheLicht.position.copy(v); naheLicht.intensity += (5 - naheLicht.intensity) * glatt(5, dt); } else naheLicht.intensity *= 1 - glatt(5, dt);
  if (!ruhig) { kugel.rotation.y += dt * .35; punkte.rotation.z += dt * .06; schildMat.color.setScalar(zeit % 9 < .12 || (zeit % 9 > .2 && zeit % 9 < .26) ? .45 : 1); }
  // Kamera: bleibt hinter der Figur, dreht vor einem Automaten nur leicht mit
  const hoch = innerWidth / innerHeight < .8, dicht = nah >= 0 && v0 < 1.2;
  schwenk += ((dicht ? automaten[nah].a * .62 : 0) - schwenk) * glatt(2.2, dt);
  const ab = dicht ? (hoch ? 4.7 : 4.1) : (hoch ? 6.6 : 5.9), hoehe = dicht ? 2.35 : 3.15;
  v.set(p.x * .94 - Math.sin(schwenk) * ab, hoehe, p.z + Math.cos(schwenk) * ab); if (dicht) { const g = automaten[nah].g.position; v.x += (g.x * .8 - p.x) * .55; v.z += (g.z * .8 - p.z) * .55; } if (v.length() > 10.4) v.multiplyScalar(10.4 / v.length()); kpos.lerp(v, glatt(3.2, dt));
  v.set(p.x + Math.sin(schwenk) * 1.6, dicht ? (hoch ? 1.05 : 1.2) : 1.35, p.z - Math.cos(schwenk) * 1.6); if (dicht) v.lerp(automaten[nah].g.position.clone().setY(hoch ? .85 : 1.2), .72);
  blick.lerp(v, glatt(4, dt)); kamera.position.copy(kpos); kamera.lookAt(blick);
}
waehle('arcade');
function groesse() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(schaerfe); renderer.setSize(w, h, false); kamera.aspect = w / h; kamera.fov = w / h < .8 ? 58 : 46; kamera.updateProjectionMatrix(); }
addEventListener('resize', groesse); groesse();
let letzte = 0, bilder = 0, summe = 0, fertig = false;
function lauf(t) {
  if (halt) return; requestAnimationFrame(lauf); const roh = (t - letzte) / 1000; letzte = t; if (!fertig || document.hidden) return;
  schritt(Math.min(roh, .05)); renderer.render(szene, kamera);
  // Läuft es zäh, wird schrittweise gespart
  if (roh < 2 && ++bilder > 5) {
    summe += roh; const n = bilder - 5; if (n < 60 && summe < 1.5) return; const fps = n / summe; bilder = summe = 0; if (fps > 40) return;
    if (fps < 22 && (spiegel.visible || renderer.shadowMap.enabled)) { spiegel.visible = false; sonne.castShadow = false; renderer.shadowMap.enabled = false; schaerfe = Math.min(schaerfe, 1.25); groesse(); }
    else if (schaerfe > 1) { schaerfe = Math.max(1, schaerfe - .35); groesse(); } else if (spiegel.visible) spiegel.visible = false; else if (schaerfe > .7) { schaerfe = .7; groesse(); }
  }
}
let offen = false;
lader.onLoad = () => {
  if (offen) return; offen = true; schritt(0); for (let i = 0; i < 60; i++) schritt(.016); $('info').textContent = 'Gleich geht es los';
  const los = () => { if (fertig) return; try { renderer.render(szene, kamera); } catch (e) { window.notfall(); throw e; } fertig = window.halleFertig = true; $('laden').classList.add('weg'); setTimeout(() => $('laden').remove(), 700); mach('Wave'); ausHash(); };
  renderer.compileAsync(szene, kamera).then(los, los); setTimeout(los, 6000);
};
// Direktlink wie /#year-one: der Roboter läuft gleich zu diesem Automaten
function ausHash() { const i = SPIELE.findIndex(s => '#' + s.id === location.hash); if (i >= 0) { wach(); gehZu(i); } }
addEventListener('hashchange', ausHash);
requestAnimationFrame(lauf);
globalThis.HALLE = { lage: () => ({ handy, spar, fein, schaerfe, spiegel: spiegel.visible, schatten: renderer.shadowMap.enabled }), schritt, waehle, szene, kamera, gehZu, figur, automaten, bild: () => renderer.render(szene, kamera), info: renderer.info, anhalten: () => { halt = true; }, tasten, ruhe: s => { ruhe = s; } };
