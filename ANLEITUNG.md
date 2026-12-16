# 1×1 Studio und Brainstack

Zwei Spiele, eine gemeinsame Basis. Rechnungen, Zeitbalken, Münzen, Lernlogik, Karte, Elternbereich und
Abgleich stecken im Ordner `core/` und gelten für beide. Eine Korrektur dort kommt in beiden Spielen an.

| Ordner / Datei | Inhalt |
|---|---|
| `core/` | Gemeinsame Basis: `logic.js` (Lernlogik, unverändert), Üben, Karte, Eltern, Abgleich, Grund-Design |
| `config.js` | Firebase-Werte, gilt für beide Spiele |
| `index.html`, `studio/` | 1×1 Studio (Tochter), Adresse bleibt gleich. Eigene Lernlogik (`studio/logic.js`), Zimmer, Häuser, Themen, Shop: siehe `studio/ANLEITUNG.md`. Nutzt `core/sync.js` für den Abgleich |
| `karten/` | Brainstack (Sohn), Sammelkartenspiel |

Adressen nach dem Hochladen:
- Studio: `https://DEINNAME.github.io/einmaleins/` (wie bisher)
- Brainstack: `https://DEINNAME.github.io/einmaleins/karten/`

Sollen die Spiele nicht öffentlich erreichbar sein: siehe `CLOUDFLARE.md` (Anmeldung per E-Mail-Code, gratis).

## Update hochladen (bestehendes Repository)

1. **config.js:** Steht in deiner `config.js` auf GitHub schon `projectId` und `apiKey`, lade meine
   `config.js` nicht hoch (sie ist leer). Sonst die zwei Werte wie bisher eintragen.
2. Im Repository **Add file → Upload files**. Die Ordner `core`, `studio` und `karten` sowie
   `index.html`, `sw.js`, `ANLEITUNG.md`, `CLOUDFLARE.md`, `wrangler.jsonc` und `.assetsignore` hineinziehen (geht mit Chrome, Edge oder Firefox). → **Commit changes**.
3. Nicht mehr gebraucht und löschbar (Datei anklicken → **⋯** → **Delete file**):
   im Hauptordner `app.js`, `items.js`, `logic.js`, `style.css`, `sync.js` und, falls du ihn schon
   hochgeladen hattest, der ganze Ordner `monster/`.
4. Nach ein paar Minuten das Studio einmal öffnen. Der Stand deiner Tochter und ihr Familiencode bleiben erhalten.

Firebase muss nicht angepasst werden. Brainstack legt mit seinem eigenen Familiencode
einfach ein eigenes Dokument in derselben Datenbank an.

## Brainstack für deinen Sohn einrichten

**Erstes Gerät:** `…/einmaleins/karten/` öffnen → **Eltern** → eigene PIN → **Familiencode erzeugen** →
**Code kopieren** und euch schicken.

**Weitere Geräte:** Die Brainstack-Adresse öffnen und zum Startbildschirm hinzufügen (Android: ⋮ →
«App installieren», iPhone: Teilen → «Zum Home-Bildschirm»). **Über das neue Symbol öffnen** →
Eltern → irgendeine PIN → Code einfügen → **Verbinden** (zweimal tippen). Das Gerät übernimmt dabei den
Familien-Stand samt deiner PIN; was es vorher allein gesammelt hat, verfällt.

**Wichtig:** Die Eltern-PIN legt fest, wer zuerst auf «Eltern» tippt. Richte sie also ein, bevor dein Sohn das Gerät
bekommt. Mit der PIN lassen sich Welten freischalten (gibt Willkommens-Packs), die Fokus-Welt setzen und Zeitbalken
und Rundenlänge ändern.

Der Code des Studios funktioniert im Brainstack nicht und umgekehrt (es kommt eine Meldung, nichts wird vermischt).
Beide Spiele können auf demselben Gerät laufen, sie speichern getrennt.

## Welten festlegen

Die Datei `karten/welten.js` bestimmt Nummer, Name, Mathe-Thema und Münz-Faktor jeder Welt:

