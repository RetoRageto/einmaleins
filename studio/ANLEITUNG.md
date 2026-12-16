> Hinweis: Im Repository liegen die Dateien dieses Spiels im Ordner `studio/` (Einstieg: `index.html` im Hauptordner, Abgleich: `core/sync.js`).
> Wo unten `items.js`, `app.js` usw. steht, sind die Dateien in `studio/` gemeint.

# 1×1 Studio einrichten

Dauer: etwa 30 Minuten, einmalig, am PC. Beide Konten (GitHub, Google) gehören einem Erwachsenen.
Das Kind braucht kein Konto. Die Menünamen bei GitHub und Firebase können leicht abweichen.

## Teil 1: Abgleich einrichten (Firebase, Gratis-Tarif «Spark»)

1. https://console.firebase.google.com öffnen, mit Google-Konto anmelden.
2. Neues Projekt erstellen (z. B. `einmaleins`). Google Analytics ausschalten.
3. Im Menü **Firestore Database** öffnen → **Datenbank erstellen**.
   Standard Edition, Datenbank-ID `(default)` lassen, Standort z. B. `europe-west6` (Zürich),
   **Produktionsmodus** wählen.
4. Dort den Reiter **Regeln** öffnen, alles ersetzen durch das Folgende und **Veröffentlichen**:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /familien/{code} {
      allow get: if code.size() >= 20;
      allow create, update: if code.size() >= 20
        && request.resource.data.keys().hasOnly(['data'])
        && request.resource.data.data is string
        && request.resource.data.data.size() < 200000;
    }
  }
}
```

5. Zahnrad → **Projekteinstellungen** → **Allgemein** → «Meine Apps» → Web-Symbol `</>`.
   App registrieren (Hosting nicht ankreuzen). Aus dem angezeigten Code braucht ihr nur
   `projectId` und `apiKey`.
6. Auf dem PC die Datei `config.js` mit dem Editor öffnen, beide Werte zwischen die
   Anführungszeichen setzen und speichern.

## Teil 2: App ins Netz stellen (GitHub Pages, gratis)

1. Auf https://github.com ein Konto erstellen.
2. **New repository**, Name `einmaleins`, Sichtbarkeit **Public**, erstellen.
3. Auf **uploading an existing file** klicken, alle Dateien aus dem entpackten Ordner
   hineinziehen (die Dateien, nicht den Ordner) → **Commit changes**.
4. **Settings** → **Pages** → Source: **Deploy from a branch**, Branch `main`, Ordner `/ (root)` → **Save**.
5. Nach ein paar Minuten (höchstens etwa 10) läuft die App unter
   `https://DEINNAME.github.io/einmaleins/`

GitHub schickt eventuell eine Warnung, dass ein Google-API-Schlüssel öffentlich sei.
Der Web-Schlüssel von Firebase ist dafür gedacht, in der Webseite zu stehen; den Zugriff
begrenzen die Regeln aus Teil 1. Keine anderen Passwörter oder Schlüssel hochladen.

## Teil 3: Geräte verbinden

**Erstes Gerät (z. B. PC):**
1. App öffnen → **Eltern** → PIN festlegen. Keine PIN verwenden, die sonst wichtig ist.
2. Ganz unten **Familiencode erzeugen**, dann **Code kopieren** und euch selbst schicken.

**Handy:**
1. Adresse öffnen und zuerst zum Startbildschirm hinzufügen:
   - iPhone (Safari): Teilen → «Zum Home-Bildschirm»
   - Android (Chrome): Menü ⋮ → «App installieren» bzw. «Zum Startbildschirm hinzufügen»
2. **Die App über das neue Symbol öffnen** → Eltern → irgendeine PIN → Code einfügen → **Verbinden**.
   Danach gilt die PIN vom ersten Gerät.

Auf dem iPhone ist das wichtig: Safari und das Symbol auf dem Startbildschirm speichern getrennt.

**Test:** Auf einem Gerät eine Runde spielen, das andere öffnen. Die Münzen müssen übereinstimmen.

## So funktioniert das Spiel

