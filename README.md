# Zahnputz-Fee

Zahnputz-Timer für Kinder ab ca. 5 Jahren, als Web-App (eine HTML-Datei, läuft im Browser, z. B. Chrome auf Android). Keine Verbindung zur Zahnbürste, die Daten bleiben lokal auf dem Gerät. Nur die Sterne und die Erinnerungen laufen auf Wunsch über Firebase.

## Ablauf (2 Minuten)

Vier Abschnitte à 30 Sekunden, passend zum 30-s-Takt der elektrischen Zahnbürste:

1. Kauflächen ("Schrubben"): 15 s unten, 15 s oben
2. Außenseiten ("Zähne zeigen"): 15 s unten, 15 s oben
3. Innenseiten ("Innen"): 15 s unten, 15 s oben
4. 30 s frei: Elternteil putzt nach oder Kind putzt frei (vorher wählbar)

Vorher Countdown 3-2-1, danach Jubel-Animation und ein Stern im Wochenkalender (morgens/abends).

## Kurz mal putzen (1 Minute)

Kleiner blauer Knopf mit 2 Flocken unter dem großen Start-Knopf (4 Flocken). 30 s unten, 30 s oben, ohne Stimme. Am Ende nur Lob, kein Stern im Kalender.

## Bedienung

- Start-Knopf auf dem Startbildschirm, große Pause-Taste während des Putzens.
- Eltern-Bereich: Zahnrad **3 Sekunden gedrückt halten**. Dort u. a. die Sternenkarte der Woche (nur zum Ansehen), Stimme, Name der Fee, Uhrzeit für Hell/Dunkel und Schnelltest.
- Farbwelt wechselt nach Uhrzeit: morgens hell (Pastell), abends Nachthimmel.

## Dateien

- `index.html`: die komplette App
- `voices/<name>/01-countdown.mp3 … 07-super.mp3`: Ansagen pro Stimme (Papa, Mama, Jana, Opa, Doris). Fehlt eine Datei, nutzt die App die Sprachausgabe des Geräts.
- `manifest.webmanifest`, `icons/`: Name und Icon für die Installation auf dem Handy
- `screens/`: Screenshots des Startbildschirms

## Sterne zwischen Handys abgleichen

Über Firebase Firestore. Im Eltern-Bereich auf jedem Handy denselben Familiencode eintragen. Gespeichert werden nur Datum, morgens/abends und Stern. Ohne Verbindung sammelt das Handy weiter und gleicht später ab.

- `FIREBASE` in `index.html`: `projectId` und `apiKey` des Firebase-Projekts (öffentliche Kennungen). Leer heißt: kein Abgleich.
- `firestore.rules`: Zugriffsregeln, in der Firebase-Konsole einfügen. Sie enthalten nur den SHA-256-Wert des Familiencodes. Der Code selbst gehört nicht ins Repo.

## Erinnerungen (Push)

Im Eltern-Bereich lassen sich je Wochentag eine Uhrzeit morgens und abends einstellen und die Erinnerungen pro Handy einschalten. Voraussetzung: Familiencode eingetragen und App in Chrome auf Android installiert.

- `sw.js`: zeigt die Push-Meldung an (kein Offline-Speicher).
- Firestore-Dokument `erinnerungen/<Familiencode>`: Uhrzeiten und Push-Adressen der Handys, Zugriff über `firestore.rules`.
- `push/` und `.github/workflows/erinnerungen.yml`: Versand über GitHub Actions. GitHub startet geplante Läufe oft verspätet, daher schaut jeder Lauf 150 Minuten voraus, wartet auf den Termin und holt Verpasstes bis 60 Minuten nach.
- Nötige Secrets (Settings > Secrets and variables > Actions): `VAPID_PRIVATE_KEY`, `FAMILIENCODE`. Beide gehören nie ins Repo.
- Test: Actions > „Erinnerungen verschicken“ > Run workflow. Zeitrechnung prüfen: `cd push && npm ci && npm test`.
- GitHub schaltet geplante Läufe in öffentlichen Repos nach 60 Tagen ohne Aktivität ab. Dagegen macht `wachhalten.yml` einen kleinen Commit, sobald der letzte 30 Tage alt ist. Falls das einmal nicht greift: Der Eltern-Bereich warnt, wenn der Versand über 24 Stunden still ist. Dann unter Actions auf „Enable workflow“ tippen.

## Lokal starten

`index.html` im Browser öffnen, oder für Audio zuverlässiger einen kleinen Webserver nutzen:

```
python3 -m http.server 8000
```

Dann `http://localhost:8000` aufrufen.

## Neue Stimme hinzufügen

1. Ordner `voices/<id>/` mit den 7 MP3-Dateien anlegen (Namen wie oben).
2. In `index.html` im Array `VOICES` einen Eintrag `{id:'<id>', name:'<Anzeigename>'}` ergänzen.

## Online öffnen

Die App läuft über GitHub Pages: https://readysetrob.github.io/zahnputz-fee/

Installieren auf Android: Seite in Chrome öffnen, Menü (⋮), „Zum Startbildschirm hinzufügen“, dann „Installieren“.

**Hinweis:** Das Repo und die Seite sind öffentlich. Die Sprachaufnahmen in `voices/` sind damit für jeden abrufbar.