| Nr. | Welt | Thema (`thema`) | Münz-Faktor |
|---|---|---|---|
| 1 | Kanto | 1×1 (`einmaleins`) | ×1 |
| 2 | Johto | Teiler & Primzahlen: ggT, kgV, Primzahlen, Potenzen und Primfaktorzerlegung, alles im Kopf lösbar (Schlüssel `brueche`) | ×1,5 |
| 3 | Hoenn | Negative Zahlen (`negativ`) | ×1,5 |
| 4 | Sinnoh | Rechenregeln: Punkt vor Strich, Klammern, Potenzen (`regeln`) | ×2 |
| 5 | Unova | Variablen: Einsetzen (`variablen`) | ×2 |
| 6 | Kalos | Terme vereinfachen, ausmultiplizieren, ausklammern (`terme`) | ×2,5 |
| 7 | Alola | Gleichungen I (`gleichungen`) | ×2,5 |
| 8 | Galar & Hisui | Gleichungen II: x auf beiden Seiten, Klammern (`gleichungen2`) | ×3 |
| 9 | Paldea | Prozent, Dreisatz, Textaufgaben (`prozent`) | ×3 |

Namen und Faktoren dürft ihr frei ändern. Die Themen lassen sich untereinander tauschen, zum Beispiel
um die Reihenfolge später an das Schulbuch anzupassen. Die Welten öffnen sich in der Reihenfolge ihrer Nummer.

## Eigene Kartenbilder einbauen

Solange keine Bilder da sind, zeigt Brainstack 1'000 Platzhalter, verteilt auf die Welten. Sobald du
eigene Bilder einbaust, gelten nur noch deine Karten.

**Dateinamen:** `REGION_NUMMER_SELTENHEIT.jpg`, zum Beispiel `Unova_0629_Common.jpg`
- REGION: Name der Welt wie in `welten.js` (Kanto, Johto, Hoenn, Sinnoh, Unova, Kalos, Alola, Galar & Hisui,
  Paldea). Gross-/Kleinschreibung, Leerzeichen, `_`, `-` und `&` spielen keine Rolle, also geht für
  Galar & Hisui z.B. `Galar_Hisui_0870_Rare.jpg`.
- NUMMER: 1 bis 9999, jede Nummer nur einmal. Das ist die Kartennummer im BrainDex (#0217).
- SELTENHEIT: `Common`, `Uncommon`, `Rare`, `Double_Rare`, `Ultra_Rare` oder `Hyper_Rare`
  (mit Unterstrich statt Leerzeichen, Gross-/Kleinschreibung egal)
- Format: am besten 5:7, etwa 600 × 840 Pixel, JPG mit rund 80–150 KB. Andere Formate werden zugeschnitten.

**Schritte:**
1. `…/einmaleins/karten/werkzeug.html` im Browser am PC öffnen → **Ordner wählen** (der Ordner mit allen Bildern).
   Das Werkzeug prüft die Namen und zeigt pro Welt, wie viele Karten welcher Seltenheit es gefunden hat.
   Die Bilder verlassen deinen PC dabei nicht.
2. **Paket erstellen** → du bekommst `karten-paket.zip` mit `cards.js` und dem Ordner `mini/` (kleine Bilder fürs BrainDex).
3. Ins Repository, Ordner `karten/`:
   - deine Bilder nach `karten/bilder/`
   - den Ordner `mini/` aus der ZIP nach `karten/mini/`
   - `cards.js` aus der ZIP ersetzt `karten/cards.js`

Die GitHub-Webseite nimmt höchstens 100 Dateien pro Upload. Für 1'000 Bilder (plus 1'000 kleine) ist
**GitHub Desktop** (kostenlos, Windows) viel bequemer: Repository einmal klonen, die Ordner im Explorer
hineinkopieren, «Commit to main» und «Push origin» klicken. Mehr ist es nicht.

Später Karten ergänzen oder umbenennen: wieder alle Bilder durchs Werkzeug lassen und die neue `cards.js`
hochladen. Gesammelte Karten bleiben erhalten, das Spiel merkt sich die Nummern. Ändert sich bei einer
Nummer die Seltenheit oder die Welt, gilt einfach der neue Name.

Hinweis: Das Repository ist öffentlich, die Bilder sind also für alle abrufbar, die die Adresse kennen.
Verwende Bilder, die du so veröffentlichen darfst.

## So funktioniert Brainstack

**Welten, Punkte, Ränge**
- Jede Welt hat ein Mathe-Thema und eigene Karten. Startwelt ist das 1×1.
- Jedes Thema hat 5 Schwierigkeitsstufen. Mit mehr Punkten in einer Welt kommen schwerere Aufgaben
  (ab 150, 500, 1100 und 2000 Punkten).
