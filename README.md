# Fahrzeugpflege

Web-App zur Dokumentation der Fahrzeugpflege im Autohaus (12V-Batterie, Reifendruck, HV-Batterie, Bremsen, Folie, Säuberung) nach festem Pflegeplan. Mehrere Autohäuser (Mandanten) mit getrennten Daten.

## Aufbau

Reines HTML, CSS und JavaScript ohne Framework und ohne Build-Schritt. Was hier liegt, lädt der Browser genau so.

| Datei | Inhalt |
| --- | --- |
| `index.html` | Seitengerüst, Anmeldebildschirm, Firebase-Konfiguration, Versionsnummer, lädt CSS und JS |
| `css/schriften.css` | Schriften, lokal ausgeliefert aus `fonts/` |
| `css/app.css` | Gestaltung: Farben (hell/dunkel), Layout, Handy-Ansicht – Design „Klassisch“ |
| `css/pruef.css` | Test-Design „Prüfstand“: Navigation oben, Signalgelb, Schrift Fira Sans (`fonts/fira-sans-*.woff`, SIL OFL), Kennzahlenleiste und Fahrzeugtabelle; nur aktiv mit `data-skin="pruef"` |
| `css/neu.css` | Gemeinsames Gerüst der drei Test-Designs „Vitrine“, „Wegweiser“ und „Armaturenbrett“: Fenster, Formulare, Kalender, Hofplan, Pickerl, Auswertung, Einstellungen, Handy- und Druckregeln; nur aktiv mit `<html data-n>` |
| `css/vitrine.css` | Test-Design „Vitrine“: großes Bild im Format der gespeicherten Fotos, darunter eine schmale Linie für die Lage. Schrift Red Hat Text (`fonts/red-hat-text*.woff2`, SIL OFL); nur aktiv mit `data-skin="vitrine"`. Farben und Größen stehen oben in der Datei |
| `css/wegweiser.css` | Test-Design „Wegweiser“: Verkehrszeichen für die Lage, Ortstafeln für Stellplätze. Schrift Overpass (`fonts/overpass*.woff2`, SIL OFL); nur aktiv mit `data-skin="wegweiser"` |
| `css/armatur.css` | Test-Design „Armaturenbrett“: Rundinstrumente, Tankuhr je Fahrzeug, Drucktasten. Schrift Jost (`fonts/jost*.woff2`, SIL OFL); nur aktiv mit `data-skin="armatur"` |
| `js/zeichnungen.js` | Fahrzeugzeichnungen für Autos ohne Foto: `ZEICHNUNG.seite(form, farbe)` und `ZEICHNUNG.oben(form, farbe)`; muss vor `basis.js` geladen werden |
| `js/basis.js` | Helfer, Symbole, Zustand, Pflegeplan-Berechnung, Status, Dialoge |
| `js/konto.js` | Anmeldung, Autohäuser, Demo, Sitzung, Abos, Fehlerberichte, Auswertung, Ersteinrichtung |
| `js/verwaltung.js` | Mitarbeiterverwaltung, Entwickler-Bereich, Excel-Export, Kundenübersicht |
| `js/fahrzeuge.js` | Maßnahmen- und Fahrzeug-Dialoge, Fotos, FIN-Auswertung, Erhaltungsladung |
| `js/import.js` | Import von Fahrzeuglisten (Excel, CSV, PDF) inklusive früherer Maßnahmen |
| `js/pdf.js` | Pflegeprotokoll als PDF |
| `js/ansichten.js` | Dashboard, Fahrzeugliste, Fahrzeugansicht, Kalender, Probleme, Pickerl |
| `js/einstellungen.js` | Impressum, Datenschutzerklärung, Einstellungen, Erinnerungs-E-Mails |
| `js/scan.js` | FIN scannen und suchen |
| `js/hofplan.js` | Hofplan: Stellplätze als Karte (Gruppen aus dem Namen, z. B. „GW Platz“ oder „Halle 2 · 14“), Umschalter „Fotos“ und „Draufsicht“ (je Gerät gemerkt, `tqsHofV`), Lage als Linie wie in der Liste, Rundgang-Route, Umparken per Antippen oder Ziehen. Farben: `--hf…`, `--l-late`, `--l-soon`, `--l-ok` |
| `js/schluessel.js` | Reiter „Schlüssel“ in der Fahrzeugansicht: ein Schlüssel-Standort je Fahrzeug (Feld `keyLoc`) |
| `js/arbeitsliste.js` | Gemeinsame Arbeitszeile, Startseite, Rundgang und Fahrzeugkopf aller neueren Designs |
| `js/designs.js` | Gerüst für mehrere Designs: Verzeichnis `SK`, in dem jedes Design seine eigenen Ansichten einträgt, dazu gemeinsame Bausteine (Lage eines Fahrzeugs, Eckdaten, Sortieren, Menü, Ladegerüst, Vorschaubilder) |
| `js/vitrine.js` | Design „Vitrine“: Fahrzeugkarten mit Bild, Lage-Linie und Kamera-Knopf für Startseite, Rundgang, Liste und Fahrzeugakte |
| `js/wegweiser.js` | Design „Wegweiser“: Schilder je Lage, Startseite in drei Spalten, Liste nach Lage gruppiert |
| `js/armatur.js` | Design „Armaturenbrett“: Rundinstrument, Tankuhr, Kilometerzähler für die Standzeit |
| `js/designwahl.js` | Umschalter A/B/C zum Vergleichen, nur zum Testen (Anleitung zum Entfernen steht oben in der Datei) |
| `js/aktualisieren.js` | Animation beim Aktualisieren über das Logo (Logo → Punkt → drehender Pfeil → Logo), läuft über das Neuladen hinweg weiter |
| `js/start.js` | Navigation, Menüs, Notizen, Offline – und der Start der App |
| `sw.js` | Service Worker: Offline-Betrieb und Updates |
| `lib/` | Bibliotheken für PDF-Import, Barcode- und Texterkennung, unverändert und mit fester Version (Lizenzen in `lib/LIZENZEN.txt`) |
| `tools/reminder` | Versand der Erinnerungs-E-Mails (läuft über GitHub Actions) |
| `functions` | Vorbereitete Firebase Cloud Functions |
| `regeln` | Vorschlag für die Firestore-Regeln samt Tests (Anleitung in `regeln/LIESMICH.md`) |
| `tests/sicherheit` | Sicherheitstests: `npm ci && npm test` (braucht Google Chrome). Laufen bei jeder Änderung auch über GitHub Actions |

