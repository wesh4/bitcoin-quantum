# Data Sources

All live data comes through the owner's claude.ai connectors, called from the artifact.

| Source | Connector | Used for |
|---|---|---|
| Crypto.com | `Crypto.com` (get_ticker, get_trades, get_book, get_candlestick) | Live price, trades, order book, 1-minute candles. The main feed. |
| Twelve Data | `candles` (get_time_series) | History backfill. Prices are rescaled to match Crypto.com over shared minutes before filling (about ×0.998). |
| CoinGecko | `CoinGecko` (get-crypto-news) | Headlines for the newswire and Agent H. |

- The artifact database stores the forecast ledger, memory day summaries (`memory/day-*`) and the vault notes (`memory/vault`).
- **Not used:** the Blinko-line-2 connector, on the owner's instruction (see [[Owner Rules]]).
- Related: [[Architecture]], [[Agent Memory]].
