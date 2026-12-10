# Trading Simulator

Practice day trading inside Lodestar (page `#practice`, tile at the top of the Main Menu). Paper money only; no real orders. Added Dec 9, 2026 at the owner's request.

## What it does
- **Sessions:** each session starts with $500 (setting "Money per session"). End it any time; open positions close at market. A new session gives a fresh $500. A session that runs out of money ends itself.
- **Markets:** any crypto with a Crypto.com USD (or USDT) market, and any US stock or ETF on Twelve Data. Quick picks: BTC ETH SOL XRP DOGE ADA AVAX LINK LTC SUI / NVDA TSLA AAPL AMD PLTR META SPY QQQ COIN MSTR.
- **Orders:** Buy/Long or Sell/Short at market. Amount = your money; optional leverage (crypto 1–10×, stocks 1–4×). Stop loss and take profit as % away or a price; editable while open. A preview shows the size, fees, $ at the stop and target, reward:risk and the liquidation price for both directions.
- **Calendar:** month grid of each day's closed-trade P&L (green/red), tap a day for its trades and stats. All-time record: total P&L, win rate, profit factor, average win/loss, best and worst day, sessions, fees.

## Chart
The simulator uses the real Pro Chart (BLINKO / TradingView-style chart with all its indicators, timeframes, drawing and full screen). Picking a symbol in the simulator makes it the app's selected asset, and open positions on that symbol show on the chart: a live profit/loss tag right beside the current price label (follows the price), and plain lines without axis labels for entry (faint dashed), stop (red), target (green) and liquidation (faint amber), so labels do not pile up by the price (owner request). Added the same evening after the owner asked for the real chart instead of the simple one.

## How fills work (realism)
- Crypto: real best ask (buy) / best bid (sell) from Crypto.com, refreshed every 2.5 s. Fee per side setting, default 0.05% (a futures/perps taker fee; shorts and leverage are futures products). Checked Dec 9, 2026: Kraken Futures tier-1 taker 0.05%; Crypto.com derivatives from about 0.034%; small-account spot taker fees are much higher (Crypto.com 0.50%, Kraken 0.80%, Coinbase US 0.90%). Presets in Settings: Futures 0.05%, Spot 0.50%, No fees. Old 0.10% setting migrated to 0.05%.
- Fees are charged on the whole position (leverage included), so the break-even move is about 2 × fee + spread. Each position card shows price move, fees in/out, net, and the break-even price; the order preview shows the break-even move in %.
- Stocks: Twelve Data 1-minute bars once a minute (free plan: 8 calls/min, 800/day), modeled spread of at least 1 cent (0.01%). Fee default 0. Orders only 9:30 AM–4:00 PM New York; open stock trades close at 4:00 PM (setting).
- Stops fill at the first price seen past them (slippage); targets at their price or better. In candle checks, a candle touching both counts as the stop; a gap past the stop fills at the candle's open.
- Leverage: liquidated about 90% of the way to losing the amount; you lose the amount, never more.
- Page closed: the next time Lodestar opens, the candles for the gap decide what was hit first and when.
- Warns about the US pattern-day-trader rule (4+ same-day stock round trips in 5 business days under $25,000).

## Storage
This device (`localStorage bq.practice`) plus the artifact database: `practice/state` (session, open positions, settings) and `practice/m-YYYYMM` (closed trades `t`, sessions `s`).

## Code and tests
`practice.js` (BQ.Practice, engine) and the `practice` page in `ui.js`; styles at the end of `ember.css`. Test: `tests/practice.test.js` (fills, fees, stop/target/liquidation, catch-up, gaps, 4 PM close, session totals).
