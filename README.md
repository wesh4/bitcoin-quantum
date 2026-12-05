# Bitcoin Quantum

Source of the Bitcoin Quantum artifact on claude.ai: live BTC forecasting across three environments
(5-minute, 15-minute and day-trading), each with its own team of agents, plus Quantum City.

Plain HTML and JavaScript with no build step. `index.html` loads the modules in order:
`quant.js` → `core.js` → `news.js` → `engines.js` → `analytics.js` → `charts.js` → `city.js` → `tv.js` → `ui.js`.

Live data comes from claude.ai connectors (Crypto.com, CoinGecko, candles) and history is saved
in the artifact's database, so the app only runs as the artifact on claude.ai.
Changes are made here, tested, then republished to the same artifact.
