# Fünfstetten

Öffne nach dem Klonen `index.html` im Browser. Das Spiel läuft offline.
Für Änderungen am Spielcode und an der fertigen Karte reicht ein Texteditor.
Die Steuerung steht in [Anleitung.txt](Anleitung.txt).

## Kartenwerkzeuge und Tests

Alle Befehle im Projektstamm ausführen. Die Kartenwerkzeuge verwenden relative
Pfade wie `data/osm.xml`. Die Rohdaten und die verarbeiteten Karten sind in Git.

Mit Python 3.13 unter Windows in PowerShell eine eigene Umgebung einrichten.
Für die Installation ist eine Internetverbindung erforderlich.

```powershell
py -3.13 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Unter macOS oder Linux mit `python3.13 -m venv .venv` beginnen und
`.venv/bin/python` als Python-Befehl verwenden.

Der Browsertest benötigt Microsoft Edge und prüft das lokal erstellte
Spielpaket. Vor jedem Test das Paket neu erzeugen.

```powershell
.\.venv\Scripts\python.exe data/save.py
.\.venv\Scripts\python.exe data/qa.py
```

Mit Node.js lässt sich unabhängig davon `node data/speed-test.cjs` ausführen.
Sicherungen, Spielpakete, Testbilder in `data/checks` und installierte
Python-Pakete bleiben lokal.

## Ortsdetails aktualisieren

Im Projektstamm erzeugt `.\.venv\Scripts\python.exe data/local_detail.py`
die Datei `local-detail.js` aus den vorhandenen Höhendaten, Luftbildern,
Gebäuden und Straßen. Die Datei gehört zum Spiel und wird mit versioniert.
Mit `.\.venv\Scripts\python.exe data/render_check.py vergleich` lassen sich
vier Ansichten speichern und die Bildintervalle in Edge messen.

Für die Gärten zuerst `.\.venv\Scripts\python.exe data/plots.py` ausführen.
Das Skript schreibt die in 27 DOP20-Ausschnitten nachgezeichneten Linien und
Objekte nach `plots.js`. Die Zahlen hinter @ beschreiben die linke obere Ecke
eines Ausschnitts in Spielkoordinaten. Die folgenden Punkte sind Pixelpaare
in Richtung Osten und Süden mit fünf Pixeln je Meter.

`.\.venv\Scripts\python.exe data/yard_map.py` erzeugt `yard-map.js` aus
den beiden DOP20-Kacheln und dem normalisierten Oberflächenmodell.
Beide erzeugten JS-Dateien gehören neben `gardens.js` zum Offline-Spiel.
