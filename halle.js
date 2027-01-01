import * as THREE from './lib/three.js';
import { baueFigur, studio } from './figur.js?v=3';
import { Reflector } from './lib/Reflector.js?v=3';
import { RoomEnvironment } from './lib/RoomEnvironment.js?v=3';
import SPIELE from './spiele.js?v=16';
import { heim, hinweis } from './app.js?v=1';
import { codeFrage } from './schloss.js?v=1';

const $ = i => document.getElementById(i);
let halt = false;
const handy = matchMedia('(pointer:coarse)').matches || (navigator.maxTouchPoints > 0 && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent));
// Diese zwei Spiele zeigen ihre Handy-Tasten mit #touch auf jedem Gerät sicher an
if (handy) for (const s of SPIELE) if (/motorrad-pruegelrennen/.test(s.id)) s.url += '#touch';
// Sparbetrieb für schwächere Handys und nach einem Absturz der Grafik
let spar = handy && ((navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4);
try { if (sessionStorage.getItem('halle-spar')) spar = true; } catch (_) {}
if (handy) document.documentElement.classList.add('handy');
const ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches;
if (location.hash === '#alle') location.replace('regal/#alle');
const N = SPIELE.length, RADIUS = 8.4, GRAD = Math.PI / 180, LAUF = 6.95;
// zwei Räume: k = Kinderhalle, e = Nachthalle für Erwachsene (nur mit Code)
let raum = 'k', schnitt = false; const HALLE_ = { k: new THREE.Group(), e: new THREE.Group() }; HALLE_.e.visible = false;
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
let bild = u => { const t = TL.load(u); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = handy ? 4 : 8; return t; };
function leinwand(w, h, malen) { const c = document.createElement('canvas'); c.width = w; c.height = h; malen(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = handy ? 4 : 8; return t; }

/* ---------- Licht ---------- */
szene.add(new THREE.HemisphereLight('#a9c8ff', '#3a2030', fein ? .75 : 1.6));
const himmel = szene.children.at(-1), sonne = new THREE.DirectionalLight('#fff0dc', 1.7); sonne.position.set(2.5, 9, 6); sonne.castShadow = true;
sonne.shadow.mapSize.set(handy ? 1024 : 2048, handy ? 1024 : 2048);
Object.assign(sonne.shadow.camera, { left: -10.5, right: 10.5, top: 10, bottom: -10, near: 1, far: 24 }); sonne.shadow.bias = -.0006; sonne.shadow.normalBias = .03;
szene.add(sonne, HALLE_.k, HALLE_.e);
const naheLicht = new THREE.PointLight('#fff', 0, 5, 1.6); szene.add(naheLicht);

/* ---------- Boden: Spielteppich oder Parkett, darüber die Spiegelung ---------- */
const boden = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), new THREE.MeshStandardMaterial({ map: bild('raum/boden_k.webp'), color: '#cfcfcf', roughness: .7, metalness: .05 }));
boden.rotation.x = -Math.PI / 2; boden.receiveShadow = true; boden.name = 'boden'; szene.add(boden);
const spiegel = new Reflector(new THREE.PlaneGeometry(26, 26), {
  textureWidth: handy ? 512 : 1024, textureHeight: handy ? 512 : 1024, multisample: handy ? 0 : 4, clipBias: .003,
  shader: {
    name: 'Bodenspiegel', uniforms: { st: { value: .5 }, color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
    vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vP; void main(){ vUv=textureMatrix*vec4(position,1.); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform float st; uniform sampler2D tDiffuse; varying vec4 vUv; varying vec3 vP;
      void main(){ vec2 u=vUv.xy/vUv.w; vec3 s=vec3(0.); float d=.0022;
        for(int i=-2;i<=2;i++) for(int j=-1;j<=1;j++) s+=texture2D(tDiffuse,u+vec2(float(i)*d,float(j)*d*1.6)).rgb; s/=15.;
        float blick=1.-max(dot(normalize(cameraPosition-vP),vec3(0.,1.,0.)),0.);
        float teppich=smoothstep(4.2,4.4,length(vP.xz));
        gl_FragColor=vec4(s*st*(.10+.42*blick*blick)*mix(.25,1.,teppich),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }
});
spiegel.visible = fein && !spar; spiegel.rotation.x = -Math.PI / 2; spiegel.position.y = .004;
Object.assign(spiegel.material, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); szene.add(spiegel);

/* ---------- Wände, Neon, Schilder ---------- */
const neon = (c, st = 1) => new THREE.MeshBasicMaterial({ color: farbe(c).multiplyScalar(st), toneMapped: false });
const glanz = leinwand(128, 128, g => { const v = g.createRadialGradient(64, 64, 0, 64, 64, 64); v.addColorStop(0, '#fff'); v.addColorStop(.35, '#777'); v.addColorStop(.7, '#1c1c1c'); v.addColorStop(1, '#000'); g.fillStyle = v; g.fillRect(0, 0, 128, 128); });
const schein = (c, o) => new THREE.MeshBasicMaterial({ map: glanz, color: c, opacity: o, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
const hofBild = leinwand(4, 128, g => { const v = g.createLinearGradient(0, 0, 0, 128); v.addColorStop(0, '#000'); v.addColorStop(.5, '#777'); v.addColorStop(1, '#000'); g.fillStyle = v; g.fillRect(0, 0, 4, 128); });
const rohr = (r, h, von = 0, w = Math.PI * 2) => new THREE.CylinderGeometry(r, r, h, 96, 1, true, von, w);
function ring(wo, y, c, st = 1.25, hofO = .5) {
  const o = new THREE.Mesh(new THREE.TorusGeometry(10.85, .035, 8, 160), neon(c, st)); o.rotation.x = -Math.PI / 2; o.position.y = y; HALLE_[wo].add(o);
  if (hofO) { const hof = new THREE.Mesh(rohr(10.8, 1.5), new THREE.MeshBasicMaterial({ map: hofBild, color: c, side: THREE.BackSide, transparent: true, opacity: hofO, blending: THREE.AdditiveBlending, depthWrite: false })); hof.position.y = y; HALLE_[wo].add(hof); }
}
const schildMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
const schildBild = { k: bild('raum/schild_k.webp') }; const spiegle = t => { t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; return t; }; schildMat.map = spiegle(schildBild.k);
const schild = new THREE.Mesh(rohr(10.5, 1.5, Math.PI - .345, .69), schildMat); schild.position.y = 4.62; szene.add(schild);
// Kinderhalle: gemalte Landschaft unter blauem Himmel
{ const t = bild('raum/wand_k.webp'); t.wrapS = THREE.RepeatWrapping; t.repeat.set(-2, 1); t.offset.x = .5;
  const w = new THREE.Mesh(rohr(11, 6.4), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: .42, side: THREE.BackSide, roughness: .85 })); w.position.y = 3.2; HALLE_.k.add(w); ring('k', 6.05, '#ffd23f', 1.2, .35); }
/** Licht und Luft je Raum */
const STIMMUNG = {
  k: { grund: '#2b62c4', nah: 20, weit: 46, him: ['#dcecff', '#6a8f6a', 1.25], so: ['#fff1d6', 1.95], umg: .5, spiegel: .26, bel: 1.0 },
  e: { grund: '#0b0408', nah: 14, weit: 34, him: ['#c89ab0', '#3a1410', .62], so: ['#ffcf9e', 1.25], umg: .36, spiegel: 1.0, bel: 1.12 } };
function stimmung(r) { const s = STIMMUNG[r]; szene.background.set(s.grund); szene.fog.color.set(s.grund); szene.fog.near = s.nah; szene.fog.far = s.weit; himmel.color.set(s.him[0]); himmel.groundColor.set(s.him[1]); himmel.intensity = s.him[2] * (fein ? 1 : 1.8); sonne.color.set(s.so[0]); sonne.intensity = s.so[1]; szene.environmentIntensity = s.umg; spiegel.material.uniforms.st.value = s.spiegel; renderer.toneMappingExposure = s.bel; }
stimmung('k');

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
const titelBild = bild('titel.webp?v=12'), sicht = new THREE.MeshBasicMaterial({ visible: false });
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
function automat(sp, i, a, wo) {
  const g = new THREE.Group(), akz = farbe(sp.akz), hell = akz.clone().lerp(farbe('#fff'), .15);
  g.position.set(Math.sin(a) * RADIUS, 0, -Math.cos(a) * RADIUS); g.rotation.y = -a;
  const m = (geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); g.add(o); return o; };
  const seite = new THREE.MeshStandardMaterial({ map: bild('seite/' + sp.id + '.webp?v=2'), roughness: .38 }), kante = neon(akz, 1.05);
  for (const x of [-.61, .66]) { const o = m(seiteGeo, [seite, kante], x); o.castShadow = o.receiveShadow = true; }
  m(rumpfGeo, M.schwarz).castShadow = true;
  const ton = new THREE.MeshStandardMaterial({ color: farbe(sp.ton).lerp(farbe('#fff'), .07), roughness: .4 });
  m(G.front, ton).receiveShadow = true; m(G.pult, ton); m(G.rahmen, M.matt);
  const schirm = new THREE.ShaderMaterial({ uniforms: { map: { value: bild('schirm/' + sp.id + '.webp?v=2') }, t: { value: 0 }, an: { value: 0 }, s: { value: i * 1.7 } }, vertexShader: SCHIRM_V, fragmentShader: SCHIRM_F }); m(G.schirm, schirm);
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
  const kasten = m(new THREE.BoxGeometry(1.45, 2.4, 1.2), sicht, 0, 1.2, .08); kasten.userData.i = automaten.length; treffer.push(kasten);
  HALLE_[wo].add(g); g.updateMatrixWorld(true);
  automaten.push({ sp, raum: wo, a, g, schirm, titel, bs, hs, an: 0, stand: new THREE.Vector3(.92, 0, 1.5).applyMatrix4(g.matrixWorld) });
}

/* ---------- Türen zwischen den Räumen ---------- */
const TUER = {}, schmuck = { k: [], e: [] }, V3 = (x, y, z) => new THREE.Vector3(x, y, z), messing = new THREE.MeshStandardMaterial({ color: '#d9a24a', roughness: .24, metalness: .95 });
const flaeche = (g, w, h, mat, x, y, z) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); o.position.set(x, y, z); g.add(o); return o; };
/** wo = Raum, in dem die Tür steht; sie führt in den anderen */
function tuer(wo, a, sp, bilder) {
  const nach = wo === 'k' ? 'e' : 'k', dunkel = nach === 'e', g = new THREE.Group(); g.position.set(Math.sin(a) * 10.9, 0, -Math.cos(a) * 10.9); g.rotation.y = -a; HALLE_[wo].add(g);
  const B = 1.02, HO = 2.5, form2 = new THREE.Shape(); [[-1.55, 0], [-1.55, 3.5], [1.55, 3.5], [1.55, 0], [B, 0], [B, HO], [-B, HO], [-B, 0]].forEach(([x, y], i) => i ? form2.lineTo(x, y) : form2.moveTo(x, y)); form2.closePath();
  const rahmen = new THREE.Mesh(new THREE.ExtrudeGeometry(form2, { depth: 1, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }), new THREE.MeshStandardMaterial(dunkel ? { color: '#17131a', roughness: .38, metalness: .6 } : { color: '#ffb52e', roughness: .5 })); rahmen.castShadow = rahmen.receiveShadow = true; g.add(rahmen);
  const tiefe = new THREE.MeshBasicMaterial({ map: bilder.gang, toneMapped: false }); flaeche(g, B * 2, HO, tiefe, 0, HO / 2, .1);
  // Neonrohr um die Öffnung
  const R = [[B + .13, 0], [B + .13, HO + .13], [-B - .13, HO + .13], [-B - .13, 0]], NF = dunkel ? ['#ff2848', '#ff2848', '#ff2848'] : ['#4fc3ff', '#ff5a5f', '#5ae07a'];
  for (let i = 0; i < 3; i++) { const [x0, y0] = R[i], [x1, y1] = R[i + 1], l = Math.hypot(x1 - x0, y1 - y0), o = new THREE.Mesh(new THREE.CapsuleGeometry(.024, l - .05, 4, 10), neon(NF[i], 1.5)); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, 1.05); if (i === 1) o.rotation.z = Math.PI / 2; g.add(o); }
  // Schild über der Tür
  flaeche(g, 2.9, .74, new THREE.MeshStandardMaterial({ color: dunkel ? '#080509' : '#0c1a52', roughness: .6 }), 0, 3.06, 1.034);
  flaeche(g, 2.8, .7, new THREE.MeshBasicMaterial({ map: bilder.schild, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), 0, 3.06, 1.045);
  // Zwei Flügel, die nach vorn aufschwingen
  const fluegel = [-1, 1].map(s => { const f = new THREE.Group(); f.position.set(s * B, 0, .82); g.add(f); const holz = new THREE.Mesh(new THREE.BoxGeometry(B - .01, HO - .02, .08), new THREE.MeshStandardMaterial(dunkel ? { color: '#2a0c10', roughness: .5 } : { color: s < 0 ? '#2f8fe8' : '#35b76a', roughness: .5 })); holz.position.set(-s * B / 2, HO / 2, 0); holz.castShadow = true; f.add(holz);
    if (dunkel) { for (const z of [.046, -.046]) { const p = flaeche(f, B - .12, HO - .16, bilder.leder, -s * B / 2, HO / 2, z); if (z < 0) p.rotation.y = Math.PI; } for (const [w, h, x, y] of [[B - .04, .05, 0, .05], [B - .04, .05, 0, HO - .05], [.05, HO - .06, -.485, HO / 2], [.05, HO - .06, .485, HO / 2]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(w, h, .11), messing); l.position.set(-s * B / 2 + x, y, 0); f.add(l); } }
    else { for (const [y, h] of [[.62, .8], [1.75, 1.0]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(B - .34, h, .11), new THREE.MeshStandardMaterial({ color: s < 0 ? '#6cc0ff' : '#7be39a', roughness: .5 })); p.position.set(-s * B / 2, y, 0); f.add(p); } const st = new THREE.Mesh(sternGeo(.26, .12, .05), new THREE.MeshStandardMaterial({ color: '#ffd23f', roughness: .35, emissive: '#ffb000', emissiveIntensity: .25 })); st.position.set(-s * B / 2, 1.75, .06); f.add(st); }
    const griff = new THREE.Mesh(new THREE.CapsuleGeometry(.022, .5, 6, 12), dunkel ? messing : new THREE.MeshStandardMaterial({ color: '#ff5a5f', roughness: .35 })); griff.position.set(-s * (B - .12), 1.18, .12); f.add(griff); for (const y of [.98, 1.38]) { const q = new THREE.Mesh(new THREE.CylinderGeometry(.013, .013, .08, 8), messing); q.rotation.x = Math.PI / 2; q.position.set(-s * (B - .12), y, .08); f.add(q); } return [f, s]; });
  let lampe_ = null;
  if (dunkel) { // Tastenfeld und Absperrkordeln
    const feld = new THREE.Mesh(new THREE.BoxGeometry(.25, .37, .06), new THREE.MeshStandardMaterial({ color: '#2b2f36', roughness: .35, metalness: .7 })); feld.position.set(1.32, 1.36, 1.05); g.add(feld);
    flaeche(g, .21, .33, new THREE.MeshBasicMaterial({ toneMapped: false, map: leinwand(168, 264, (c, w, h) => { c.fillStyle = '#0a0c10'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a0710'; c.fillRect(12, 12, w - 24, 46); c.fillStyle = '#ff5a78'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(42 + i * 28, 35, 6, 0, 7); c.fill(); } c.font = '700 30px Rethink,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; '123456789 0 '.split('').forEach((t, i) => { const x = 36 + (i % 3) * 48, y = 88 + (i / 3 | 0) * 46; c.fillStyle = '#ffffff20'; c.fillRect(x - 20, y - 18, 40, 36); c.fillStyle = '#fff'; c.fillText(t, x, y + 1); }); }) }), 1.32, 1.35, 1.084);
    lampe_ = neon('#ff2030', 1.6); const l = new THREE.Mesh(new THREE.SphereGeometry(.022, 12, 8), lampe_); l.position.set(1.32, 1.58, 1.06); g.add(l);
    const samt = new THREE.MeshStandardMaterial({ color: '#a01028', roughness: .85 }), pf = [[1.36, 1.5], [1.36, 2.75]]; for (const s of [-1, 1]) { for (const [x, z] of pf) { for (const [ge, y] of [[new THREE.CylinderGeometry(.16, .19, .05, 24), .025], [new THREE.CylinderGeometry(.027, .027, .92, 14), .5], [new THREE.SphereGeometry(.06, 18, 12), 1.0], [new THREE.CylinderGeometry(.045, .045, .05, 16), .90]]) { const o = new THREE.Mesh(ge, messing); o.position.set(s * x, y, z); o.castShadow = true; g.add(o); } } const k = new THREE.CatmullRomCurve3([V3(s * 1.36, .9, 1.5), V3(s * 1.36, .68, 1.8), V3(s * 1.36, .60, 2.12), V3(s * 1.36, .68, 2.45), V3(s * 1.36, .9, 2.75)]), o = new THREE.Mesh(new THREE.TubeGeometry(k, 24, .032, 10), samt); o.castShadow = true; g.add(o); }
  }
  const bs = schein(farbe(dunkel ? '#ff2848' : '#ffe08a'), .55), licht = flaeche(g, 3.6, 3.4, bs, 0, .013, 2.3); licht.rotation.x = -Math.PI / 2;
  const kasten = new THREE.Mesh(new THREE.BoxGeometry(3.1, 3.5, 1.4), sicht); kasten.position.set(0, 1.75, .8); g.add(kasten); kasten.userData.i = automaten.length; treffer.push(kasten); g.updateMatrixWorld(true);
  const t = TUER[wo] = { a, nr: automaten.length, auf: 0, soll: 0, fluegel, lampe: lampe_, nach };
  automaten.push({ sp, raum: wo, a, g, tuer: t, an: 0, blick: V3(Math.sin(a) * 9.3, 0, -Math.cos(a) * 9.3), stand: V3(Math.sin(a) * 7.7, 0, -Math.cos(a) * 7.7) });
}
function sternGeo(r, r2, d) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const w = i * Math.PI / 5 + Math.PI / 2, q = i % 2 ? r2 : r; i ? s.lineTo(Math.cos(w) * q, Math.sin(w) * q) : s.moveTo(Math.cos(w) * q, Math.sin(w) * q); } s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: r * .1, bevelThickness: r * .1, bevelSegments: 3 }); g.translate(0, 0, -d / 2); return g; }
const reihe = (L, von, bis, wo) => L.forEach((i, k) => automat(SPIELE[i], i, (von + (bis - von) * k / Math.max(1, L.length - 1)) * GRAD, wo)), nr = ab18 => SPIELE.map((_, i) => i).filter(i => !!SPIELE[i].ab18 === ab18);

/* ---------- Kinderhalle: Automaten, Luftballons, Wimpel, Bauklötze, Sterne ---------- */
reihe(nr(false), -80, 35, 'k');
const lederMat = new THREE.MeshStandardMaterial({ map: bild('raum/leder.webp'), roughness: .38, normalMap: TL.load('raum/leder_n.webp') }); { for (const t of [lederMat.map, lederMat.normalMap]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.75, .875); } }
tuer('k', 57 * GRAD, { t: 'Nur für Erwachsene', satz: 'Hinter dieser Tür liegt die Nachthalle. Sie öffnet nur mit Code.', akz: '#ff5a78', at: '#2a0009', knopf: 'Code eingeben' }, { gang: bild('raum/gang_e.webp'), schild: bild('raum/tuer_e.webp'), leder: lederMat });
{ const K = HALLE_.k, an = (w, r, y = 0) => V3(Math.sin(w * GRAD) * r, y, -Math.cos(w * GRAD) * r), bunt = ['#ff4d5a', '#ffb52e', '#ffe14a', '#3fd07a', '#38a8ff', '#a06bff', '#ff7ab8'], ballonGeo = new THREE.SphereGeometry(1, 28, 20); { const p = ballonGeo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 0) { const q = 1 - .16 * y * y; p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); p.setY(i, y * 1.24); } } ballonGeo.computeVertexNormals(); }
  const schnurM = new THREE.MeshBasicMaterial({ color: '#f4f8ff' }), zipfel = new THREE.ConeGeometry(.05, .07, 10);
  const strauss = (w, r, L) => { const fuss = an(w, r, .1); L.forEach(([dx, y, s], i) => { const b = new THREE.Group(), f = bunt[(i * 2 + (w > 0 ? 1 : 0)) % 7], m = new THREE.MeshStandardMaterial({ color: f, roughness: .16, envMapIntensity: 1.6 }), o = new THREE.Mesh(ballonGeo, m), z = new THREE.Mesh(zipfel, m); o.scale.setScalar(s); o.castShadow = true; z.position.y = -s * 1.26; b.add(o, z); const q = an(w + dx * 5.6, r - .15 * (i % 3), y); b.position.copy(q); K.add(b);
      const l = q.clone().setY(y - s * 1.3).distanceTo(fuss), sn = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, l, 5), schnurM); sn.position.copy(q).setY(y - s * 1.3).lerp(fuss, .5); sn.quaternion.setFromUnitVectors(V3(0, 1, 0), q.clone().setY(y - s * 1.3).sub(fuss).normalize()); K.add(sn); schmuck.k.push(t => { b.position.y = y + Math.sin(t * .9 + i * 1.7) * .05; b.rotation.z = Math.sin(t * .7 + i) * .05; }); }); };
  strauss(44.2, 9.3, [[-.35, 2.85, .27], [.1, 3.25, .30], [.5, 2.75, .25], [-.15, 3.75, .26]]); strauss(-89, 9.0, [[-.3, 2.6, .28], [.15, 3.05, .3], [.5, 2.5, .25]]); strauss(76, 9.4, [[-.3, 2.7, .28], [.2, 3.2, .3], [.6, 2.6, .26], [.0, 3.7, .24]]);
  // Bauklötze mit Buchstaben
  const klotzGeo = (() => { const s = new THREE.Shape(), a = .27; s.moveTo(-a, -a); s.lineTo(a, -a); s.lineTo(a, a); s.lineTo(-a, a); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: .54, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 4 }); g.translate(0, 0, -.27); return g; })();
  const klotz = (p, dreh, z, f) => { const g = new THREE.Group(), o = new THREE.Mesh(klotzGeo, new THREE.MeshStandardMaterial({ color: f, roughness: .45 })); o.castShadow = o.receiveShadow = true; g.add(o); const t = leinwand(128, 128, c => { c.fillStyle = '#fff'; c.beginPath(); c.roundRect ? c.roundRect(6, 6, 116, 116, 20) : c.rect(6, 6, 116, 116); c.fill(); c.fillStyle = f; c.font = '800 92px Rethink,system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(z, 64, 70); }), m = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .5 }); for (let k = 0; k < 4; k++) { const e = new THREE.Mesh(new THREE.PlaneGeometry(.46, .46), m); e.position.set(Math.sin(k * Math.PI / 2) * .308, 0, Math.cos(k * Math.PI / 2) * .308); e.rotation.y = k * Math.PI / 2; g.add(e); } g.position.copy(p); g.rotation.y = -dreh; K.add(g); };
  klotz(an(42.6, 8.35, .31), .5, 'A', '#ff4d5a'); klotz(an(46.7, 8.5, .31), .95, 'B', '#38a8ff'); klotz(an(44.6, 8.45, .92), .62, 'C', '#ffa21f'); klotz(an(-88, 8.2, .31), -1.3, '1', '#3fbf6e'); klotz(an(-92, 8.3, .31), -1.75, '2', '#a06bff'); klotz(an(-89.7, 8.25, .92), -1.5, '3', '#ff4d5a');
  // Wimpelketten
  const P = [], C = [], c0 = farbe('#fff'), wimpel = (w0, w1, y, durch, n) => { for (let i = 0; i < n; i++) { const u = (i + .5) / n, w = w0 + (w1 - w0) * u, hang = y - Math.sin(u * Math.PI) * durch, dw = (w1 - w0) / n * .42, a = an(w - dw, 10.35, hang), b = an(w + dw, 10.35, hang), q = an(w, 10.35, hang - .42); P.push(a.x, a.y, a.z, q.x, q.y, q.z, b.x, b.y, b.z); c0.set(bunt[i % 7]); for (let k = 0; k < 3; k++) C.push(c0.r, c0.g, c0.b); } const kurve = new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => an(w0 + (w1 - w0) * i / 12, 10.36, y - Math.sin(i / 12 * Math.PI) * durch))); K.add(new THREE.Mesh(new THREE.TubeGeometry(kurve, 40, .012, 5), schnurM)); };
  wimpel(-96, -60, 4.0, .45, 13); wimpel(-60, -23, 4.0, .45, 13); wimpel(23, 49, 4.05, .4, 9); wimpel(66, 98, 4.05, .4, 11); const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); wg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); wg.computeVertexNormals(); K.add(new THREE.Mesh(wg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, color: '#e8e8e8' })));
  // Sterne an Fäden
  const gold = new THREE.MeshStandardMaterial({ color: '#ffd23f', roughness: .28, emissive: '#ff9a00', emissiveIntensity: .22 }), hell = new THREE.MeshStandardMaterial({ color: '#fff', roughness: .3, emissive: '#7fb8ff', emissiveIntensity: .25 }), sg = sternGeo(.24, .115, .05);
  [[-6.2, 4.7, -3], [-4.6, 5.3, -1.2], [-7.4, 5.2, -.4], [6.3, 4.8, -2.6], [4.7, 5.35, -1], [7.5, 5.1, 0], [-3.6, 5.6, -5], [3.8, 5.6, -4.8]].forEach(([x, y, z], i) => { const o = new THREE.Mesh(sg, i % 3 === 1 ? hell : gold); o.position.set(x, y, z); o.scale.setScalar(.8 + (i % 3) * .25); K.add(o); const f = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, 3, 4), schnurM); f.position.set(x, y + 1.7, z); K.add(f); schmuck.k.push(t => { o.rotation.y = Math.sin(t * .5 + i * 2) * .9; }); });
}

