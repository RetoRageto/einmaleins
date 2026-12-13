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

## Gut zu wissen

- Gespeichert werden Übungsstand, Münzen, Zimmer und die Eltern-PIN, kein Name.
- Wer den Familiencode kennt, kann den Stand lesen und ändern.
- Die Eltern-PIN ist eine Kindersicherung, kein echter Schutz.
- Ohne Internet läuft die App weiter und gleicht später ab.
