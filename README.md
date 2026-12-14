# Brücke — Urlaubsplaner

Lokal oder self-hosted Webapp: Personen und Urlaubstage eingeben, Feiertage laden, **Brückentage** zu maximal langen freien Blöcken stapeln, Urlaub über das Jahr verteilen, Reiseziele nach **Klima** (warm 25–30 °C / kalt ≤ 4 °C) matchen und grobe **Budgets** aus Durchschnittspreisen schätzen.

## Voraussetzungen

- Node.js 20+ (empfohlen: 22)
- Optional: Docker

## Lokal starten

```bash
npm install
npm run dev
```

App öffnen: [http://localhost:5173](http://localhost:5173)

Daten (Personen, Jahr, Zielauswahl) liegen im Browser unter `localStorage` (`bruecke-urlaubsplaner`).

## Production-Build

```bash
npm run build
npm run preview
```

`preview` dient dem lokalen Test des Builds. Für Dauerbetrieb den Inhalt von `dist/` mit nginx, Caddy o. Ä. ausliefern.

## Docker (self-hosted)

```bash
docker compose up --build -d
```

App: [http://localhost:8080](http://localhost:8080)

Stoppen:

```bash
docker compose down
```

## Funktionen

| Bereich | Inhalt |
| --- | --- |
| Personen | Name, Resturlaubstage, letzter Urlaub, Bundesland |
| Planungsjahr | Vorschlag aus letztem Urlaub (Vorjahr → laufendes Jahr, sonst kommendes) |
| Optimizer | Öffentliche Feiertage DE (offline, bundeslandgenau), Brückentage, gemeinsame Blöcke |
| Klima | Open-Meteo Archive → Klimanormalen, Match warm/kalt auf Urlaubsblöcke |
| Budget | Seed-Durchschnittspreise (Flug + Hotel), keine Live-Buchungspreise |

## Hinweise

- Feiertage sind **bundeslandabhängig** — ohne korrektes Bundesland stimmen Brücken nicht.
- Wetter nutzt **Klimanormalen**, keinen 14-Tage-Forecast (sinnvoll für Planung Monate im Voraus).
- Preise sind **Schätzwerte** zur Orientierung; optional später durch eine Live-API ersetzbar.
- Klima-Abrufe brauchen Internetzugang zu `archive-api.open-meteo.com`. Feiertage und Optimizer laufen offline.

## Scripts

| Befehl | Zweck |
| --- | --- |
| `npm run dev` | Entwicklungsserver |
| `npm run build` | Typecheck + Production-Build |
| `npm run preview` | Build lokal ausliefern |
| `npm run lint` | oxlint |
