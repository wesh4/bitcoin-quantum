# Order Flow + Spike Guard (spec v1), 2026-12-08

Built from the owner's spec v1 (raw paste, 2026-12-08). Paper only, not financial advice. Code: `orderflow.js`; backtest: `tools/orderflow_bt.py` (Binance BTCUSDT 1-minute candles with taker-buy volume, Jan 2022 → Dec 6 2026; crash period Sep 2025 → Dec 2026 reported separately; nothing tuned).

## Backtest
**Absorption** (|delta| ≥ 2× its 30-min average, price moved < 0.15 × ATR(1m) in the push direction; call against the push):
| Variant | Calls (train / crash) | Right after 15 min (train / crash) | Next 5-min window (crash) |
|---|---|---|---|
| Anywhere | 39,718 / 17,017 | 50.4% / 50.2% | 50.2% |
| Anywhere, next minute confirms | 19,555 / 8,301 | 50.0% / 49.7% | 50.2% |
| At a key level (round $1,000, prior day VAH/VAL/POC) | 10,053 / 5,067 | 50.0% / 51.2% | 50.4% |
| At a key level, confirmed | 4,837 / 2,401 | 49.9% / 50.5% | 50.2% |

No edge in any variant. It stays chart-only, as the spec says, and its toggle shows this.

**Spike Guard** (spike = 1-minute range ≥ 3× ATR(1m, 30) or 3-minute move ≥ 4× ATR; off when a 1-minute range < 1.5× ATR). On about 5% of minutes. Best simple direction rule (fast-RSI fade) in guarded windows vs normal:
| Market | Guarded (crash period) | Normal (crash period) |
|---|---|---|
| 5m | 52.2% of 13,147 | 53.3% of 43,292 |
| 15m | 53.7% of 7,145 | 53.5% of 11,788 |

On 5m, guarded windows fall below the 53% break-even at $0.53, so staying out saves money. On 15m it makes no difference: the guard costs about a third of 15m windows for no gain. **Proposal for the owner:** keep the guard on 5m, consider turning it off for 15m.

## What was built
- Pro Chart: **Order Flow** button (separate from Indicators) with a compact panel of switches. Default on: Absorption and Spike Guard. **Clean view** hides all order flow. Backtest results show next to the switches.
- Layers: trade bubbles (top 1% of trade sizes in the last 60 min, hollow, green buys / red sells), absorption diamonds (ABSORB ▲/▼, with hold-and-reverse confirmation, only at a key level), key levels with confluence scoring (merge within 0.1%, 3+ sources = CONFLUENCE, labels pinned to the price axis, short tags on phones), book heatmap (faint, only where liquidity piles up), delta strip under the candles, spike bands ("Spike, stay out").
- Assets: Bitcoin (all layers), ETH and SOL (trades polled from Crypto.com; no book heatmap yet), stocks (levels and Spike Guard; trade-based layers greyed out with the reason).
- Spike Guard on Bitcoin's 5m and 15m predictors: call shows **STAY OUT** during a spike and the window after; paper trades blocked; Polymarket pick shows STAY OUT. Forecasts still run underneath (flag `spk`), so `Performance/Spike Guard` shows what staying out saved or cost.
- **Low-payout rule:** on the Prediction Markets page, if the side the bot leans to costs ≥ 80¢, the pick says NO EDGE (low payout).
- Obsidian: a note per absorption setup (`Performance/Order Flow - <asset> <time>`, tags #orderflow #absorption #<asset>) with 5/15/60-minute reactions and whether the value-area target came before the stop; `Performance/Order Flow Weekly` roll-up; `Performance/Spike Guard` with recent guarded windows. Written by the nightly sync.
- Exits per spec: target = value-area low for shorts / high for longs; stop = level ± 0.25 × ATR. Drawn as dashed lines next to each absorption marker and recorded on every setup.
- Session filter: the Polymarket pick is marked low-trust in the first 2 minutes of each window.

## Not possible yet (and why)
- **Options gamma (GEX, zero-gamma flip, put/call walls):** Deribit is not reachable. Artifact pages cannot fetch other websites, and no connector serves Deribit. Alpha Vantage's options data needs a premium plan (checked: their free key was refused for market-wide data). Levels use stand-ins and are labeled **proxy**. A Deribit connector would unlock this.
- **Liquidation clusters:** no connected data source.
- **XRP and Gold:** the asset menu has BTC, ETH, SOL and stocks; XRP and Gold aren't in it yet (they do have Polymarket lines).
- **Funding / open-interest mood:** needs a perpetual-futures connector; Crypto.com tools in the bot don't include funding history.
- **Dark pools:** skipped for crypto, as the spec says.
- **Heatmap and bubbles drawn behind candles:** the chart library draws candles on its own canvas, so overlays sit on top. They are hollow and faint to stay out of the way.
