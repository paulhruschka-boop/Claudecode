# WorldPulse

**Die Welt heute – kompakt, hochwertig, mit Tagesquiz.**
WorldPulse sammelt die wichtigsten Nachrichten aus seriösen Quellen weltweit, fasst doppelte Meldungen zusammen und zeigt sie in einer modernen, mobil optimierten Web-App. Am Ende jedes Tages wartet ein kurzes Quiz zu den heutigen Nachrichten.

<p align="center">
  <img src="docs/screenshots/mobile-heute.jpg" alt="Startseite am iPhone" width="260" />
  &nbsp;
  <img src="docs/screenshots/mobile-quiz.jpg" alt="Tagesquiz am iPhone" width="260" />
</p>
<p align="center">
  <img src="docs/screenshots/desktop-regionen.jpg" alt="Regionen mit 3D-Globus am Desktop" width="820" />
</p>

> Die Screenshots wurden mit dem Demo-Modus (erfundene Beispielmeldungen, abstrakte Platzhalterbilder) erstellt.

---

## Funktionen

- **Heute** – Top-Story groß oben, darunter ein Bento-Grid mit den wichtigsten Meldungen, ein Regionen-Überblick und alle weiteren Meldungen.
- **Regionen** – Europa, Österreich, Amerika, Asien, Naher Osten, Afrika und Ozeanien als Tabs und als **interaktiver 3D-Globus** (ziehen zum Drehen, Land antippen).
- **Kategorien** – Politik, Wirtschaft, Tech, Wissenschaft, Sport und Kultur.
- **Suche** – Volltextsuche über Schlagzeilen, Kurztexte, Quellen, Regionen und Ressorts; mit Trend-Begriffen und letzten Suchen.
- **Lesezeichen** – lokal im Browser gespeichert, inklusive Kopie der Meldung.
- **Live-Ticker** – Laufband mit den neuesten Schlagzeilen.
- **Pull-to-Refresh** (auch in der installierten iPhone-App) und Anzeige „zuletzt aktualisiert“.
- **Tagesquiz** – 5 Multiple-Choice-Fragen, erstellt mit Claude. Nach jeder Antwort gibt es eine Erklärung und einen Link zum Artikel. Punktestand, Streak und Statistik werden lokal gespeichert. Ohne API-Key baut die App die Fragen automatisch aus den Schlagzeilen.
- **Duplikate zusammengefasst** – berichten mehrere Medien über dasselbe Thema, erscheint es einmal (auch sprachübergreifend Deutsch/Englisch), mit „Auch berichtet von …“.
- **Ausfallsicher** – fällt eine Quelle aus, läuft die App mit den übrigen weiter. Fallen alle aus, zeigt sie den zuletzt geladenen Stand.
- **PWA** – lässt sich auf dem iPhone zum Home-Bildschirm hinzufügen und funktioniert offline.
- **Design** – Dark Mode als Standard (Light Mode umschaltbar), Glas-Effekte, große Typografie, flüssige Animationen, Skeleton-Loader.

## Nachrichtenquellen

Alle Inhalte kommen aus öffentlichen RSS-/Atom-Feeds, ein API-Key für die Nachrichten ist nicht nötig. Angezeigt werden nur Schlagzeile, Kurztext, Quelle, Zeit und Vorschaubild, jeweils mit Link zum Originalartikel.

| Region / Ressort | Quellen |
| --- | --- |
| Österreich | ORF, Der Standard |
| Europa | tagesschau, DW, BBC |
| Amerika | BBC, NPR |
| Asien | NHK World, BBC, CNA |
| Naher Osten | Al Jazeera, BBC |
| Afrika | BBC, AllAfrica |
| Ozeanien | ABC News (Australien), RNZ, BBC |
| Ressorts | BBC (Wirtschaft, Tech, Wissenschaft, Kultur, Sport), tagesschau, sportschau, heise online, ORF |

Reuters ist nicht dabei, weil es seit 2020 keine offiziellen RSS-Feeds mehr anbietet. Die Liste lässt sich in [`lib/news/sources.ts`](lib/news/sources.ts) anpassen.

Mit `npm run check:feeds` prüfst du, welche Feeds gerade erreichbar sind, wie viele Meldungen sie liefern und wie viele davon ein Bild haben. Nicht erreichbare Feeds kannst du in `sources.ts` entfernen oder ersetzen.

---

## Installation

Voraussetzung: **Node.js 20.9 oder neuer** (empfohlen: aktuelle LTS-Version).

```bash
git clone <dein-repo-url> worldpulse
cd worldpulse
npm install
```

## `.env` einrichten

Kopiere die Vorlage und trage deinen Anthropic-API-Key ein:

```bash
cp .env.example .env.local
```

```ini
# .env.local
ANTHROPIC_API_KEY=sk-ant-...
```

