---
title: Multi-Asset (Crypto and Stocks)
tags: [architecture, assets]
---
# Multi-Asset (Crypto and Stocks)

Added 2026-12-07 at the owner's request: a Main Menu with **Crypto** (BTC, ETH, SOL) and **Stocks** (search any US stock or ETF, plus trending stocks). Same artifact; no new app. See [[Architecture]], [[Data Sources]], [[Stocks Mode]].

## How it is wired
- `asset.js` (`BQ.Asset`) holds the selected asset (saved in the browser as `bq.asset`) and a **separate feed** for anything that is not Bitcoin.
- **Bitcoin is unchanged.** Its feed (`core.js`), engines, ledger, learning memory and background jobs (Smart Money signals, Bitcoin paper desk) keep reading Bitcoin only. ETH or stock prices can never reach Bitcoin's agents. (Checked in `tests/simulate.js`: the Bitcoin engines and ledger keep running while ETH and a stock are selected.)
- Pages that follow the selection: **Asset Overview**, **Pro Chart**, **Smart Money**, **Price Paths**, **AI Chart Trader**. Each shows a bar saying which asset is on screen.
- Bitcoin-only for now: the 5m/15m/Day engines and agents, Quantum City, the learning memory, Order Flow (reads Bitcoin's order book), Prediction Markets grading, Session Replay.
- The Chart Trader keeps one paper desk per asset: `trader/desk` (Bitcoin), `trader/desk-ETH`, `trader/desk-SOL`, `trader/desk-stock-NVDA` and so on.

## Shared tools and what changes per asset
| Tool | Crypto (ETH, SOL) | Stocks |
|---|---|---|
| Pro Chart | Crypto.com live candles + Twelve Data history | Twelve Data candles (New York time converted to UTC) |
| Smart Money, Price Paths, Chart Trader | same code as Bitcoin, on the asset's candles | same code; gaps overnight and at weekends |
| Forecast window lines on the Pro Chart | Bitcoin only | none |
| Polymarket Up/Down lines | ETH, SOL via the Blinko line connector (`get_lines`) | none |

All of these tools were built and tested on Bitcoin. On other assets they are untested, and the pages say so.

## Data budget
Twelve Data is on the free plan (800 calls a day, 8 a minute). `asset.js` sends every Twelve Data call through one queue, at most one every 8 seconds. History is cached (crypto 30 minutes; stocks 2–120 minutes while the market is open, 4 hours when closed). Trending quotes are shared through the database (`stocks/trending`).

## TradingView
No TradingView data feed or connector exists, and artifact pages block TradingView's embedded widgets (other sites' frames and scripts). Every coin and stock page links out to the same symbol on TradingView instead. The bot's charts already use TradingView's open-source chart library (lightweight-charts) where a library chart is used.

## Learning on other markets (2026-12-07)
The **market journal** (`asset.js`, `BQ.Asset.journal`) records the bot's own read of ETH and SOL every 6 hours in the background, and of a stock while it is open on screen: price, Smart Money structure (1h), Chart Trader score (4h), Price Paths 24h 90% range. 24 hours later it grades the range and the direction. Kept in `assets/journal`; exported with the app's memory notes into the `Performance/` folder (`Performance/Markets.md` and one `Performance/Market - <name>.md` per market), which the nightly sync already writes. Trending snapshots go to `Performance/Market - Trending Stocks.md`.
