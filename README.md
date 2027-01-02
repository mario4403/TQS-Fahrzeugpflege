# Fahrzeugpflege

Web-App zur Dokumentation der Fahrzeugpflege im Autohaus (12V-Batterie, Reifendruck, HV-Batterie, Bremsen, Folie, Säuberung) nach festem Pflegeplan. Mehrere Autohäuser (Mandanten) mit getrennten Daten.

## Aufbau

Reines HTML, CSS und JavaScript ohne Framework und ohne Build-Schritt. Was hier liegt, lädt der Browser genau so.

| Datei | Inhalt |
| --- | --- |
| `index.html` | Seitengerüst, Anmeldebildschirm, Firebase-Konfiguration, Versionsnummer, lädt CSS und JS |
| `css/app.css` | Aufbau: Raster, Bauteile, Handy-Ansicht |
| `css/vitrine.css` | Aussehen: Farben (hell/dunkel) und Größen oben in der Datei, danach alle Bauteile. Jede Regel beginnt mit `:root[data-n]`, damit sie über den Regeln aus `app.css` steht. Schrift Red Hat Text, lokal ausgeliefert (`fonts/red-hat-text*.woff2`, SIL OFL) |
| `js/zeichnungen.js` | Fahrzeugzeichnungen für Autos ohne Foto: `ZEICHNUNG.seite(form, farbe)` und `ZEICHNUNG.oben(form, farbe)`; muss vor `basis.js` geladen werden. Angezeigt werden sie wie Fotos als `<img>` mit kurzer Adresse (`zeichURL`, `picOf` in `basis.js`), damit sie nicht hundertfach in der Seite stehen |
| `js/basis.js` | Helfer, Symbole, Zustand, Pflegeplan-Berechnung, Status, Dialoge, gebündeltes Speichern (`writeAll`) |
| `js/bewegung.js` | Neu zeichnen ohne Neuaufbau (`morph`) und alle Bewegungen: gleitende Listen, Fenster, Meldungen, Wischen, Foto, Hell/Dunkel |
| `js/konto.js` | Anmeldung, Autohäuser, Demo, Sitzung, Abos, Fehlerberichte, Auswertung, Ersteinrichtung |
| `js/verwaltung.js` | Mitarbeiterverwaltung, Entwickler-Bereich, Excel-Export, Kundenübersicht |
| `js/fahrzeuge.js` | Maßnahmen- und Fahrzeug-Dialoge, Fotos, FIN-Auswertung, Erhaltungsladung |
| `js/import.js` | Import von Fahrzeuglisten (Excel, CSV, PDF) inklusive früherer Maßnahmen |
| `js/pdf.js` | Pflegeprotokoll als PDF |
| `js/ansichten.js` | Fahrzeugansicht mit Reitern, Kalender, Notizen, Probleme, Pickerl |
| `js/einstellungen.js` | Impressum, Datenschutzerklärung, Einstellungen, Erinnerungs-E-Mails |
| `js/scan.js` | FIN scannen und suchen |
| `js/hofplan.js` | Hofplan: Stellplätze als Karte (Gruppen aus dem Namen, z. B. „GW Platz“ oder „Halle 2 · 14“), Umschalter „Fotos“ und „Draufsicht“ (je Gerät gemerkt, `tqsHofV`), Lage als Linie wie in der Liste, Rundgang-Route, Umparken per Antippen oder Ziehen. Farben: `--hf…`, `--l-late`, `--l-soon`, `--l-ok` |
| `js/schluessel.js` | Reiter „Schlüssel“ in der Fahrzeugansicht: ein Schlüssel-Standort je Fahrzeug (Feld `keyLoc`) |
| `js/arbeitsliste.js` | Rundgang und Kalenderwoche: Fahrzeuge mit ihren offenen Maßnahmen, Fälligkeitstexte |
| `js/vitrine.js` | Startseite, Fahrzeugkarten mit Bild und Lage-Linie, Fahrzeugliste, Kopf der Fahrzeugakte, Ladegerüst |
| `js/aktualisieren.js` | Animation beim Aktualisieren über das Logo (Logo → Punkt → drehender Pfeil → Logo), läuft über das Neuladen hinweg weiter |
| `js/suche.js` | Suche über alles (Strg+K oder /), Tastenkürzel und ihre Übersicht |
| `js/verlauf.js` | Zurück-Taste und Wischgeste: Seiten und Fenster im Verlauf des Browsers, Rollstand |
| `js/start.js` | Navigation, Menüs, Notizen, Offline – und der Start der App |
| `sw.js` | Service Worker: Offline-Betrieb und Updates |
| `lib/` | Bibliotheken für PDF-Import, Barcode- und Texterkennung, unverändert und mit fester Version (Lizenzen in `lib/LIZENZEN.txt`) |
| `tools/reminder` | Versand der Erinnerungs-E-Mails (läuft über GitHub Actions) |
| `functions` | Vorbereitete Firebase Cloud Functions |
| `regeln` | Vorschlag für die Firestore-Regeln samt Tests (Anleitung in `regeln/LIESMICH.md`) |
| `tests/sicherheit` | Sicherheitstests: `npm ci && npm test` (braucht Google Chrome). Laufen bei jeder Änderung auch über GitHub Actions |

