# Privat hosten mit Cloudflare (Studio und Brainstack)

Danach sind beide Spiele nur noch nach einer Anmeldung erreichbar. Wer die Adresse öffnet, gibt eine
E-Mail-Adresse ein und bekommt einen Code zugeschickt. Hinein kommen nur Adressen, die du freigibst.
Das GitHub-Repository wird privat, also sind auch Code und Kartenbilder nicht mehr öffentlich.

**Kosten:** keine (Cloudflare Workers und Zero Trust im Gratis-Plan). **Zeit:** etwa eine Stunde.
**Ablauf:** Dateien bei Cloudflare hochladen → Anmeldung davorschalten → Geräte umziehen → GitHub privat schalten.

> Die Menüs bei Cloudflare ändern sich ab und zu. Wenn ein Knopf etwas anders heisst, such nach dem
> sinngemässen Begriff.

---

## 0. Vorbereiten

1. **Neueste Version hochladen** (wie in `ANLEITUNG.md`, «Update hochladen»). Sie enthält zwei kleine
   Anpassungen, damit die App hinter der Anmeldung sauber funktioniert.
2. **Familiencodes notieren:** In beiden Spielen **Eltern → Code kopieren** und irgendwo sicher ablegen.
   Ihr braucht sie beim Umziehen der Geräte.
3. **Alle Geräte einmal online öffnen**, damit der Stand abgeglichen ist (unten auf der Startseite steht
   dann «☁️ gespeichert»). Der Spielstand liegt bei Firebase und zieht mit um.

## 1. Cloudflare-Konto anlegen

https://dash.cloudflare.com/sign-up → mit deiner E-Mail-Adresse registrieren und bestätigen.

## 2. Die Spiele bei Cloudflare veröffentlichen (als Worker)

Cloudflare legt neue Projekte heute als **Worker** an; Pages lässt sich im Dashboard nicht mehr auswählen.
Das ist kein Problem: Ein Worker kann die Spiele genauso ausliefern. Er braucht dafür die zwei Dateien
`wrangler.jsonc` und `.assetsignore`, die im Hauptordner des Repositorys liegen (sind in der ZIP dabei).

1. **Die zwei Dateien hochladen**, zusammen mit der neuesten Version (siehe `ANLEITUNG.md`). Die Datei
   `.assetsignore` beginnt mit einem Punkt; in Windows ist sie eventuell nur sichtbar, wenn im Explorer
   unter **Ansicht → Einblenden** «Ausgeblendete Elemente» angehakt ist.
2. **Hast du schon einen Worker angelegt:** Im Dashboard **Workers & Pages** → deinen Worker öffnen.
   Oben steht sein Name. In `wrangler.jsonc` muss bei `"name"` **genau dieser Name** stehen (ich habe
   `brainstack` eingetragen). Wenn er anders heisst: Datei auf GitHub öffnen → Stift-Symbol → Namen ändern
   → **Commit changes**.
   Danach unter **Settings → Build** prüfen: Repository `einmaleins`, Branch `main`, **Build command** leer,
   **Deploy command** `npx wrangler deploy`.
3. **Noch keinen Worker oder neu anfangen:** **Workers & Pages** → **Create application** →
   **Continue with GitHub** → Repository `einmaleins` wählen → als Namen `brainstack` eintragen
   (gleich wie in `wrangler.jsonc`) → Build command leer, Deploy command `npx wrangler deploy` → **Deploy**.
4. Nach etwa einer Minute ist der Worker fertig. Unter **Deployments** sieht man, ob es geklappt hat; bei
   einem Fehler zeigt **View build** das Protokoll (schick mir dann einen Screenshot).
5. Testen: Die Adresse steht beim Worker oben, etwa `https://brainstack.DEINNAME.workers.dev`.
   Studio: diese Adresse; Brainstack: dieselbe mit `/karten/` dahinter.
   Im Moment sind sie noch öffentlich, das ändert Schritt 4.

Ab jetzt gilt: Jede Änderung, die du auf GitHub hochlädst, veröffentlicht Cloudflare automatisch.

## 3. Zero Trust einschalten (einmalig)

