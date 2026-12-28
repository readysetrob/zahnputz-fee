# Zahnputz-Fee

Zahnputz-Timer für Kinder ab ca. 5 Jahren, als Web-App (eine HTML-Datei, läuft im Browser, z. B. Chrome auf Android). Keine Verbindung zur Zahnbürste, die Daten bleiben lokal auf dem Gerät. Nur die Sterne können auf Wunsch zwischen mehreren Handys abgeglichen werden.

## Ablauf (2 Minuten)

Vier Abschnitte à 30 Sekunden, passend zum 30-s-Takt der elektrischen Zahnbürste:

1. Kauflächen ("Schrubben"): 15 s unten, 15 s oben
2. Außenseiten ("Zähne zeigen"): 15 s unten, 15 s oben
3. Innenseiten ("Innen"): 15 s unten, 15 s oben
4. 30 s frei: Elternteil putzt nach oder Kind putzt frei (vorher wählbar)

Vorher Countdown 3-2-1, danach Jubel-Animation und ein Stern im Wochenkalender (morgens/abends).

## Bedienung

- Start-Knopf auf dem Startbildschirm, große Pause-Taste während des Putzens.
- Eltern-Bereich: Zahnrad **3 Sekunden gedrückt halten**. Dort u. a. Stimme, Name der Fee, Uhrzeit für Hell/Dunkel und Schnelltest.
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