- Alle Reihen von 1×1 bis 12×12 (78 Rechnungen, Tauschaufgaben zählen einmal), 15 Aufgaben pro Runde.
  Im Elternbereich könnt ihr einzelne Reihen auswählen.
- Neue Rechnungen kommen nach und nach und gemischt dazu: zuerst vor allem mit 2, 5 und 10,
  dann mit 3, 4, 9 und 11, zuletzt mit 6, 7, 8 und 12.
- Falsche Antwort: Lösung eintippen, die Rechnung kommt kurz darauf nochmals.
- ★ gemeistert: 3 schnelle richtige Antworten (innerhalb des Zeitbalkens) in Folge, verteilt auf mindestens 2 Tage.
  Eine falsche oder zu langsame Antwort setzt die Serie dieser Rechnung zurück. Frühestens am zweiten Tag möglich.
- Zeitbalken von 5 Sekunden (einstellbar). Richtige Antwort: 5, 4, 3 oder 2 Münzen je nach Tempo,
  nach Ablauf noch 1. Gemessen wird bis zur letzten Ziffer.
- Zusätzlich: neu gemeistert +10, erste Runde des Tages +15, weitere +5.
  Gutgeschrieben wird am Rundenende; ab der 5. Runde am Tag gibt es weiterhin Münzen, aber nur die halbe Menge (mindestens 1 pro richtiger Antwort).
- Mit den Münzen kauft das Kind Möbel, Deko, Wandfarben und Böden für sein Zimmer.
- **Masse üben** (Knopf auf dem Startbildschirm): Umrechnen von Länge (km, m, dm, cm, mm), Gewicht (t, kg, g, mg),
  Hohlmasse (hl, l, dl, cl, ml) und Geld (Franken und Rappen, dazu Summen und Rückgeld). Beispiel: «3600 m = ? km».
  Das Kind wählt ein Thema oder «Alles gemischt». Eine Runde hat 12 Aufgaben, der Zeitbalken dauert 20 Sekunden.
  Die Aufgaben beginnen leicht (ganze Zahlen) und werden schwerer (Kommazahlen, Mischaufgaben wie «2 m 35 cm»).
  Gemeistert (⭐) ist eine Aufgabenart nach 3 schnellen richtigen Antworten in Folge, verteilt auf mindestens 2 Tage.
  Münzen und Tagesbonus gelten gemeinsam mit dem 1×1: Runden aus beiden Bereichen zählen zu den 4 vollen Runden am Tag.
  Sachen lassen sich ziehen, drehen und ins Lager räumen.

## Zimmer, Haus und Türen

- Das Haus-Tab zeigt den Grundriss der Wohnung. Ein Zimmer öffnet, wenn im Thema des vorherigen Zimmers genug gemeistert ist (zurzeit 70 %).
- Im Zimmer führen Türen zum Nachbarzimmer: In den hinteren Wänden sind es Türöffnungen, an den vorderen Kanten Lücken in der niedrigen Brüstung mit Fussmatte.
  Antippen (im Ansehen-Modus) wechselt das Zimmer, die Tür zum Flur öffnet den Grundriss. Vor jeder Tür bleibt ein Feld frei.

### Neue Wohnung hinzufügen (für den Bastler)

Alles steht in **houses.js**. Eine Wohnung ist ein Eintrag in `HOUSES`: Flächen (`spaces`: Zimmer, Flur, Platzhalter) als Rechtecke `[x, y, Breite, Höhe]` in Feldern (1 Feld ≈ 0,5 m)
und Türen (`doors`) zwischen zwei Flächen. Karte, Wände, Türen im Zimmer, Freischaltung und Navigation entstehen daraus automatisch.
Die ausführliche Anleitung steht als Kommentar am Anfang von houses.js. Zur Kontrolle meldet `Houses.validate(Houses.HOUSES[0])` in der Browser-Konsole Überlappungen,
Türen, die nicht an einer Wand liegen, und Zimmer ohne Weg zur Wohnungstür (leere Liste = in Ordnung). Welche Wohnung gilt, bestimmt der erste Eintrag in `HOUSES`.
Möbel für ein bestimmtes Zimmer (z. B. Bad) tragen in items.js `area: 'bad'` und erscheinen im Shop nur in Zimmern mit `furnish: 'bad'` in houses.js.
Nach Änderungen an einer Datei: in sw.js die Versionsnummer (`einmaleins-vNN`) erhöhen, damit Handys die neue Fassung laden.