1. Im Dashboard links **Zero Trust** öffnen.
2. Einen **Team-Namen** wählen (beliebig, z.B. `familie-muster`). Er erscheint später auf der Anmeldeseite.
3. Den **Free**-Plan wählen. Eventuell will Cloudflare eine Zahlungsart hinterlegt haben; der Gratis-Plan
   kostet trotzdem nichts.
4. Anmeldung per Code prüfen: **Settings → Authentication → Login methods** (je nach Version unter
   **Integrations → Identity providers**). Dort muss **One-time PIN** stehen. Falls nicht:
   **Add new → One-time PIN**.

## 4. Anmeldung vor die Seite schalten

1. **Workers & Pages** → deinen Worker → **Settings → Domains & Routes**.
2. Beim Eintrag **workers.dev** auf **Enable Cloudflare Access** klicken (je nach Version auch beim Worker
   oben unter **Access**). Als Regel die E-Mail-Adressen wählen bzw. eintragen, die hinein dürfen
   (deine, die deiner Frau, eventuell die der Kinder).
3. Im selben Bereich bei **Preview URLs** die Vorschau-Adressen **ausschalten** (Disable) oder ebenfalls
   mit Access schützen. Sonst wäre jede Version zusätzlich unter einer zufälligen Vorschau-Adresse offen.
4. **Sitzungsdauer:** Im Dashboard **Zero Trust → Access → Applications** die Anwendung deines Workers
   öffnen → **Configure** → **Session Duration** auf **1 month**. Dann müsst ihr euch nur einmal im
   Monat neu anmelden. Hier kannst du später auch Personen hinzufügen oder entfernen (**Policies**).

**Testen:** Die Adresse in einem privaten Browserfenster öffnen. Es muss die Cloudflare-Anmeldeseite
kommen. E-Mail eingeben → Code aus der Mail eintippen → das Spiel startet.

## 5. Geräte umziehen

Die neue Adresse ist für das Handy eine neue App. Pro Gerät und Spiel einmal:

1. Die neue Adresse öffnen (Brainstack: `https://brainstack.DEINNAME.workers.dev/karten/`) und anmelden.
2. Zum Startbildschirm hinzufügen (Android: ⋮ → «App installieren», iPhone: Teilen → «Zum Home-Bildschirm»).
3. **Über das neue Symbol öffnen** → **Eltern** → PIN eingeben (die alte gilt erst nach dem Verbinden wieder)
   → Familiencode einfügen → **Verbinden**. Der ganze Stand ist wieder da.
4. Das alte Symbol vom Startbildschirm entfernen.

**Wer meldet sich bei den Kindern an?** Am einfachsten du: Du gibst auf ihrem Gerät deine E-Mail-Adresse
ein und tippst den Code ein. Nach einem Monat fragt die Seite wieder. Sollen sie das selbst können,
trägst du in Schritt 4.2 auch ihre Adressen ein.

Ohne Internet laufen die Spiele wie bisher weiter. Nach Ablauf des Monats kommt beim nächsten Öffnen
mit Internet die Anmeldeseite.

## 6. GitHub privat schalten

Erst wenn alles läuft:

1. Im Repository **Settings → Pages** die Veröffentlichung abschalten (**Unpublish site**, bzw. bei
   **Source** «None» wählen). Die alte `github.io`-Adresse ist danach weg.
2. **Settings → General** ganz unten **Danger Zone → Change repository visibility → Make private**.

Cloudflare hat über die GitHub-App weiterhin Zugriff und veröffentlicht Änderungen wie gewohnt.

---

## Gut zu wissen

- **Updates:** Wie bisher auf GitHub hochladen. Cloudflare veröffentlicht nach etwa einer Minute.
- **Firebase** muss nicht angepasst werden. Der Spielstand liegt weiterhin dort und ist nur mit dem
  Familiencode erreichbar (ohne Bilder und ohne Namen).
- **Neue Person freischalten oder sperren:** Zero Trust → Access → Applications → Worker → Policies.
- **Code kommt nicht an:** im Spam-Ordner nachsehen. Ein Code gilt nur einmal und etwa 10 Minuten.