- Punkte: richtig 4 bis 8 (je schwerer, desto mehr), falsch −4.
- **Resultat vor Tempo:** Bei Denkaufgaben zählt das richtige Resultat mehr als die Zeit. Eine richtige
  Antwort bringt immer einen festen Anteil der Münzen und Punkte, nur der Rest hängt vom Zeitbalken ab:

  | Thema | Anteil fürs Resultat | Anteil fürs Tempo |
  |---|---|---|
  | 1×1 | – (wie im Studio) | 100 % |
  | Negative Zahlen | 30 % | 70 % |
  | Rechenregeln | 40 % | 60 % |
  | Teiler & Primzahlen | 50 % | 50 % |
  | Variablen, Terme | 60 % | 40 % |
  | Gleichungen I | 70 % | 30 % |
  | Gleichungen II, Prozent & Text | 75 % | 25 % |

  Beispiel Gleichungen II mit Faktor ×3: sehr schnell 15 Münzen, langsam immer noch 12.
  Zeitbalken in Johto (Teiler & Primzahlen): 10 Sekunden auf Stufe 1 bis 20 Sekunden auf Stufe 5.
  Die Werte heissen `tw` in `karten/aufgaben.js`.
- Ränge: Silber ab 900 Punkten, Gold 3000, Platin 6000, Diamant 9600, Meister 15000.
  Im 1×1 zählt der Anteil gemeisterter Rechnungen (Silber 20 %, Gold 40 %, Platin 65 %, Diamant 85 %, Meister 100 %).
- Die nächste Welt öffnet sich mit Rang **Gold** in der vorigen, das sind etwa 2 bis 3 Spielstunden.
  Im Elternbereich könnt ihr Welten auch von Hand freischalten.
- Nach einer falschen Antwort zeigt das Spiel den Lösungsweg, dann tippt er die Lösung ein.
- Minus-Taste in allen neuen Welten, Komma-Taste nur in Paldea (Prozent).
- Die Zeit pro Aufgabe ist länger als im 1×1. Drill-Themen (negative Zahlen) 6 bis 16 Sekunden,
  Denkaufgaben 15 bis 70 Sekunden je nach Thema und Stufe (Werte `bar` in `karten/aufgaben.js`). Der Zeitbalken
  im Elternbereich verlängert oder verkürzt alle Welten im gleichen Verhältnis.

**Münzen: schwere Welten lohnen sich mehr**
- Jede Antwort bringt Münzen wie im Studio (5 bis 1 je nach Tempo) mal den **Münz-Faktor** der Welt.
- **Fokus-Welt:** Im Elternbereich wählt ihr die Welt, die gerade in der Schule dran ist. Dort gibt es
  zusätzlich ×1,5 und täglich eine **Tagesaufgabe** (2 Runden) mit einem Fokus-Pack.
- Weniger für Gekonntes: Ab Rang Meister halbiert sich der Faktor einer Welt, im 1×1 bringen gemeisterte
  Rechnungen nur die Hälfte.
- Volle Münzen gibt es für die ersten 3 Runden **pro Welt** und Tag, danach die halbe Menge. Wer die Welt wechselt,
  bekommt dort wieder volle Münzen. Auf jeder Welt-Karte steht, wie viele volle Runden heute noch übrig sind.

**Packs**
- Startseite: oben die Vitrine, darunter **Los geht's!** (führt zur Welten-Auswahl, zuletzt gespielte Welt zuoberst)
  und drei grosse Knöpfe: **🎁 Meine Packs** (Gratis-Packs öffnen, mit Zähler), **🛒 Shops** (darin Pack-Shop und
  Karten-Shop; «Neues Angebot», solange der Karten-Shop heute noch nicht angeschaut wurde) und **📒 BrainDex**.
  Klein darunter: 1×1-Karte, Eltern, So funktioniert's.
- **Standard-Pack** 500 Münzen: 5 Karten aus allen offenen Welten, mindestens eine seltene.
  Beste Chance auf neue Karten, weil es aus allen Welten zieht.
- **Welten-Pack** 750 Münzen: 5 Karten aus einer gewählten Welt. Gezielt, aber teurer und mit mehr
  Doppelten, wenn die Welt schon fast voll ist. Gut, um eine Welt fertig zu machen (Champion-Pack)
  oder eine neue Welt anzufüttern.
