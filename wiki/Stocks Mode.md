---
title: Stocks Mode
tags: [stocks, assets]
---
# Stocks Mode

Part of [[Multi-Asset]]. Main Menu → **Stocks**.

- **Search:** any US stock or ETF by ticker or name (Twelve Data `search_symbol`, filtered to the United States). One call per search.
- **Suggestions while typing:** matched against about 150 popular US stocks and ETFs by ticker, name, nickname ("facebook" → META, "s&p 500" → SPY) or close spelling ("nvidea" → NVDA). Instant and free (`BQ.Asset.suggest` in `asset.js`). After a search, "Did you mean" appears when the typed word looks like a misspelling. Stocks outside the list still come up through the full search.
- **Stock page:** price, today's change, day and 52-week range, volume vs average, market open/closed, a 7-day chart, and a quick read from Smart Money (1h), the Chart Trader (4h) and Price Paths (24h range). Buttons to the Pro Chart and the other tools.
- **Market hours:** 9:30–16:00 New York, Monday to Friday (holidays not included). Outside those hours prices refresh every 15 minutes instead of every minute.
- **Trending (Option A, free):** movers among 25 popular US stocks and ETFs (NVDA, TSLA, AAPL, AMD, PLTR, MSFT, AMZN, META, GOOGL, NFLX, AVGO, COIN, MSTR, SMCI, INTC, MU, SOFI, HOOD, RIVN, UBER, BAC, JPM, SPY, QQQ, IWM): top gainers, top losers, most active by volume vs average. Refreshed hourly while the market is open, every 6 hours when closed, and shared through the database.
- **Whole-market trending** needs a paid data plan (checked 2026-12-07: Twelve Data `market_movers` needs Pro; Alpha Vantage `TOP_GAINERS_LOSERS` needs premium). With either, the trending panel could list the whole market.

## Data sources (updated 2026-12-07: FMP added)
The owner connected **FMP** (Financial Modeling Prep, free plan). Tested 2026-12-07:
| Need | FMP free | Twelve Data free |
|---|---|---|
| Single quote | yes, fast | yes, 8 calls a minute |
| Batch quotes | no (paid) | no |
| Whole-market gainers, losers, most active | **yes** | no (paid) |
| Search | yes | yes |
| Daily candles | yes | yes |
| Intraday candles (1m–4h) | not offered by the connector | yes |
| Daily calls | about 250 | 800 |

So the bot now uses **FMP for trending (whole market), search, quotes (every 2 minutes while the market is open) and daily candles**, and **Twelve Data for intraday candles**. Each backs up the other. The bot counts its FMP calls and stops at 200 a day; after an FMP error it rests FMP for 10 minutes. Trending keeps stocks and ETFs priced $5 and up on NASDAQ, NYSE and AMEX, refreshed every 30 minutes while the market is open (every 3 hours when closed). The 25-stock watchlist is now the backup list.