/* ---------- Nachthalle: entsteht erst beim ersten Betreten ---------- */
let nachtDa = null; const bodenBild = { k: boden.material.map };
function nachthalle() {
  if (nachtDa) return nachtDa; const LM = new THREE.LoadingManager(), T2 = new THREE.TextureLoader(LM), alt = bild; LM.onError = u => console.warn('Datei fehlt: ' + u); const fertig2 = new Promise(ok => { LM.onLoad = ok; setTimeout(ok, 9000); });
  bild = u => { const t = T2.load(u); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = handy ? 4 : 8; return t; }; const kachel = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; }, E = HALLE_.e, an = (w, r, y = 0) => V3(Math.sin(w * GRAD) * r, y, -Math.cos(w * GRAD) * r);
  bodenBild.e = bild('raum/boden_e.webp'); schildBild.e = spiegle(bild('raum/schild_e.webp'));
  const wa = new THREE.Mesh(rohr(11, 6.4), new THREE.MeshStandardMaterial({ map: kachel(bild('raum/ziegel.webp'), -34, 3.2), normalMap: kachel(T2.load('raum/ziegel_n.webp'), -34, 3.2), side: THREE.BackSide, roughness: .82, color: '#c9b3b0' })); wa.position.y = 3.2; E.add(wa);
  const tf = new THREE.Mesh(rohr(10.94, 1.36), new THREE.MeshStandardMaterial({ map: kachel(bild('raum/tafel.webp'), -50, 1), normalMap: kachel(T2.load('raum/tafel_n.webp'), -50, 1), side: THREE.BackSide, roughness: .42 })); tf.position.y = .68; E.add(tf);
  for (const y of [.05, 1.38]) { const l = new THREE.Mesh(new THREE.TorusGeometry(10.9, y > 1 ? .035 : .06, 8, 160), messing); l.rotation.x = -Math.PI / 2; l.position.y = y; E.add(l); }
  ring('e', 3.3, '#ff2848', 1.3, .5); ring('e', 5.95, '#ff8a3a', 1.1, .35);
  const L = nr(true), von = -29, bis = 66; reihe(L, von, bis, 'e');
  tuer('e', -57 * GRAD, { t: 'Zur Kinderhalle', satz: 'Hier geht es zurück. Hinter dir fällt das Schloss wieder zu.', akz: '#ffd23f', at: '#2a1700', knopf: 'Zurückgehen' }, { gang: bild('raum/gang_k.webp'), schild: bild('raum/tuer_k.webp') });
  // Neonbilder zwischen den Automaten
  const nb = bild('raum/neon_e.webp'), dw = (bis - von) / (L.length - 1); for (let i = 0; i < 4; i++) { const g = new THREE.PlaneGeometry(1.3, 1.3), uv = g.attributes.uv; for (let k = 0; k < 4; k++) uv.setX(k, (i + uv.getX(k)) / 4); const w = von + dw * (i + .5), o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: nb, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); o.position.copy(an(w, 10.7, 2.35)); o.rotation.y = -w * GRAD; E.add(o); if (i === 2) schmuck.e.push(t => o.material.color.setScalar(t % 7 < .1 || (t % 7 > .18 && t % 7 < .25) ? .3 : 1)); }
  // Hängelampen über den Automaten
  const schirmM = new THREE.MeshStandardMaterial({ color: '#1a1012', roughness: .35, metalness: .5, side: THREE.DoubleSide }), kegel = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying vec2 q; varying float f; void main(){ q=uv; vec4 p=modelViewMatrix*vec4(position,1.); vec3 n=normalize(normalMatrix*normal); f=abs(dot(n,normalize(p.xyz))); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec2 q; varying float f; void main(){ float a=q.y*q.y*f*f*.20; gl_FragColor=vec4(vec3(1.,.72,.42)*a,1.); }' }), lg = [new THREE.CylinderGeometry(.07, .34, .26, 28, 1, true), new THREE.CylinderGeometry(.08, .08, .08, 16), new THREE.CylinderGeometry(.008, .008, 3, 5), new THREE.CircleGeometry(.30, 24), new THREE.CylinderGeometry(.32, 1.15, 3.1, 32, 1, true)], birne = neon('#ffd9a0', 1.5);
  for (let i = 0; i < L.length; i++) { const p = an(von + dw * i, 6.9), G2 = new THREE.Group(); G2.position.copy(p); [[lg[0], schirmM, 3.35], [lg[1], messing, 3.5], [lg[2], schirmM, 5], [lg[3], birne, 3.235], [lg[4], kegel, 1.68]].forEach(([ge, m, y], k) => { const o = new THREE.Mesh(ge, m); o.position.y = y; if (k === 3) o.rotation.x = Math.PI / 2; G2.add(o); }); const f = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.7), schein(farbe('#ffb060'), .30)); f.rotation.x = -Math.PI / 2; f.position.y = .017; G2.add(f); E.add(G2); }
  // Discokugel
  const kugel = new THREE.Mesh(new THREE.IcosahedronGeometry(.42, 4), new THREE.MeshStandardMaterial({ color: '#dfe8f0', metalness: 1, roughness: .12, flatShading: true, envMapIntensity: 5 })); kugel.position.set(0, 5.1, -1.5); E.add(kugel);
  const punkte = new THREE.Mesh(new THREE.CircleGeometry(7.2, 48), new THREE.MeshBasicMaterial({ transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false, map: leinwand(1024, 1024, (g, w) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, w); for (let r = 1; r < 9; r++) for (let k = 0; k < r * 6; k++) { const w2 = (k + (r % 2) * .5) / (r * 6) * 6.283, x = 512 + Math.cos(w2) * r * 58, y = 512 + Math.sin(w2) * r * 58; const v = g.createRadialGradient(x, y, 0, x, y, 13); v.addColorStop(0, ['#ffe0b0', '#ffb0c0', '#ffd0c9'][k % 3]); v.addColorStop(1, '#0000'); g.fillStyle = v; g.fillRect(x - 14, y - 14, 28, 28); } }) })); punkte.rotation.x = -Math.PI / 2; punkte.position.y = .016; E.add(punkte);
  schmuck.e.push((t, dt) => { kugel.rotation.y += dt * .35; punkte.rotation.z += dt * .06; });
  bild = alt; automaten.forEach(a => { a.blick = a.blick || a.g.position; }); return nachtDa = fertig2;
}
automaten.forEach(a => { a.blick = a.blick || a.g.position; });

