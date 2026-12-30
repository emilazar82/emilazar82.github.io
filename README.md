# Emils Spielhalle

https://emilazar82.github.io

- `index.html`, `halle.js`: begehbare 3D-Spielhalle (Startseite)
- `spiele.js`: Liste der Automaten; `titel.webp`: Leuchtschilder in derselben Reihenfolge; `schirm/`, `seite/`: Bilder je Automat
- `raupe-auf-der-flucht/`: das Spiel selbst (Quellen siehe `QUELLEN.md` dort)
- `dalias-erlebniswelt/`: das Spiel selbst; Grafik, Stimmen, Musik und Geräusche aus ElevenLabs, Schrift Baloo 2 (OFL); alle Welten in `welt3d.js` mit three.js (MIT, `lib/`)
- `tiefflug/`: das Spiel selbst, eine HTML-Datei; Gelände, Texturen und Töne entstehen im Code, Three.js (MIT), Schrift Saira Condensed (OFL)
- `mueckenalarm/`: das Spiel selbst; Figuren aus MakeHuman (CC0), Rest entsteht im Code (Quellen siehe `QUELLEN.md` dort)
- `faustrecht/`: das Spiel selbst; Figuren aus MakeHuman (CC0), Schauplätze, Musik und Kampftechnik im Code (Quellen siehe `QUELLEN.md` dort)
- `kellerfaust/`: das Spiel selbst; Figuren und Kampforte aus Gemini- und ElevenLabs-Bildern, Bewegungen aus ElevenLabs-Clips (Quellen siehe `QUELLEN.md` dort)
- `regal/`: Übersicht mit allen Covern; `cover/`, `szene/`: ihre Bilder

- `figur.js`: Roboter Joy, eigenes Modell samt Bewegungen

Three.js (MIT, `lib/`), Schrift: Rethink Sans (OFL)

## Zwei Bereiche

Die Halle hat zwei Räume: Kinderhalle und Nachthalle (Erwachsene). Spiele mit `"ab18": true` in `spiele.js` stehen in der Nachthalle hinter dem Codeschloss (`schloss.js`), im Regal steuert die Liste `AB18` in `regal/index.html` dasselbe. Das Schloss hält Kinder fern, ist aber kein echter Zugriffsschutz. Oberflächen in `raum/`: Poly Haven und ambientCG (CC0), eigene Zeichnungen.
