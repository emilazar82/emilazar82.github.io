// Die Etappen der Flucht. Ziele: strecke (m), autos, polizei, sperren, heli; zeit = Limit in Sekunden
// pol: höchstens so viele Verfolger, takt: Sekunden bis zum nächsten, hart: Schadensfaktor, dichte: Autos auf der Bahn
// sperre: Abstand der Straßensperren in m, beton: schwere Klötze je Sperre, licht: Tageszeit
export const LEVEL = [
  { n: 'Ausbruch', text: 'Rauf auf die Autobahn und Platz machen.', ziele: { strecke: 900, autos: 10 }, pol: 1, takt: 16, erst: 14, hart: 0.8, dichte: 24, licht: 'tag' },
  { n: 'Blaulicht', text: 'Lenk kräftig in die Polizeiwagen oder drück sie an die Leitplanke.', ziele: { strecke: 1300, polizei: 4 }, pol: 2, takt: 9, erst: 4, hart: 1.3, dichte: 22, licht: 'tag' },
  { n: 'Straßensperre', text: 'Durchbrechen, aber den Betonklötzen ausweichen.', ziele: { strecke: 1700, sperren: 3, autos: 10 }, pol: 2, takt: 11, erst: 8, hart: 1.6, dichte: 20, sperre: 430, beton: 1, licht: 'tag' },
  { n: 'Feuer frei', text: 'Das Maschinengewehr ist scharf. Es zielt selbst, du drückst ab.', ziele: { strecke: 1900, polizei: 8, autos: 14 }, pol: 3, takt: 5.5, erst: 3, hart: 2.0, dichte: 22, mg: 120, licht: 'abend' },
  { n: 'Gegen die Uhr', text: 'Die Brücke wird gesprengt. Vollgas, und nirgends hängen bleiben.', ziele: { strecke: 2600 }, zeit: 106, pol: 2, takt: 11, erst: 10, hart: 2.0, dichte: 27, sperre: 700, beton: 1, mg: 90, licht: 'abend' },
  { n: 'Panzerknacker', text: 'Sie schicken alles, was fährt.', ziele: { strecke: 2400, polizei: 13, sperren: 4 }, pol: 4, takt: 4.4, erst: 2, hart: 1.7, dichte: 20, sperre: 480, beton: 2, mg: 120, licht: 'abend' },
  { n: 'Hubschrauber', text: 'Weich den roten Kreisen aus und hol ihn vom Himmel.', ziele: { strecke: 2600, heli: 1, polizei: 8 }, pol: 3, takt: 6.5, erst: 6, hart: 1.85, dichte: 20, mg: 130, heli: 14, licht: 'nacht' },
  { n: 'Die Grenze', text: 'Letzte Etappe. Danach bist du frei.', ziele: { strecke: 3500, sperren: 6, heli: 2, polizei: 16 }, pol: 4, takt: 4.4, erst: 3, hart: 1.08, dichte: 22, sperre: 500, beton: 2, mg: 140, heli: 20, licht: 'nacht' },
];
export const ENDLOS = { n: 'Freie Flucht', text: 'Kein Ziel, nur Weite. Wie lange hältst du durch?', ziele: {}, endlos: true, pol: 4, takt: 8, erst: 5, steig: 28, hart: 1.4, dichte: 22, sperre: 600, beton: 2, mg: 160, heli: 60, licht: 'tag' };
export const ZIELTEXT = { strecke: 'Strecke', autos: 'Autos', polizei: 'Polizei', sperren: 'Sperren', heli: 'Heli' };
export const LICHT = {
  tag: { dunst: 0x9fa9b0, himmel: [1, 1, 1], sonne: 0xffe2bd, st: 4.1, um: 0.62, dichte: 0.0021, nacht: 0 },
  abend: { dunst: 0xb79c86, himmel: [1.08, 0.84, 0.70], sonne: 0xffc18c, st: 3.7, um: 0.46, dichte: 0.0024, nacht: 0.25 },
  nacht: { dunst: 0x1b2634, himmel: [0.10, 0.14, 0.23], sonne: 0x8fb0e8, st: 1.1, um: 0.17, dichte: 0.0030, nacht: 1 },
};