Die JS-Dateien sind klassische Skripte, die sich einen gemeinsamen globalen Bereich teilen. Die Reihenfolge in `index.html` ist wichtig: `start.js` muss als letzte Datei geladen werden.

## Neu zeichnen, Speichern, Bewegung

- **Neu zeichnen:** Die Ansichten liefern HTML als Text, `render()` übernimmt nur die Unterschiede. Einträge in Listen brauchen eine feste Kennung (`data-k="t:…"`), sonst erkennt `morph()` sie nach dem Umsortieren nicht wieder. `data-num` lässt eine Zahl beim Ändern rollen, `data-own` nimmt ein Element davon aus. `render({bg:1})`: neue Daten im Hintergrund, Eingaben und offene Menüs bleiben stehen.
- **Speichern:** Mehrere Änderungen gehen mit `writeAll([[art, pfad, daten, fin, historie], …])` in einem Paket hinaus. Die App wartet höchstens 300 ms auf den Server; lehnt er danach noch ab, nimmt Firebase die Änderung zurück, und eine Meldung sagt es.
- **Bewegung** zeigt, was sich geändert hat, und hält nie auf: Der Zustand gilt mit dem Klick, nicht am Ende der Bewegung. Bewegt werden nur Lage und Deckkraft, bis etwa 300 ms (Fenster am Handy 380 ms). Jede Bewegung muss sich mittendrin umkehren lassen, darum Übergänge oder `animate()` statt `@keyframes`. Keine Bewegung beim Tippen, bei Bedienung über die Tastatur und bei „Bewegung reduzieren“.
- **Historie** eines Fahrzeugs lädt erst beim Öffnen des Reiters (`logOf`).

## Sicherheit

- **Zugriffsschutz** kommt ausschließlich aus den Firestore-Regeln in der Firebase-Konsole. Alles in diesem Repository ist öffentlich; Prüfungen im Browser sind nur Komfort.
- **Anzeigen von Daten:** Text mit `E()`, Werte innerhalb von `onclick="…('…')"` mit `J()` (nicht `E()`). Daten aus der Datenbank laufen beim Laden durch `cleanL`, `cleanCfg` oder `cleanD` (`js/basis.js`). Neues Freitextfeld → dort in `FREE` eintragen.
- **Neuer externer Dienst** → in der Content-Security-Policy in `index.html` freigeben. **Neue Adresse der App** → in `APP_HOSTS` in `index.html` eintragen.
- **Protokolle von GitHub Actions sind öffentlich:** nie Namen, Adressen, Codes oder Inhalte ausgeben.
- Zugangsdaten stehen nur in den GitHub-Secrets.
- **Neues Feld, mit dem als Text gerechnet wird** (Datum, Schlüsselwort) → in `js/basis.js` bei `TEXT` eintragen, damit ein falscher Datentyp die App nicht lahmlegt.
- **Namen** dürfen nur Buchstaben und Ziffern enthalten, dazwischen Leerzeichen oder Bindestrich (`nameOk` in `js/konto.js`, `okName` in den Regeln).
- **Konto löschen** entfernt zuerst Erinnerungs-Mails, Einladung und Mitarbeitereintrag, dann das Konto (`acctRest` in `js/verwaltung.js`). Die Regeln müssen das Entfernen des eigenen Eintrags erlauben.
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