/* ---------- Schloss, Durchgang, Raumwechsel ---------- */
let nachher = null, unterwegs = false;
function tueren(dt, p) {
  for (const r of ['k', 'e']) { const t = TUER[r]; if (!t || raum !== r) continue; if (r === 'e') t.soll = nah === t.nr || (ziel && zielNr === t.nr) || t.zwang ? 1 : 0; t.auf += (t.soll - t.auf) * glatt(t.soll ? 3.2 : 4.5, dt); for (const [f, s] of t.fluegel) f.rotation.y = s * 1.72 * t.auf; if (t.lampe) t.lampe.color.set(t.soll ? '#20ff70' : '#ff2030').multiplyScalar(1.5);
    if (!unterwegs && t.auf > .6 && p.x * Math.sin(t.a) - p.z * Math.cos(t.a) > 9.45) wechsel(t.nach); }
}
const durch = () => { const t = TUER[raum]; t.zwang = true; ankunft = null; zielNr = t.nr; ziel = V3(Math.sin(t.a) * 10.2, 0, -Math.cos(t.a) * 10.2); };
async function tuerKnopf() {
  if (raum === 'e') { nachher = null; return durch(); } const t = TUER.k; if (t.soll) return durch(); nachthalle();
  if (await codeFrage()) { t.soll = 1; mach('ThumbsUp'); setTimeout(() => { if (raum === 'k' && t.soll) durch(); }, 650); } else nachher = null; ruhe = 0;
}
/** überblenden und auf der anderen Seite aus der Tür kommen */
async function wechsel(r, dann) {
  if (unterwegs || raum === r) return; unterwegs = true; const b = $('blende'); b.classList.add('an'); await new Promise(f => setTimeout(f, 380)); if (r === 'e') await nachthalle(); if (dann !== undefined) nachher = dann;
  raum = r; for (const k in HALLE_) HALLE_[k].visible = k === r; stimmung(r); boden.material.map = bodenBild[r]; boden.material.roughness = r === 'e' ? .42 : .7; boden.material.color.set(r === 'e' ? '#fff' : '#cfcfcf'); schildMat.map = schildBild[r]; schild.scale.y = r === 'e' ? 1.12 : 1;
  for (const k in TUER) Object.assign(TUER[k], { soll: 0, zwang: false, auf: k === r ? 1 : 0 }); if (r === 'k') TUER.k.soll = 0;
  const t = TUER[r], sx = Math.sin(t.a), sz = -Math.cos(t.a); figur.position.set(sx * 8.6, 0, sz * 8.6); figur.rotation.y = Math.atan2(-sx, -sz); tempo.set(0, 0, 0); zielNr = -1; ankunft = null; ziel = V3(0, 0, 2.6); ruhe = 0; auto = false; tafel(-1); schwenk = 0; schnitt = true;
  document.body.dataset.raum = r; $('wo').textContent = r === 'e' ? 'Nachthalle' : 'Kinderhalle'; $('bereich').textContent = r === 'e' ? 'Kinderhalle' : 'Erwachsene';
  try { renderer.compile(szene, kamera); } catch (_) { } if (nachher) { const i = automaten.findIndex(a => a.sp === nachher && a.raum === r); nachher = null; if (i >= 0) gehZu(i); }
  await new Promise(f => setTimeout(f, 120)); b.classList.remove('an'); mach('Wave'); setTimeout(() => { unterwegs = false; }, 400);
}

