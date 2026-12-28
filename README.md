# doorku Prototyp

Vorführversion der digitalen Türakte als installierbare Web-App. Alle Daten liegen nur im Browser des Geräts (IndexedDB). Es gibt keinen Server, keine echte Anmeldung, und es wird nichts verschickt. Projekte, Personen, Dokumente, Zulassungs- und Artikelnummern sind Beispiele.

## Was sich vorführen lässt

1. **Tür finden:** Suche über Nummer, Raum, Türcode, Bauteil oder Artikelnummer, sonst über Plan, Türliste oder QR-Code.
2. **Türakte:** Überblick, Maße (mit erzeugter Zeichnung), Teile, Nachweise, Absprachen, Einbau, Prüfbuch, Verlauf.
   In der Bauphase gilt die Montagefolge: Das Türblatt lässt sich erst nach Zarge und Bändern als montiert eintragen, das Schloss erst nach dem Türblatt. Die Regeln stehen in `js/akte.js` unter `MOUNT_AFTER`.
3. **Türliste laden:** `.xlsx` oder `.csv`, Spalten werden erkannt und lassen sich zuordnen, danach Prüfung und Abgleich mit vorhandenen Akten. „Mit Beispielliste ausprobieren“ zeigt den Ablauf ohne eigene Datei.
4. **Kurzseite ohne Anmeldung:** QR-Code an der Tür → „Kurzseite ansehen“ (Adresse `#t-CODE`).
5. **Startansicht je Rolle:** oben rechts die Person wechseln, die App öffnet sofort deren Startansicht. Mara Nowak (Wartungsfirma), Anna Vogel (Architektin), Peter Lang (ausführende Firma, zwei Reiter), Lea Winkler (Mieterin), Dr. Uwe Reiter (Prüfer), Emre Kaya (zwei Rollen in einem Projekt). Die Zuordnung aus Rolle und Phase steht in `js/ansichten.js` unter `START`.
6. **Meldung und Wartungsanfrage:** oben rechts als Jonas Brandl (Hausmeister) melden, dann als Mara Nowak (Wartungsfirma) unter „Vorgänge“ annehmen. Interne Notizen der Firma sieht der Kunde nicht.
7. **Prüfbuch:** Eintrag mit Prüfpunkten und Unterschrift. Einträge sind über Prüfsummen verkettet, eine nachträgliche Änderung fällt auf. Das ist eine Demonstration, keine geprüfte rechtssichere Signatur.
8. **Übergabepaket:** ZIP mit allen Akten, Türliste, Dokumenten, Plänen und Fotos, ohne doorku lesbar.
9. **Großprojekt:** Projektmenü → „Großprojekt mit 2.500 Türen laden“ (15 Pläne).

## Aufbau

| Datei | Zweck |
|---|---|
| `index.html` | Gerüst der Seite |
| `js/app.js` | Grundfunktionen, Türliste, Tabelle, Dokumente, Übersichten |
| `js/akte.js` | Speicherung, Rollen und Rechte, Türakte, Prüfbuch, Vorgänge, Plan, Wartung, QR-Code, Kurzseite |
| `js/ansichten.js` | Startansichten je Rolle: Tür finden, Wartung und Meldungen, Türliste, Montage, Überblick |
| `js/liste.js` | Excel-Import und -Export, Übergabepaket |
| `js/demo.js` | Beispieldaten |
| `js/start.js` | Start der App |
| `css/` | Gestaltung |
| `sw.js` | Offline-Betrieb nach dem ersten Aufruf |
| `vendor/` | PDF.js 3.11.174 und jsQR 1.4.0 (Apache-2.0), qrcode-generator 2.0.4, fflate 0.8.4 und read-excel-file 9.3.32 (MIT) |

Die Skripte sind klassische Skripte mit gemeinsamem Namensraum, die Reihenfolge in `index.html` zählt. Ein Bauschritt ist nicht nötig. Lokal testen: `python3 -m http.server` im Ordner starten und http://localhost:8000 öffnen.

## Nach Änderungen

In `sw.js` die Zahl `V` erhöhen und in `index.html` dieselbe Zahl hinter `?v=` setzen, damit installierte Apps die neuen Dateien laden.

## Daten

- Projektmenü → „Sicherung exportieren“ und „Sicherung importieren“. Ohne Sicherung sind die Daten nach dem Löschen der Browserdaten weg.
- Daten aus älteren Versionen werden übernommen, das Beispielprojekt „Bürohaus Lindenhof“ kommt dazu.
- „Demo-Daten zurücksetzen“ löscht alle Eingaben und stellt den Vorführstand her.
- Die Phase des Projekts (Planung, Bauphase, Nutzung) bestimmt, welche Ansichten vorn stehen und ob Prüffristen überwacht werden.
