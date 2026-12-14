# Publishing and Testing

- **Source of truth:** GitHub `wesh4/bitcoin-quantum`. Work happens on the `claude/agent-memory` branch.
  `main` holds the vault notes the daily sync writes.
- **Artifact:** slug `704bf4f9-238d-40bf-9a7c-4b6515edde36` on claude.ai. It is republished from these files
  (multi-file publish, files not listed are kept).

## Tests (run after every major change)
- `node tests/memory.test.js`
- `node tests/crew.test.js`: planet crews draw with empty and full data, at every size, still or moving; flags, crates, the regime board, the scoreboard and the sleeping agents follow the data.
- `NODE_PATH=$(npm root -g) LWC=<lightweight-charts.standalone.production.js> node tests/chartdata.js`: every Pro Chart shows its own asset (see [[Pro Chart]]).
- `node tests/ultra.test.js`: the Ultra chart engine. Covers stops, a gap through the stop, one trade at a time, the trend gauge, risk-off stretches and chart marks.
- `NODE_PATH=$(npm root -g) LWC=<…> node tests/ultracheck.js [screenshot dir]`: the Ultra chart on desk and phone. Checks that:
  - it opens on daily candles;
  - trades replay and their marks reach the chart;
  - every rule can be picked;
  - hourly candles are labelled untested;
  - Ethereum and a stock work;
  - nothing is left on the BLINKO chart afterwards.
- `node tests/flow.test.js`: order-flow wall tracking.
- `tests/simulate.js` also walks the Main Menu, ETH, a stock search, a stock page and the Pro Chart on each, and checks Bitcoin's engines keep running.
- `node tests/orderflow.test.js`: Spike Guard on/off rule, window blocking, value area.
- `node tests/early.test.js`: early-learning weight ramp.
- `node tests/journal.test.js`: market journal (one read per 6-hour slot, graded on the close 24h later, Obsidian notes).
- `node tests/paths.test.js`: price paths are deterministic, drift-free and widen with the horizon.
- `node tests/trader.test.js`: chart trader has no look-ahead; R math for stop and targets.
- `node tests/smc.test.js`: Smart Money port matches the Python library on a fixed BTC sample.
- `NODE_PATH=$(npm root -g) node tests/simulate.js`: the whole app in headless Chromium on a simulated market.
  `tests/mock-claude.js` stands in for the connectors and database.
- A smoke test visits all 17 pages, on desktop and phone.

Order: test → commit → push → publish → tell the owner what changed. See [[Owner Rules]].

## Click-through audit
`NODE_PATH=$(npm root -g) LWC=<lightweight-charts.standalone.production.js> node tests/clickall.js <out dir>` clicks every control on every page (desktop and phone) and every Pro Chart combination, and reports script errors, chart warnings, NaN/undefined on screen, sideways overflow, covered buttons, broken images and dialogs that will not close. About 55 minutes for everything; `PAGES=a,b`, `ASSETS=BTC`, `SCEN="market open"` or `NOCHART=1` narrow it. `LWC` points at a local copy of the chart library (`npm pack lightweight-charts@4.2.0`), because the test browser cannot reach unpkg; without it the chart runs its fallback and the test says so.

Findings that come from the test, not the app (seen on Dec 10 and Dec 11 builds alike): buttons "under CANVAS" after the test presses Full screen (headless full screen keeps the chart on top); phone #city buttons "under TIME" while the agent sheet is open; phone #config "Clear 5m history" under the open More sheet; "link to unknown page" when `PAGES` is narrowed; an occasional "click failed … [data-ck]" when a control re-renders mid-click. Dec 11 full run: 3,245 clicks, 46 minutes, nothing else.