Die JS-Dateien sind klassische Skripte, die sich einen gemeinsamen globalen Bereich teilen. Die Reihenfolge in `index.html` ist wichtig: `start.js` muss als letzte Datei geladen werden.

## Sicherheit

- **Zugriffsschutz** kommt ausschließlich aus den Firestore-Regeln in der Firebase-Konsole. Alles in diesem Repository ist öffentlich; Prüfungen im Browser sind nur Komfort.
- **Anzeigen von Daten:** Text mit `E()`, Werte innerhalb von `onclick="…('…')"` mit `J()` (nicht `E()`). Daten aus der Datenbank laufen beim Laden durch `cleanL`, `cleanCfg` oder `cleanD` (`js/basis.js`). Neues Freitextfeld → dort in `FREE` eintragen.
- **Neuer externer Dienst** → in der Content-Security-Policy in `index.html` freigeben. **Neue Adresse der App** → in `APP_HOSTS` in `index.html` eintragen.
- **Protokolle von GitHub Actions sind öffentlich:** nie Namen, Adressen, Codes oder Inhalte ausgeben.
- Zugangsdaten stehen nur in den GitHub-Secrets.
- **Neues Feld, mit dem als Text gerechnet wird** (Datum, Schlüsselwort) → in `js/basis.js` bei `TEXT` eintragen, damit ein falscher Datentyp die App nicht lahmlegt.
- **Entwickler-Adresse ändern** → Hash an drei Stellen: `js/konto.js`, `tools/reminder/send.mjs` (Kopie in `functions/`), Firestore-Regeln.
- **Firebase liegt in `lib/`:** Bei einem Update neuen Ordner anlegen und die Pfade in `index.html` und `sw.js` anpassen.

Daten: Firebase Authentication und Cloud Firestore (Region europe-west3, Frankfurt). Die Zugriffsregeln liegen in der Firebase-Konsole.

## Neue Version veröffentlichen

Bei jeder Änderung die Versionsnummer an drei Stellen gleich erhöhen, damit Browser und Offline-Speicher die neuen Dateien laden:

1. `index.html`: `const APPV='…'`
2. `index.html`: alle `?v=…` hinter den CSS- und JS-Dateien
3. `sw.js`: `const N='…'`

## Rechte

© 2026 Mario Huber. Alle Rechte vorbehalten, kein Open Source. Siehe [LICENSE](LICENSE).