- **Gratis** (bis Rang Meister: Kanto etwa 32 Packs, jede andere Welt etwa 17):
  - Start: 3 Willkommens-Packs der ersten Welt
  - täglich: Tages-Pack (3 Karten) für die erste Runde, Fokus-Pack (3 Karten) für die Tagesaufgabe
  - neue Welt: 2 Willkommens-Packs
  - Rang-Pack (6 Karten) bei Gold, Diamant und Meister
  - Welten-Pack alle 1500 Punkte in einer Welt (nicht, wo schon ein Rang-Pack kommt)
  - Aufstiegs-Pack für jede neue Schwierigkeitsstufe (2 bis 5) in einer Rechen-Welt
  - 1×1: Meister-Pack für je 6 gemeisterte Rechnungen, Reihen-Pack für jede ganz gemeisterte Reihe
  - **Champion-Pack** (7 Karten) für jede komplette Welt, dazu 🏆 im BrainDex
- **Garantie:** spätestens im 30. Pack ohne Ultra Rare oder Hyper Rare kommt eine Ultra Rare. Ab 80 % der Sammlung
  ist es eine, die noch fehlt.
  Gegen Ende der Sammlung schon nach 5 Packs.
- **Neu-Bonus:** Am Anfang kommt bei 10 % der Karten gezielt eine fehlende, gegen Ende bis 90 %.
  Bei Common und Uncommon zählt er 1,5-fach, damit die seltenen Karten die letzten sind.
- **Seltenheiten und Chancen** (Standard-Pack, Platz 1–3 / Platz 4 / Platz 5):
  Common 72 / – / 46 %, Uncommon 26 / 44,5 / 37,8 %, Rare 1,7 / 45,4 / 11 %, Double Rare 0,25 / 7,2 / 3,7 %,
  Ultra Rare 0,04 / 1,8 / 1,15 %, Hyper Rare 0,01 / 1,1 / 0,35 %.
  So gebaut, dass Common und Uncommon zuerst komplett sind und die seltenen Karten zuletzt fehlen.
- **Glanzkarten ✨:** etwa 1 von 200 Karten, mit Regenbogen-Folie. Zählen zusätzlich, werden nie eingeschmolzen.

**Sternenstaub, Store, Vitrine**
- Doppelte Karten kann er im BrainDex einschmelzen (Common 5, Uncommon 10, Rare 20, Double Rare 50,
  Ultra Rare 150, Hyper Rare 400 ✦).
- **Karten-Shop:** Jeden Tag 5 Karten ab Rare aus den offenen Welten. Fehlende Karten bevorzugt er nur bei
  Rare und Double Rare. Kaufen mit Staub (Rare 80, Double Rare 250, Ultra Rare 600, Hyper Rare 1500 ✦) oder Münzen
  (1000, 2500, 7500, 15'000). Ab 80 % der Sammlung ist täglich eine fehlende Hyper Rare dabei (wenn keine mehr
  fehlt: eine Ultra Rare). Neu mischen kostet 50, 100, 200, dann 400 Münzen.
  Einzelne Karten gezielt aussuchen geht nicht.
- **Vitrine:** 3 Lieblingskarten auf der Startseite.