/* ---------- Figur ---------- */
const figur = new THREE.Group(); figur.position.set(0, 0, 3.2); figur.rotation.y = Math.PI; szene.add(figur);
let robo, roboArt = '';
const env = fein ? studio(renderer) : null;
const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({ color: '#000', alphaMap: glanz, transparent: true, opacity: .55, depthWrite: false })); blob.rotation.x = -Math.PI / 2; blob.position.y = .02; figur.add(blob);
function waehle(art) { if (art === roboArt) return; roboArt = art; if (robo) figur.remove(robo.gruppe); robo = baueFigur(art, env, handy); figur.add(robo.gruppe); robo.farbe(nah >= 0 ? automaten[nah].sp.akz : '#ffc53a'); robo.geste('Wave'); }
const mach = n => robo.geste(n);

/* ---------- Steuerung ---------- */
const tasten = {}, stick = { x: 0, y: 0 }, RICHTUNG = { ArrowUp: 'v', KeyW: 'v', ArrowDown: 'z', KeyS: 'z', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
let ziel = null, zielNr = -1, nah = -1, ruhe = 0, auto = false, vorschau = 0;
const wach = () => { ruhe = 0; if (auto) { auto = false; ziel = null; zielNr = -1; } };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const k = RICHTUNG[e.code];
  if (k) { e.preventDefault(); wach(); tasten[k] = 1; ziel = null; }
  else if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat && !/^(A|BUTTON)$/.test(document.activeElement.tagName) && nah >= 0) { e.preventDefault(); wach(); start(); }
});
addEventListener('keyup', e => { const k = RICHTUNG[e.code]; if (k) tasten[k] = 0; });
addEventListener('blur', () => { for (const k in tasten) tasten[k] = 0; });
{ const s = $('stick'), kn = s.firstElementChild; let id = null;
  const zieh = e => { const r = s.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 46, y = (e.clientY - r.top - r.height / 2) / 46; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; kn.style.transform = `translate(${x * 38}px,${y * 38}px)`; };
  s.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; s.setPointerCapture(id); wach(); ziel = null; zieh(e); });
  s.addEventListener('pointermove', e => { if (e.pointerId === id) { ruhe = 0; zieh(e); } });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) s.addEventListener(t, () => { id = null; stick.x = stick.y = 0; kn.style.transform = ''; }); }