- Einen API-Key bekommst du in der [Claude Console](https://console.anthropic.com) unter **API Keys**.
- `.env.local` wird nicht ins Git-Repository übernommen. Der Key gelangt nie in den Browser, er wird nur auf dem Server verwendet.
- **Ohne Key** funktioniert alles, das Quiz wird dann automatisch aus den Schlagzeilen gebaut (Lückentext, Region, Quelle).

| Variable | Pflicht | Bedeutung |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | nein | Schaltet das Quiz mit Claude frei |
| `ANTHROPIC_MODEL` | nein | Anderes Claude-Modell für das Quiz (Standard: `claude-opus-5-5`) |
| `WORLDPULSE_DEMO` | nein | `1` = Demo-Modus mit erfundenen Beispielmeldungen (für Entwicklung ohne Internet) |

**Kosten:** Das Quiz wird nur **einmal pro Tag** erzeugt und dann für alle Aufrufe gecacht. Das ergibt eine Anfrage an Claude pro Tag, bei sehr geringen Kosten.

## Lokal starten

```bash
npm run dev
```

Dann im Browser **http://localhost:3000** öffnen.

Weitere Befehle:

| Befehl | Zweck |
| --- | --- |
| `npm run dev` | Entwicklungsserver |
| `npm run dev:demo` | Entwicklungsserver mit Demo-Daten (ohne Internet) |
| `npm run build` und `npm start` | Produktionsbuild lokal testen (Service Worker ist nur hier aktiv) |
| `npm test` | Tests (Feed-Parser, Duplikat-Erkennung, Klassifizierung, Quiz, Suche, Statistik) |
| `npm run lint` | Code-Prüfung |
| `npm run check:feeds` | Prüft alle Nachrichtenquellen |
| `npm run icons` | App-Icons neu erzeugen (benötigt Playwright) |

> Hinweis zum Demo-Modus unter Windows: `WORLDPULSE_DEMO=1` in `.env.local` eintragen und `npm run dev` verwenden.

## Auf Vercel deployen

1. Das Projekt auf **GitHub** pushen (falls noch nicht geschehen).
2. Auf [vercel.com](https://vercel.com) anmelden, dann **Add New → Project** wählen und das Repository importieren. Vercel erkennt Next.js automatisch, du musst nichts weiter einstellen.
3. Unter **Environment Variables** `ANTHROPIC_API_KEY` mit deinem Key anlegen (optional `ANTHROPIC_MODEL`).
4. **Deploy** klicken. Nach ca. einer Minute ist die App unter `https://<projekt>.vercel.app` erreichbar.

Alternativ per Kommandozeile:

```bash
npx vercel            # erstes Deployment (Vorschau)
npx vercel env add ANTHROPIC_API_KEY
npx vercel --prod     # Produktion
```

**So funktioniert das Caching auf Vercel:**
- Die Nachrichten (`/api/news`) werden serverseitig abgerufen und ca. **30 Minuten** gecacht. Danach wird beim nächsten Aufruf im Hintergrund neu geladen.
- Das Quiz (`/api/quiz`) wird **einmal pro Tag** (Zeitzone Wien) erzeugt und dauerhaft im Next.js-Daten-Cache gespeichert. So sehen alle Nutzer den ganzen Tag dieselben Fragen, auch über neue Deployments hinweg.

## Auf dem iPhone installieren

1. Die Vercel-URL in **Safari** öffnen (die Installation braucht HTTPS).
2. Auf **Teilen** tippen (das Quadrat mit dem Pfeil) und **„Zum Home-Bildschirm“** wählen.
3. WorldPulse startet ab dann wie eine eigene App, im Vollbild und mit eigenem Icon. Zum Aktualisieren ziehst du die Seite oben nach unten.

---

## Projektstruktur

```
app/
  page.tsx               Heute
  regionen/ kategorien/ suche/ gemerkt/
  api/news/route.ts      Aggregierte Meldungen (30 Min. Cache)
  api/quiz/route.ts      Tagesquiz (1× pro Tag)
  manifest.ts            PWA-Manifest
components/
  news/                  Top-Story, Bento-Grid, Karten, Detailansicht, Skeletons
  regions/Globe.tsx      3D-Globus (Canvas + d3-geo)
  quiz/DailyQuiz.tsx     Quiz-Oberfläche mit Statistik
  shell/                 Header, Live-Ticker, Navigation, Pull-to-Refresh, Theme
  views/                 Seitenansichten
lib/
  news/                  Quellen, Feed-Abruf, Parser (RSS/RDF/Atom), Klassifizierung,
                         Duplikat-Erkennung, Ranking, Suche, Demo-Daten
  quiz/                  Claude-Anbindung, automatisches Fallback-Quiz
  client/                Lesezeichen, Quiz-Statistik, lokale Speicherung
public/sw.js             Service Worker (Offline-Unterstützung)
scripts/                 check-feeds, Icon-Generator
tests/                   Vitest-Tests
```

## Technik

- [Next.js 16](https://nextjs.org) (App Router, Cache Components), React 19, TypeScript
- [Tailwind CSS 4](https://tailwindcss.com)
- [Motion](https://motion.dev) (der Nachfolger von Framer Motion) für Animationen
- [Anthropic SDK](https://github.com/anthropics/anthropic-sdk-typescript) mit Structured Outputs für das Quiz. Falls das Modell eine Anfrage ablehnt, springt serverseitig automatisch ein Ersatzmodell ein (`fallbacks: "default"`).
- `fast-xml-parser` für die Feeds, `d3-geo` und `world-atlas` für den Globus
- Schriften: Instrument Serif (Schlagzeilen) und Geist (Text), lokal eingebunden

## Rechtliches

WorldPulse zeigt ausschließlich Schlagzeilen, Kurztexte und Vorschaubilder aus den öffentlich angebotenen RSS-Feeds und verlinkt immer auf den Originalartikel. Alle Rechte an den Inhalten liegen bei den jeweiligen Medien. Wenn du die App öffentlich betreibst, prüfe bitte die Nutzungsbedingungen der einzelnen Feeds.
