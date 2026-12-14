# Architecture

Plain HTML and JavaScript, no build step. It runs only as an artifact on claude.ai, because live data comes
through claude.ai connectors and history is saved in the artifact's database. See [[Data Sources]].

`index.html` loads the modules in this order. They share one global, `window.BQ`.

| File | Namespace | What it does |
|---|---|---|
| `quant.js` | `BQ.Q` | Pure maths: statistics, GARCH, HMM, ridge regression, Hurst. No DOM. |
| `core.js` | `BQ.U`, `BQ.M`, `BQ.S`, `BQ.Feed`, `BQ.Bus`, `BQ.Store` | Live Crypto.com feed, market state, candle store, event bus, database storage. |
| `news.js` | | Bitcoin headlines from CoinGecko, shown as published, never rated bullish or bearish. |
| `fx.js` | `BQ.FX` | Cinematic background (light-beam canvas, 30 fps on the passcode screen, calmer once unlocked, paused in background tabs, still under reduce-motion) and the passcode gate (remembered per browser session; not real security). |
| `crew.js` | `BQ.Crew` | Planet crews on the brain's solar system: little astronauts per planet, drawn from live data (see [[Look and Feel]]). |
| `ultra.js` | `BQ.Ultra` | Ultra chart engine: the Survivor Search results, a replay of its rules on any candles (matches `tools/survivor_sim.c`), the trend gauge, risk-off stretches and chart marks (see [[Pro Chart]]). |
| `solar.js` | `BQ.Solar` | The brain as a solar system on What Obsidian Is Learning: rendered planets per vault folder (`img/planets/`), agent moons, fly-in zoom, live panels counted from memory, findings, notes and the market journal. See [[Look and Feel]]. |
| `ember.css` | | The ember theme (owner choice, Dec 8), loaded last; styling only. See [[Look and Feel]]. |
| `orderflow.js` | `BQ.OF` | Order Flow + Spike Guard (owner spec v1): Pro Chart layers (bubbles, absorption, key levels with confluence, heatmap, delta strip, spike bands), Spike Guard → STAY OUT on Bitcoin 5m/15m and blocked paper trades/picks, absorption log and Obsidian notes. See [[output/Order Flow and Spike Guard 2026-12-08]]. |
| `asset.js` | `BQ.Asset` | Multi-asset: the selected asset and a separate feed for ETH, SOL and stocks (Crypto.com + Twelve Data through a rate-limited queue), stock search, trending watchlist, US market hours. Bitcoin's feed and agents are untouched. See [[Multi-Asset]]. |
| `paths.js` | `BQ.Paths` | Price Paths: 1,000 bootstrapped 48h paths from closed 1h candles (fan, level odds, Chart Trader plan replay). 5-year calibration in `kb/paths` (`tools/paths_bt.js`). |
| `trader.js` | `BQ.Trader` | AI Chart Trader: fixed 0–100 checklist on closed 4h candles, paper plans (entry, 1.5 ATR stop, 1R/2R targets) stored in `trader/desk`; 5-year backtest in `kb/chartrader` (`tools/chart_trader_bt.js`). |
| `smc.js` | `BQ.SMC` | Smart Money Concepts (swings, BOS/CHoCH, order blocks, fair value gaps, liquidity), ported from joshyattridge/smart-money-concepts (MIT) and checked against it (`tests/smc.test.js`). No forced last-candle swing; every signal is stamped when it became knowable. |
| `flow.js` | `BQ.Flow` | Order flow: 30 min of book snapshots for the heatmap, wall tracking (pulled vs traded through), per-minute delta. Design after flowsurface (re-implemented; GPL). |
| `pm.js` | `BQ.PM` | Polymarket US Bitcoin Up/Down lines; crowd odds at each window's open vs the bot's call, scored on the official result (`pm/day-*`). |
| `engines.js` | `BQ.E` | The three forecasting environments and their agents. See [[Environments and Agents]]. |
| `memory.js` | `BQ.Mem` | Agent scoring, trust and the Obsidian notes. See [[Agent Memory]]. |
| `analytics.js` | `BQ.X` | Comparison engine, performance stats, backtests, options and quant analytics. |
| `charts.js` | `BQ.Ch` | Canvas chart kit used across pages. |
| `city.js` | | [[Quantum City]]. |
| `tv.js` | | The classic Pro Chart (Canvas 2D). See [[Pro Chart]]. |
| `bchart.js` | `BQ.BChart` | The BLINKO chart, generated from BLINKO's code. See [[Pro Chart]]. |
| `ui.js` | | Pages, routing and the master UI clock. 21 pages, incl. Prediction Markets, Session Replay, Bitcoin vs Markets and Engine Tournament. Starfield background (`starfield()`). |

Key shapes:
- `BQ.S.bars(tf)` returns candles `{t, o, h, l, c, v}`.
- `BQ.E.E5`, `BQ.E.E15` and `BQ.E.ED` are the environments. `.cur` is the live forecast window:
  `{t0, t1, start, sConf, P, call, range, waiting}`.
- `BQ.Bus` carries real events (forecast, resolve, memory.lesson, store, …). [[Quantum City]] animates only on these.