const strahl = new THREE.Raycaster(), maus = new THREE.Vector2();
const treffe = e => { maus.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); strahl.setFromCamera(maus, kamera); return strahl.intersectObjects([...treffer.filter(t => automaten[t.userData.i].raum === raum), boden], false)[0]; };
let druck = null;
$('c').addEventListener('pointerdown', e => { druck = [e.clientX, e.clientY]; });
$('c').addEventListener('pointerup', e => {
  if (!druck || Math.hypot(e.clientX - druck[0], e.clientY - druck[1]) > 14) return; druck = null; const t = treffe(e); if (!t) return; wach();
  if (t.object === boden) { ziel = t.point.clone().setY(0); klemme(ziel); zielNr = -1; ankunft = null; }
  else { const i = t.object.userData.i; if (i === nah && !ziel) start(); else gehZu(i); }
});
$('c').addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const t = treffe(e); $('c').style.cursor = t && t.object !== boden ? 'pointer' : 'default'; } });
let ankunft = null;
const hier = () => automaten.map((a, i) => i).filter(i => automaten[i].raum === raum).sort((a, b) => automaten[a].a - automaten[b].a);
const gehZu = i => { if (!automaten[i] || automaten[i].raum !== raum) return; ankunft = null; zielNr = i; ziel = automaten[i].stand.clone(); };
const weiter = d => { wach(); const L = hier(), von = L.indexOf(zielNr >= 0 ? zielNr : nah); gehZu(L[von < 0 ? (d > 0 ? L.length >> 1 : (L.length >> 1) - 1) : (von + d + L.length) % L.length]); };
$('vor').onclick = () => weiter(-1); $('nach').onclick = () => weiter(1);
$('zufall').onclick = () => { wach(); const L = hier().filter(i => !automaten[i].tuer); gehZu(L[Math.random() * L.length | 0]); $('c').focus({ preventScroll: true }); };
const start = () => { if (automaten[nah]?.tuer) tuerKnopf(); else $('los').click(); };
$('tuer').onclick = () => { wach(); tuerKnopf(); }; $('bereich').onclick = () => { wach(); if (unterwegs) return; const t = TUER[raum]; if (nah === t.nr) return tuerKnopf(); gehZu(t.nr); ankunft = tuerKnopf; };
$('los').addEventListener('click', () => mach('ThumbsUp'));
function klemme(p) {
  const l = Math.hypot(p.x, p.z); if (l > LAUF) { const t = TUER[raum], sx = Math.sin(t.a), sz = -Math.cos(t.a), tief = p.x * sx + p.z * sz; let q = p.x * -sz + p.z * sx;
    if (tief > 0 && Math.abs(q) < 1.3) { const m = Math.min(tief, t.auf > .6 ? 10.4 : 9.05); if (m > 7) q = Math.max(-.62, Math.min(.62, q)); p.x = sx * m - sz * q; p.z = sz * m + sx * q; }
    else { p.x *= LAUF / l; p.z *= LAUF / l; } }
  if (p.z > 3.6) p.z = 3.6;
}

