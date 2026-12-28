// Codeschloss zum Bereich für Erwachsene. Gemeinsam genutzt von Halle und Regal.
// Hinweis: Das hält Kinder fern, ist aber kein echter Zugriffsschutz – die Seite ist öffentlich.
const summe = t => { let h = 2166136261; for (const c of 'spielhalle|' + t) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const PASST = 887625890; // Prüfsumme des Codes
const STIL = `.schloss{position:fixed;inset:0;z-index:20;display:grid;place-items:center;padding:14px;background:#05030acc;overflow:auto;touch-action:manipulation}
.schloss .kasten{display:grid;gap:14px;width:min(340px,100%);padding:20px;border-radius:8px;background:#170a12;color:#fff;box-shadow:0 0 0 2px #ff2848,0 0 46px #ff284866;font:16px/1.4 Rethink,system-ui,sans-serif;text-align:center}
.schloss h2{margin:0;font-size:25px;line-height:1.1;font-weight:800;letter-spacing:0}.schloss p{margin:6px 0 0;min-height:44px}
.schloss .felder{display:flex;justify-content:center;gap:12px;margin:4px 0}.schloss .felder i{width:44px;height:54px;border-radius:5px;background:#000;box-shadow:inset 0 0 0 2px #ffffff30;display:grid;place-items:center}
.schloss .felder i.voll::after{content:"";width:16px;height:16px;border-radius:50%;background:#ff5a78}.schloss.gut .felder i.voll::after{background:#4fe08a}.schloss.gut .kasten{box-shadow:0 0 0 2px #4fe08a,0 0 46px #4fe08a66}
.schloss .tasten{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}.schloss button{min-height:56px;border:0;border-radius:6px;background:#ffffff1c;color:#fff;font:700 24px/1 Rethink,system-ui,sans-serif;cursor:pointer;touch-action:manipulation}
.schloss button:active{background:#ffffff48}.schloss button.k{font-size:16px;background:#ffffff0d}.schloss button:disabled{opacity:.35}.schloss button:focus-visible{outline:3px solid #ffd84d;outline-offset:2px}
.schloss.falsch .kasten{animation:schlossruck .35s}@keyframes schlossruck{20%,60%{transform:translateX(-9px)}40%,80%{transform:translateX(9px)}}
@media(max-height:560px) and (orientation:landscape){.schloss .kasten{width:min(620px,100%);grid-template-columns:1fr 1fr;align-items:center;gap:20px;padding:14px 18px}.schloss button{min-height:50px}}
@media(prefers-reduced-motion:reduce){.schloss.falsch .kasten{animation:none}}`;
let offen = null; const WARTE = 'schloss-warten';
const rest = () => { try { return Math.max(0, Math.ceil(((+localStorage.getItem(WARTE) || 0) - Date.now()) / 1000)); } catch (_) { return 0; } };
let daneben = 0;
/** fragt den Code ab; liefert true, sobald er stimmt, false beim Abbrechen */
export function codeFrage(text = 'Gib den vierstelligen Code ein, dann geht die Tür auf.') {
  if (offen) return offen; const vorher = document.activeElement;
  return offen = new Promise(ok => {
    if (!document.getElementById('schloss-stil')) { const s = document.createElement('style'); s.id = 'schloss-stil'; s.textContent = STIL; document.head.append(s); }
    const w = document.createElement('div'); w.className = 'schloss'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-labelledby', 'schloss-t');
    w.innerHTML = `<div class="kasten"><div><h2 id="schloss-t">Nur für Erwachsene</h2><p role="status"></p><div class="felder" aria-hidden="true"><i></i><i></i><i></i><i></i></div></div><div class="tasten">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-n="${n}">${n}</button>`).join('')}<button type="button" class="k" data-n="zu">Zurück</button><button type="button" data-n="0">0</button><button type="button" class="k" data-n="weg" aria-label="Letzte Ziffer löschen">Löschen</button></div></div>`;
    document.body.append(w); const p = w.querySelector('p'), F = [...w.querySelectorAll('.felder i')], B = [...w.querySelectorAll('[data-n]')]; let code = '', fertig = false, uhr = 0; p.textContent = text;
    const zeig = () => F.forEach((f, i) => f.classList.toggle('voll', i < code.length));
    const ende = gut => { if (fertig === 2) return; fertig = 2; clearInterval(uhr); removeEventListener('keydown', taste, true); w.remove(); offen = null; try { vorher?.focus?.({ preventScroll: true }); } catch (_) { } ok(gut); };
    const sperre = () => { const r = rest(); B.forEach(b => { if (b.dataset.n !== 'zu') b.disabled = r > 0; }); if (r > 0) p.textContent = `Zu viele Versuche. Warte noch ${r} Sekunden.`; else if (uhr) { clearInterval(uhr); uhr = 0; p.textContent = text; } };
    const druck = n => { if (fertig) return; if (n === 'zu') return ende(false); if (rest() > 0) return; if (n === 'weg') { code = code.slice(0, -1); return zeig(); } if (code.length > 3) return; code += n; zeig(); if (code.length < 4) return;
      if (summe(code) === PASST) { fertig = 1; daneben = 0; w.classList.add('gut'); p.textContent = 'Stimmt. Die Tür geht auf.'; setTimeout(() => ende(true), 520); return; }
      daneben++; w.classList.remove('falsch'); void w.offsetWidth; w.classList.add('falsch'); p.textContent = 'Der Code stimmt nicht.'; setTimeout(() => { if (!fertig) { code = ''; zeig(); } }, 380);
      if (daneben >= 5) { daneben = 0; try { localStorage.setItem(WARTE, Date.now() + 30000); } catch (_) { } uhr = setInterval(sperre, 500); sperre(); } };
    w.addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) druck(b.dataset.n); });
    const taste = e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Tab') { const a = B.filter(b => !b.disabled), i = a.indexOf(document.activeElement); e.preventDefault(); a[(i + (e.shiftKey ? -1 : 1) + a.length) % a.length].focus(); return; } e.stopImmediatePropagation(); if (/^[0-9]$/.test(e.key)) { e.preventDefault(); druck(e.key); } else if (e.key === 'Backspace') { e.preventDefault(); druck('weg'); } else if (e.key === 'Escape') { e.preventDefault(); druck('zu'); } };
    addEventListener('keydown', taste, true); if (rest() > 0) { uhr = setInterval(sperre, 500); sperre(); } B[0].focus({ preventScroll: true });
  });
}
export const pruefe = c => summe(c) === PASST;