**Wie lange dauert die Sammlung?** (Simulation, 1'000 Karten, Fokus-Welt gesetzt)

| Spielzeit pro Tag | Sammlung komplett nach |
|---|---|
| 15 Minuten | ca. 35 Stunden, 4 Monate |
| 30 Minuten | ca. 50 Stunden, gut 3 Monate |
| 60 Minuten | ca. 75 Stunden, 2½ Monate |

Bei 30 Minuten pro Tag: nach 10 Stunden etwa 370 Karten, nach 25 Stunden 730, nach 50 Stunden fast alle.
Alle 9 Welten sind nach etwa 17 Stunden offen.
Wer täglich spielt, bekommt mehr Gratis-Packs pro Stunde als wer selten und lange spielt.

**Schutz gegen Schummeln**
- **Datum:** Tages-Pack, Tagesaufgabe und das Tagesangebot im Karten-Shop richten sich nach dem Datum vom Server
  (Schweizer Kalendertag), nicht nach der Uhr im Handy. Ohne Internet warten sie, bis das Gerät wieder online ist.
- **Absichtlich falsch rechnen** bringt keine leichteren Aufgaben: Die Schwierigkeit richtet sich nach dem höchsten
  Punktestand, den er in einer Welt je erreicht hat.
- **Zwei Geräte ohne Internet:** Werden dieselben Münzen doppelt ausgegeben, steht danach ein Minus da, das mit neuen
  Münzen abbezahlt wird. Ein Gratis-Pack, das auf zwei Geräten geöffnet wurde, zählt nur einmal (das zuerst geöffnete).
- **Eltern-PIN** wird nur als Prüfsumme gespeichert, nicht im Klartext.
- Nicht verhindern lässt sich ein Taschenrechner und, am PC mit Entwicklerwerkzeugen, das direkte Ändern des Spielstands.

Alle Werte stehen ganz oben in `karten/theme.js` (Block `CFG`) und lassen sich dort ändern, zum Beispiel
`PACK_PRICE`, `GLANZ`, `UNLOCK_RANK`, `RANK_POINTS` oder `NEW_BONUS`.

## So funktioniert das Lernen (beide Spiele)

- Alle Reihen von 1×1 bis 12×12 (78 Rechnungen, Tauschaufgaben zählen einmal), 15 Aufgaben pro Runde.
  Im Elternbereich könnt ihr einzelne Reihen auswählen.
- Neue Rechnungen kommen nach und nach und gemischt dazu: zuerst vor allem mit 2, 5 und 10,
  dann mit 3, 4, 9 und 11, zuletzt mit 6, 7, 8 und 12.
- Falsche Antwort: Lösung eintippen, die Rechnung kommt kurz darauf nochmals.
- ★ gemeistert: 3 schnelle richtige Antworten (innerhalb des Zeitbalkens) in Folge, verteilt auf mindestens 2 Tage.
- Zeitbalken von 5 Sekunden (einstellbar). Richtige Antwort: 5, 4, 3 oder 2 Münzen je nach Tempo,
  nach Ablauf noch 1. Zusätzlich: neu gemeistert +10, erste Runde des Tages +15, weitere +5.
  Ab der 5. Runde am Tag gibt es die halbe Menge (mindestens 1 pro richtiger Antwort).

## Wenn ihr etwas ändern wollt

- Für **beide** Spiele: Dateien in `core/` (z. B. Texte beim Üben, Elternbereich, Lernlogik).
- Nur fürs **Studio**: `studio/theme.js` (Startseite, Zimmer) und `studio/items.js` (Möbel).
- Nur für den **Brainstack**: `karten/welten.js` (Welten), `karten/theme.js` (Packs, Ränge, Store, BrainDex;
  Werte ganz oben), `karten/aufgaben.js` (Aufgaben aller Themen ausser 1×1), `karten/deck.js`
  (Kartenanzeige, Platzhalter), `karten/karten.css` (Design).
- Nach einer Änderung an Programmdateien in `sw.js` (Studio) bzw. `karten/sw.js` die Versionsnummer bei
  `CACHE` erhöhen, damit alle Geräte die neue Fassung sicher laden. Für neue Kartenbilder ist das nicht nötig.

## Ersteinrichtung von Firebase und GitHub

Falls ihr das irgendwann neu aufsetzt: Die Schritte sind dieselben wie bisher.

1. https://console.firebase.google.com → Projekt erstellen → **Firestore Database** → Datenbank erstellen
   (Produktionsmodus) → Reiter **Regeln**:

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

2. Projekteinstellungen → Web-App registrieren → `projectId` und `apiKey` in `config.js` eintragen.
3. GitHub: Repository `einmaleins` (Public) → alle Dateien und Ordner hochladen →
   **Settings → Pages** → Branch `main`, Ordner `/ (root)`.

GitHub warnt eventuell vor einem öffentlichen Google-API-Schlüssel. Der Web-Schlüssel von Firebase
ist dafür gedacht, in der Webseite zu stehen; den Zugriff begrenzen die Regeln.

## Datenschutz

- Gespeichert werden Übungsstand, Münzen, Zimmer bzw. Kartensammlung und die Eltern-PIN, kein Name.
- Wer einen Familiencode kennt, kann diesen Stand lesen und ändern.
- Die Eltern-PIN ist eine Kindersicherung, kein echter Schutz. Sie wird nur als Prüfsumme gespeichert.
- Ohne Internet laufen beide Spiele weiter und gleichen später ab.