function tafel(i) {
  nah = i; const l = $('los'), t = automaten[i]?.tuer; $('tuer').hidden = !t;
  if (i < 0) { $('name').textContent = 'Such dir ein Spiel aus'; $('satz').textContent = 'Tipp einen Automaten an oder lauf selbst hin.'; l.hidden = true; $('zufall').hidden = false; return; }
  const s = automaten[i].sp; $('name').textContent = s.t; $('satz').textContent = s.satz; l.hidden = !!t; $('zufall').hidden = true; if (t) $('tuer').textContent = s.knopf; else { l.href = s.url; l.setAttribute('aria-label', s.t + ' spielen'); }
  document.documentElement.style.setProperty('--akz', s.akz); document.documentElement.style.setProperty('--at', s.at);
}

/* ---------- Ablauf ---------- */
const tempo = new THREE.Vector3(), wunsch = new THREE.Vector3(), blick = new THREE.Vector3(0, 1.4, 0), kpos = new THREE.Vector3(0, 3.4, 11), v = new THREE.Vector3(), kfarbe = farbe('#ffc53a'); let zeit = 0, schwenk = 0; const tmp = new THREE.Vector3();
const glatt = (r, dt) => 1 - Math.exp(-r * dt);
function schritt(dt) {
  zeit += dt; ruhe += dt; const p = figur.position;
  // Ohne Eingabe bummelt der Roboter selbst durch die Halle
  if (!ruhig && ruhe > 14 && !ziel) { vorschau -= dt; if (vorschau <= 0) { auto = true; const L = hier().filter(i => i !== nah && !automaten[i].tuer); gehZu(L[Math.random() * L.length | 0]); vorschau = 6; } }
  // Bleibt die Nachthalle lange unbenutzt offen, geht es von selbst zurück und das Schloss schnappt zu
  if (raum === 'e' && ruhe > 240) wechsel('k');
  wunsch.set((tasten.r || 0) - (tasten.l || 0) + stick.x, 0, (tasten.z || 0) - (tasten.v || 0) + stick.y);
  if (wunsch.lengthSq() > .02) { if (wunsch.lengthSq() > 1) wunsch.normalize(); wunsch.multiplyScalar(4.6); ziel = ankunft = null; zielNr = -1; }
  else if (ziel) { wunsch.subVectors(ziel, p).setY(0); const d = wunsch.length(); if (d < .07) { ziel = null; wunsch.set(0, 0, 0); if (ankunft) { const f = ankunft; ankunft = null; f(); } if (auto) mach(Math.random() < .5 ? 'Yes' : 'ThumbsUp'); } else wunsch.multiplyScalar(Math.min(auto ? 2 : 4.6, d * 5) / d); }
  else wunsch.set(0, 0, 0);
  tempo.lerp(wunsch, glatt(11, dt)); p.addScaledVector(tempo, dt); klemme(p); tueren(dt, p);
  const v0 = tempo.length();
  // Nächster Automat
  let n = -1, best = 1.7; automaten.forEach((a, i) => { if (a.raum !== raum) return; const d = Math.hypot(a.stand.x - p.x, a.stand.z - p.z); if (d < best) { best = d; n = i; } });
  if (n !== nah) tafel(n);
  let dreh = null, kurve = 0; if (v0 > .35) dreh = Math.atan2(tempo.x, tempo.z); else if (nah >= 0) { const g = automaten[nah].g.position; dreh = Math.atan2(g.x - p.x, g.z - p.z); }
  if (dreh !== null) { let d = (dreh - figur.rotation.y) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; kurve = Math.max(-1, Math.min(1, d * 1.5)); figur.rotation.y += d * glatt(12, dt); }
  robo.farbe(nah >= 0 ? automaten[nah].sp.akz : '#ffc53a'); robo.schritt(dt, v0, kurve);
  automaten.forEach((a, i) => {
    if (a.raum !== raum || a.tuer) return; a.an += ((i === nah ? 1 : 0) - a.an) * glatt(6, dt); a.schirm.uniforms.t.value = zeit; a.schirm.uniforms.an.value = a.an;
    a.titel.color.setScalar(.95 + a.an * .3); a.bs.opacity = .3 + a.an * .4; a.hs.opacity = .09 + a.an * .1;
  });
  if (nah >= 0) { const a = automaten[nah]; naheLicht.color.set(a.sp.akz).lerp(farbe('#fff'), .4); v.set(Math.sin(a.a) * (RADIUS - 1), 1.7, -Math.cos(a.a) * (RADIUS - 1)); naheLicht.position.copy(v); naheLicht.intensity += (5 - naheLicht.intensity) * glatt(5, dt); } else naheLicht.intensity *= 1 - glatt(5, dt);
  if (!ruhig) { schmuck[raum].forEach(f => f(zeit, dt)); schildMat.color.setScalar(zeit % 9 < .12 || (zeit % 9 > .2 && zeit % 9 < .26) ? .45 : 1); }
  // Kamera: bleibt hinter der Figur, dreht vor einem Automaten nur leicht mit
  const hoch = innerWidth / innerHeight < .8, dicht = nah >= 0 && v0 < 1.2;
  schwenk += ((dicht ? automaten[nah].a * .62 : 0) - schwenk) * glatt(2.2, dt);
  const vorTuer = dicht && automaten[nah].tuer, ab = dicht ? (hoch ? 4.7 : 4.1) : (hoch ? 6.6 : 5.9), hoehe = dicht ? 2.35 : 3.15;
  v.set(p.x * .94 - Math.sin(schwenk) * ab, hoehe, p.z + Math.cos(schwenk) * ab); if (dicht) { const g = automaten[nah].blick; v.x += (g.x * .8 - p.x) * .55; v.z += (g.z * .8 - p.z) * .55; } if (v.length() > 10.4) v.multiplyScalar(10.4 / v.length()); kpos.lerp(v, schnitt ? 1 : glatt(3.2, dt));
  v.set(p.x + Math.sin(schwenk) * 1.6, dicht ? (hoch ? 1.05 : 1.2) : 1.35, p.z - Math.cos(schwenk) * 1.6); if (dicht) v.lerp(tmp.copy(automaten[nah].blick).setY((hoch ? .85 : 1.2) + (vorTuer ? .35 : 0)), .72);
  blick.lerp(v, schnitt ? 1 : glatt(4, dt)); schnitt = false; kamera.position.copy(kpos); kamera.lookAt(blick);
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
  const los = () => { if (fertig) return; try { renderer.render(szene, kamera); } catch (e) { window.notfall(); throw e; } fertig = window.halleFertig = true; $('laden').classList.add('weg'); setTimeout(() => $('laden').remove(), 700); mach('Wave'); hinweis(innerHeight < 500 ? 62 : 74); ausHash(); };
  renderer.compileAsync(szene, kamera).then(los, los); setTimeout(los, 6000);
};
// Direktlink wie /#year-one: der Roboter läuft gleich zu diesem Automaten
function ausHash() { const s = SPIELE.find(s => '#' + s.id === location.hash); if (!s && location.hash !== '#erwachsene') return; wach(); const i = automaten.findIndex(a => a.sp === s);
  if (s && s.ab18 && raum === 'k' && heim === s.id) return wechsel('e', s);      // zurück aus dem Spiel: der Code galt schon
  if (s && !s.ab18 && raum === 'e') return wechsel('k', s); if (i >= 0 && automaten[i].raum === raum) return gehZu(i); if (raum === 'k') { nachher = s || null; gehZu(TUER.k.nr); ankunft = tuerKnopf; } }
addEventListener('hashchange', ausHash);
requestAnimationFrame(lauf);
globalThis.HALLE = { lage: () => ({ handy, spar, fein, schaerfe, spiegel: spiegel.visible, schatten: renderer.shadowMap.enabled }), schritt, waehle, szene, kamera, gehZu, figur, automaten, bild: () => renderer.render(szene, kamera), info: renderer.info, anhalten: () => { halt = true; }, wechsel, raum: () => raum, nah: () => nah, TUER, tasten, ruhe: s => { ruhe = s; } };