## Gut zu wissen

- Gespeichert werden Übungsstand, Münzen, Zimmer und die Eltern-PIN, kein Name.
- Wer den Familiencode kennt, kann den Stand lesen und ändern.
- Die Eltern-PIN ist eine Kindersicherung, kein echter Schutz.
- Ohne Internet läuft die App weiter und gleicht später ab.


## Übungsthemen (themen.js)

Jedes Zimmer hat in houses.js ein `topic`. Die Aufgaben dazu kommen aus einem Modul mit derselben Schnittstelle wie masse.js:
`KEYS` (Aufgabenarten, leicht vor schwer), `CATS`/`CAT_ORDER` (Bereiche im Menü), `keysOf(cat)`, `make(key, rnd)` → `{key, cat, text, [html], unit, [pre], answer, shown, [solution]}`, `isRight`, `BAR_SEC` (optional `barSecOf(key)`), `ROUND_LEN`.

Aktuell: `masse` (Küche), `grund` (Bad, Grundrechenarten), `gross` (Wohnzimmer, Grosses Einmaleins), `brueche` (Loggia, Brüche).
Freischalten: Das Zimmer öffnet sich, wenn das Thema des Vorgänger-Zimmers (`need.from`) zu `need.pct` % gemeistert ist.

**Thema einem anderen Zimmer geben:** in houses.js bei dem Zimmer `topic` und `topicName` ändern (und bei Bedarf `need`). Mehr ist nicht nötig.
**Neues Thema:** Modul in themen.js bauen, in `TOPICS` und `ORDER` eintragen, dann in houses.js einem Zimmer als `topic` geben.
Die Ergebnisse stehen unter eindeutigen Schlüsseln in `state.units` (z. B. `plus|3|c`, `gm|14x7`, `teil|3/4`); neue Themen brauchen eigene Schlüssel.

## Wandmöbel mit Tiefe

Wandmöbel (`kind: 'wall'`) bekommen als Argument ein Werkzeug `S` (für die linke oder rechte Wand) und zeichnen damit echte Körper:
`S.box(x0, z0, x1, z1, d0, d1, farbe)` = Quader (x entlang der Wand, z nach oben, d = Abstand von der Wand in Kästchen),
`S.at(d, svg)` schiebt eine flache Zeichnung auf die Tiefe d, `S.poly`, `S.line`, `S.disc` für Schrägen, Haken und runde Scheiben.
Mit `dep: …` im Möbel wird die grösste Tiefe angegeben (für Grenzen und Antippfläche).

## Türen zum Flur

Eine Tür zum Flur führt direkt in das nächste offene Zimmer, dessen Tür im Flur am nächsten liegt. Ist keines offen, öffnet sich der Grundriss.

## Shop: Kategorien, Stile und Varianten

Jedes Möbel hat `cat` (Reiter im Shop, Liste `CATEGORIES` in items.js), optional `sub` (Überschrift im Reiter, z. B. «Einzelbetten») und optional `style`
(`skandi`, `modern`, `land`, `girlie`; Liste `STYLES`). Ohne `style` passt das Möbel zu jedem Stil und erscheint auch bei gewähltem Stilfilter.
Für schon vorhandene Möbel stehen die Angaben in der Tabelle `META` in items.js; neue Möbel tragen sie direkt im Eintrag.

Mehrere Varianten desselben Möbels entstehen mit einer Bau-Funktion mit Parametern (Beispiel: `birkeBed(G, W)` für Einzel- und Doppelbett).
So braucht ein neuer Stil nur eine andere Farbe und andere Details, nicht eine ganz neue Zeichnung.

Betten: 5 Einzelbetten und 5 Doppelbetten in allen vier Stilen (`bett_*`, `dbett_*`).
