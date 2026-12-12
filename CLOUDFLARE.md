# Privat hosten mit Cloudflare (Studio und Brainstack)

Danach sind beide Spiele nur noch nach einer Anmeldung erreichbar. Wer die Adresse öffnet, gibt eine
E-Mail-Adresse ein und bekommt einen Code zugeschickt. Hinein kommen nur Adressen, die du freigibst.
Das GitHub-Repository wird privat, also sind auch Code und Kartenbilder nicht mehr öffentlich.

**Kosten:** keine (Cloudflare Pages und Zero Trust im Gratis-Plan). **Zeit:** etwa eine Stunde.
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

## 2. Die Spiele bei Cloudflare veröffentlichen

1. Im Dashboard **Workers & Pages** → **Create application** → Reiter **Pages** → **Connect to Git**.
   (Bietet Cloudflare zuerst «Workers» an: Es muss **Pages** sein.)
2. **GitHub verbinden** und die App «Cloudflare Workers and Pages» zulassen. Am besten nur für das
   Repository `einmaleins` («Only select repositories»).
3. Repository `einmaleins` wählen → **Begin setup**.
4. Einstellungen:
   - **Project name:** frei wählbar, z.B. `brainstack-familie`. Daraus wird die Adresse
     `https://brainstack-familie.pages.dev`.
   - **Production branch:** `main`
   - **Framework preset:** `None`
   - **Build command:** leer lassen
   - **Build output directory:** leer lassen (falls ein Wert verlangt wird: `/`)
5. **Save and Deploy**. Nach etwa einer Minute ist es fertig.
6. Kurz testen: `https://NAME.pages.dev/` (Studio) und `https://NAME.pages.dev/karten/` (Brainstack).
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

1. **Workers & Pages** → dein Projekt → **Settings** → bei **Access policy** auf **Enable** klicken.
   Damit legt Cloudflare eine Anmelde-Regel an, vorerst nur für Vorschau-Versionen.
2. Daneben **Manage** wählen. Du landest in Zero Trust bei **Access → Applications**.
3. Die Anwendung deines Projekts öffnen → **Configure** (bzw. **Edit**).
4. Unter **Public hostname** / **Application domain** steht als Subdomain ein `*`. Das `*` **löschen**,
   sodass dort nur noch `NAME.pages.dev` steht. Speichern.
   Jetzt ist die echte Adresse geschützt, nicht nur die Vorschau.
5. **Session Duration** (Sitzungsdauer) in derselben Anwendung auf **1 month** stellen. Dann müsst ihr
   euch nur einmal im Monat neu anmelden.
6. Bei **Policies** die Regel öffnen und festlegen, wer hinein darf:
   **Include → Emails →** die E-Mail-Adressen eintragen (deine, die deiner Frau, eventuell die der Kinder).
   Speichern.
7. Optional: Zurück im Pages-Projekt unter **Settings** die Access policy nochmals einschalten.
   Damit sind auch Vorschau-Versionen geschützt (die entstehen nur, wenn du auf GitHub andere Zweige
   als `main` benutzt).

**Testen:** Die Adresse in einem privaten Browserfenster öffnen. Es muss die Cloudflare-Anmeldeseite
kommen. E-Mail eingeben → Code aus der Mail eintippen → das Spiel startet.

## 5. Geräte umziehen

Die neue Adresse ist für das Handy eine neue App. Pro Gerät und Spiel einmal:

1. Die neue Adresse öffnen (Brainstack: `https://NAME.pages.dev/karten/`) und anmelden.
2. Zum Startbildschirm hinzufügen (Android: ⋮ → «App installieren», iPhone: Teilen → «Zum Home-Bildschirm»).
3. **Über das neue Symbol öffnen** → **Eltern** → PIN eingeben (die alte gilt erst nach dem Verbinden wieder)
   → Familiencode einfügen → **Verbinden**. Der ganze Stand ist wieder da.
4. Das alte Symbol vom Startbildschirm entfernen.

**Wer meldet sich bei den Kindern an?** Am einfachsten du: Du gibst auf ihrem Gerät deine E-Mail-Adresse
ein und tippst den Code ein. Nach einem Monat fragt die Seite wieder. Sollen sie das selbst können,
trägst du in Schritt 4.6 auch ihre Adressen ein.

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
- **Neue Person freischalten oder sperren:** Zero Trust → Access → Applications → Projekt → Policies.
- **Code kommt nicht an:** im Spam-Ordner nachsehen. Ein Code gilt nur einmal und etwa 10 Minuten.
