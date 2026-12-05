# Bitcoin Quantum

Source of the Bitcoin Quantum artifact on claude.ai: live BTC forecasting across three environments
(5-minute, 15-minute and day-trading), each with its own team of agents, plus Quantum City.

Plain HTML and JavaScript with no build step. `index.html` loads the modules in order:
`quant.js` → `core.js` → `news.js` → `engines.js` → `analytics.js` → `charts.js` → `city.js` → `tv.js` → `ui.js`.

Live data comes from claude.ai connectors (Crypto.com, CoinGecko, candles) and history is saved
in the artifact's database, so the app only runs as the artifact on claude.ai.
Changes are made here, tested, then republished to the same artifact.

## Agent memory (`memory.js`)

Every directional agent is scored on each resolved forecast (did it lean the right way?), split by market
regime and by trading session. Records are saved as daily summaries in the artifact database (`memory/day-*`).
An agent's trust in the current conditions (×0.5 to ×1.5) weights how much it counts in agreement and
confidence. It only moves after 30 scored forecasts and a hit rate at least 3 standard errors from 50%.
Every forecast also stores `cf0`, its confidence without memory, so the effect can be measured.
Memory can be switched off or erased in Settings.

The memory is also written as linked notes (`memory/vault`): one per agent, regime, session and
environment, with `[[wikilinks]]`, ready to sync into an Obsidian vault.

Known limitation: regime and session are scored separately, so a strong effect in one can show up
weakly in the other.

## Tests

- `node tests/memory.test.js` — memory scoring, trust, lessons and notes on simulated history.
- `NODE_PATH=$(npm root -g) node tests/simulate.js` — the whole app in headless Chromium on a simulated
  market (`tests/mock-claude.js` stands in for the connectors and database).

## Obsidian brain

This repository is also an Obsidian vault. `CLAUDE.md` tells Claude to read `wiki/` before working and to keep it
updated. `raw/` is an inbox, `wiki/` holds linked articles about the project, and `output/` holds finished reports.
Start at `wiki/Home.md`.

`tools/sync_vault.py` turns the app's saved notes (database document `memory/vault`) into note files.
A daily scheduled task exports that document, runs the script and pushes the notes to `main`
(`Agents/`, `Regimes/`, `Sessions/`, `Environments/`, `Bitcoin Quantum.md`). To read them in Obsidian, clone this
repository on your computer, open the folder as a vault, and let the Obsidian Git plugin pull it.

In the app, **What Obsidian Is Learning** (`brain.js`) summarizes what the bot learned in the last hour, day or week
and draws the brain as a 3D station you can turn and open notes from.
