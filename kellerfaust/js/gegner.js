// Die sechs Gegner der Kellerliga, vom leichten Einstieg bis zum Champion
/* t = Ausholzeit, h = seine Schlagkraft, n = Wirkung deiner Schläge, p = Pausen zwischen Angriffen, ko = Lust zu kontern, dr = wie viele Treffer er am Stück hinnimmt,
   o = wie lange er offen bleibt, pu = was dich Schläge an Puste kosten, kos = Niederschläge bis zum K.o., auf = Kraft nach dem Aufstehen, er = Erholung in der Pause */
const F = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
export const GEGNER = [
  { id: 'bruno', name: 'Kohlen-Bruno', kurz: 'Bruno', ort: 'Kohlenkeller', bild: 'ring', lampe: [380, 150], musik: 'comic', ruf: 'Schaufelt seit 20 Jahren', tipp: 'Gemütlich. Er holt weit aus, und dann ist er offen.', werte: [2, 1, 2], stimme: .75,
    t: 1.5, h: .55, n: 1.75, p: 1.7, ko: .10, dr: 7, blk: 4, o: 1.5, pu: .70, kos: 2, auf: [0, 70, 50], er: 0, st: 1.05,
    plan: [[['gerade'], ['gerade'], ['haken']], [['gerade'], ['haken'], ['tief'], ['gerade', 'gerade']], [['gerade', 'gerade'], ['haken'], ['hammer']]] },
  { id: 'hein', name: 'Matrose Hein', kurz: 'Hein', ort: 'Hafenlager', bild: 'hafen', lampe: [388, 124], musik: 'hof', ruf: 'Hat jeden Sturm überlebt', tipp: 'Er täuscht gern an. Warte, bis der Schlag wirklich kommt.', werte: [2, 2, 3], stimme: .85, kopf: 'hein',
    t: 1.30, h: .74, n: 1.36, p: 1.35, ko: .32, dr: 4, blk: 3, o: 1.3, pu: .92, kos: 3, auf: [0, 65, 45], er: 6, st: 1.07,
    plan: [[['finte', 'gerade'], ['gerade'], ['haken'], ['finte', 'haken']], [['finte', 'gerade'], ['tief'], ['gerade', 'haken'], ['finte', 'finte', 'gerade']], [['finte', 'tief'], ['gerade', 'gerade', 'haken'], ['hammer'], ['finte', 'hammer']]],
    farben: { hand: F('#d8262a'), hose: F('#22406e'), bund: F('#f1e4c4'), haut: [1.04, .93, 1.0], hemd: 1, s1: F('#f4ead2'), s2: F('#24528c') } },
  { id: 'manni', name: 'Metzger Manni', kurz: 'Manni', ort: 'Metzgerei', bild: 'metzger', lampe: [392, 104], musik: 'stahl', ruf: 'Heute im Angebot: Backpfeifen', tipp: 'Langsam, aber jeder Schlag sitzt. Sein Bauch schluckt viel, ziel auf den Kopf.', werte: [5, 1, 4], stimme: .64, kopf: 'manni', breit: 1.10, hoch: 1.0, bauch: .20, kg: 1.06,
    t: 1.36, h: .82, n: 1.34, p: 1.4, ko: .32, dr: 5, blk: 3, o: 1.25, pu: .85, kos: 3, auf: [0, 75, 55], er: 8, st: 1.07, wampe: .55,
    plan: [[['gerade'], ['hammer'], ['haken'], ['tief']], [['hammer'], ['gerade', 'gerade'], ['tief', 'haken'], ['finte', 'hammer']], [['gerade', 'hammer'], ['haken', 'haken'], ['tief', 'hammer'], ['hammer']]],
    farben: { hand: F('#7a1d1a'), hose: F('#3a3f4c'), bund: F('#e9e2d0'), haut: [1.05, .91, 1.04], hemd: 2, s1: F('#f3ece0'), s2: F('#c8322e') } },
  { id: 'aal', name: 'Der Aal', kurz: 'Der Aal', ort: 'Altes Hallenbad', bild: 'bad', lampe: [388, 84], musik: 'keller', ruf: 'Noch keiner hat ihn erwischt', tipp: 'Schnell und glitschig. Triff ihn, wenn er ausholt oder offen ist.', werte: [2, 5, 2], stimme: 1.12, kopf: 'aal', breit: .80, hoch: 1.05, bauch: -.08, kg: 1.0,
    t: 1.08, h: .74, n: 1.20, p: 1.0, ko: .45, dr: 3, blk: 2, o: 1.1, pu: 1, kos: 3, auf: [0, 70, 55], er: 10, st: 1.08, glitsch: .34,
    plan: [[['schnell', 'schnell'], ['gerade'], ['tief'], ['finte', 'schnell']], [['schnell', 'schnell', 'tief'], ['haken', 'schnell'], ['finte', 'finte', 'schnell']], [['schnell', 'schnell', 'schnell'], ['tief', 'haken'], ['finte', 'tief', 'schnell'], ['hammer']]],
    farben: { hand: F('#5b8f3a'), hose: F('#4a2f78'), bund: F('#a6d84c'), haut: [.92, 1.16, 1.70] } },
  { id: 'gino', name: 'Goldzahn Gino', kurz: 'Gino', ort: 'Club Rubin', bild: 'club', lampe: [392, 92], musik: 'casino', ruf: 'Schöner als du, sagt er', tipp: 'Sein Goldzahn blendet dich. Trifft er, posiert er gern: dann draufhauen!', werte: [3, 4, 4], stimme: .92, kopf: 'gino', breit: .94, hoch: 1.02, kg: 1.02,
    t: 1.03, h: .94, n: 1.08, p: .98, ko: .50, dr: 4, blk: 2, o: 1.05, pu: .95, kos: 3, auf: [0, 80, 65], er: 12, st: 1.10, blend: 1, pose: .5,
    plan: [[['gerade', 'haken'], ['finte', 'gerade'], ['schnell', 'gerade'], ['tief'], ['hammer']], [['finte', 'haken', 'tief'], ['schnell', 'schnell', 'haken'], ['finte', 'hammer'], ['gerade', 'tief']], [['finte', 'finte', 'hammer'], ['schnell', 'tief', 'haken'], ['haken', 'gerade', 'schnell']]],
    farben: { hand: F('#e2aa1e'), hose: F('#a01638'), bund: F('#f2c63c'), haut: [1.0, .97, .92] } },
  { id: 'egon', name: 'Eisen-Egon', kurz: 'Egon', ort: 'Große Arena', bild: 'arena', lampe: [382, 76], musik: 'arena', ruf: 'Der Champion, 40 Kämpfe, 40 Siege', tipp: 'Er kann alles. Wird er müde, tobt er erst richtig los.', werte: [5, 4, 5], stimme: .58, kopf: 'egon', breit: 1.07, hoch: 1.04, kg: 1.05,
    t: .98, h: 1.04, n: 1.0, p: .95, ko: .55, dr: 3, blk: 2, o: 1.0, pu: 1, kos: 3, auf: [0, 85, 70], er: 15, st: 1.11, wut: 1,
    plan: [[['gerade', 'haken'], ['tief', 'gerade'], ['finte', 'hammer'], ['schnell', 'schnell', 'haken'], ['hammer']], [['schnell', 'schnell', 'tief'], ['haken', 'haken', 'gerade'], ['finte', 'finte', 'hammer'], ['tief', 'haken']], [['schnell', 'tief', 'haken'], ['hammer', 'gerade'], ['finte', 'haken', 'tief'], ['schnell', 'schnell', 'hammer']]],
    farben: { hand: F('#2a2530'), hose: F('#191622'), bund: F('#e8b62c'), haut: [.92, .80, .78] } } ];
