# Data Sources

All live data comes through the owner's claude.ai connectors, called from the artifact.

| Source | Connector | Used for |
|---|---|---|
| Crypto.com | `Crypto.com` (get_ticker, get_trades, get_book, get_candlestick) | Live price, trades, order book, 1-minute candles. The main feed. |
| Twelve Data | `candles` (get_time_series) | History backfill. Prices are rescaled to match Crypto.com over shared minutes before filling (about ×0.998). Also: daily closes for BTC/USD, SPY, QQQ, GLD, UUP, TLT (Bitcoin vs Markets) and past 5-minute BTC sessions (Session Replay). |
| CoinGecko | `CoinGecko` (get-crypto-news) | Headlines for the newswire and Agent H. |
| Polymarket US | `Blinko line` (get_line, BTC 5m/15m) | Prediction Markets page: BRTI price, price to beat, live Up/Down odds, last window's result. Read-only. Approved by the owner 2026-12-05. |

- The artifact database stores the forecast ledger, memory day summaries (`memory/day-*`) and the vault notes (`memory/vault`).
- **Not used:** the Blinko-line-2 connector, on the owner's instruction (see [[Owner Rules]]).
- Related: [[Architecture]], [[Agent Memory]].

## Other assets (2026-12-07)
- ETH and SOL: Crypto.com `get_ticker` and `get_candlestick` (ETH_USD, SOL_USD); history from Twelve Data `get_time_series` (ETH/USD, SOL/USD).
- Stocks: Twelve Data `get_quote`, `get_time_series` and `search_symbol`, free plan, one call every 8 seconds at most. Stock candle times come in New York time and are converted to UTC.
- Polymarket Up/Down lines for all assets: Blinko line `get_lines`.
- See [[Multi-Asset]] and [[Stocks Mode]].
- FMP (owner connected 2026-12-07, free plan): whole-market trending, stock search, quotes and daily candles (`quote`, `marketPerformance`, `search`, `chart`). See [[Stocks Mode]].
