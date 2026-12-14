# Pro Chart

The chart page has two modes, chosen with a toggle and remembered on the device (`bq.chartMode`).

## BLINKO chart (default)
- `bchart.js` is generated from the BLINKO artifact's chart code, copied as-is, plus a small adapter. BLINKO itself is
  never modified (see [[Owner Rules]]).
- It uses TradingView Lightweight Charts 4.2.0 (Apache-2.0), loaded from unpkg the same way BLINKO loads it.
- It has all of BLINKO's indicators (14), the presets (Scalp, Trend, Breakout, Levels, Clean), the lower panes,
  drawing (pen, line, colours, undo, clear), layers, and timeframes from 1m to 1D.
- **Data:** live candles from `BQ.S.bars`, plus Twelve Data history (cached for 10 minutes per timeframe). See [[Data Sources]].
- **Window line:** where the current 5- or 15-minute forecast window opened. The Forecast button draws the 5/50/95% range.
- **Left out:** BLINKO's Polymarket-only parts (odds pane, price to beat, settle minute) and "Analyze this chart".
  Analysis would need the artifact's `sample` capability.
- **Rebuild:** the build script lives outside the repo, in the session scratchpad (`bkbuild/build.py` + `shim.js`).
  It reads BLINKO's `index.html` and writes `bchart.js`.

## Classic chart
`tv.js`, the original Canvas 2D chart. It is kept, not deleted.

## Ultra chart (Dec 14, 2026)
The third chart mode, next to BLINKO and Classic, for every asset.
- It is the BLINKO chart with three outside layers and a scorecard underneath. With the Ultra chart off, the BLINKO chart is unchanged.
- Built from the owner's trading videos ([[Video Lessons]]) and the [[output/Survivor Search 2026-12-13|Survivor Search]]. Paper only, not financial advice.
- **Opens on daily candles,** the setup its rules were tested on.
  - Switching to it sets the chart's remembered candle size to 1D, which the BLINKO chart shares.
  - Other candle sizes work, but are labelled untested.
- **Rules:** five from the Survivor Search, picked with the chips under the chart. Four are trend filters that held up but are not proven. The fifth is video 3's rule, which failed.
  - `ultra.js` replays the picked rule on the candles the chart shows, the way the search did:
    - decided at the close, filled at the next open;
    - a stop on every trade;
    - 0.15% cost a side;
    - sized to 25% yearly volatility, never added to.
  - On Bitcoin's daily candles it makes the same trades as the search.
- **On the chart:**
  - entries ("In") under the candles;
  - exits above: green for a win, red for a loss, squares for stops;
  - the open trade's entry and stop as price lines;
  - the crash filter's risk-off stretches shaded red. Risk-off means the 30-day return is negative, or the 20-day average is under the 50-day.
- **Scorecard:**
  - **On this chart:** trades, win rate next to the worst trade and the worst drop, total, per year, and an account-value line.
  - **Tested on ten markets:** the search's numbers and its verdict ("held up, not proven" or "failed").
  - **Right now:** the trend gauge on daily candles, plus the desk's live calls, Spike Guard and best agents (Bitcoin only).
  - **Survival funnel:** for real and random rules.
- **How it hooks in (`bchart.js`):**
  - `BQ.BChart.extMarks`, `extZones` and `extLines` add outside markers, shaded stretches and price lines. They are set only while the Ultra chart shows. The Trading Simulator uses `extLines` the same way.
  - `refresh()` redraws the markers and shaded stretches.
  - `hist(k)` returns the candles on screen, or the Twelve Data history loaded for candle size k.
- **Tests:** `tests/ultra.test.js` and `tests/ultracheck.js` ([[Publishing and Testing]]).

## Where the candles come from (checked Dec 8, 2026)
| Market | Live candles | History | Price for the forming candle |
|---|---|---|---|
| Bitcoin | Crypto.com (1-minute bars built from trades, plus Crypto.com candles) | Twelve Data BTC/USD, up to 2,000 candles, scaled to Crypto.com's level | Crypto.com ticker, every second |
| Ethereum, Solana | Crypto.com candles (the last 50 per size) | Twelve Data, 400 candles per size, scaled to Crypto.com's level | Crypto.com ticker, every 2 seconds |
| Stocks | none (free plans) | Twelve Data, 400 candles per size, New York session times; FMP for daily | Twelve Data quote every 30 s while the chart is open (FMP every 2 min) |

- Twelve Data averages several exchanges, so its crypto prices sit about 0.06–0.2% above Crypto.com. The chart multiplies its candles by the median ratio over the candles both sources have, so there is no step where history meets live candles.
- Stock candles run on the session grid: hourly candles start at 9:30, 10:30 … 15:30 New York time, 4-hour at 9:30 and 13:30. The forming candle follows the quote only while the market is open; nothing is drawn after the close.
- History already fetched is remembered in the browser for 12 hours, so reopening a chart draws at once and refreshes behind it.
- Stocks (Dec 11):
  - Twelve Data allows one call every 8 seconds. So a candle size that hasn't arrived yet is built from a finer one already loaded (15m from 5m, 1h from 15m or 5m, 4h from 1h, 15m or 5m), on the same New York session grid. The source label then reads "loading more history", and the real history replaces it when it lands.
  - The 5-minute history is fetched as soon as a stock is picked.
  - The size on screen jumps the queue.
  - Only 1-minute candles still wait a few seconds the first time.
- Fixed (Dec 11): with Volume (or indicators) on, switching from daily candles to a short range (5D) made Lightweight Charts throw "Value is null" on every paint, which froze the chart. The volume and indicator series are now emptied before the candles change size, and refilled in the same pass. If the chart is ever rebuilt from BLINKO's code, keep this (BLINKO may have the same issue; it was not changed).
- The chart library (Lightweight Charts) loads in the background, so the rest of the bot never waits for it. A chart opened before it arrives shows "Loading the chart…" and starts the moment it lands.
- Checked by `tests/chartdata.js`: each asset is picked through the menu (coins) or the stock search (stocks). On every candle size it checks the symbol and source labels, the asset pill, the last close against the live price, candle spacing, candle sanity and freshness. Quick switching (ETH → NVDA → SOL) must leave nothing stale.
- Checks: `tests/chartcheck.js` (every market and candle size: candle sanity, time grid, history/live seam, live movement, closed-market candles, load time) and `tests/realdata.test.js` (real Twelve Data and Crypto.com answers).

## Full screen (phones too)
⛶ Full in the toolbar. Real browser full screen where allowed; otherwise (iPhone, the Claude app) the chart covers the screen itself. In full screen, Horizontal / Vertical: landscape lock where the phone allows it, otherwise the chart is turned 90° and drag (scroll), pinch (zoom) and tap (crosshair) are re-mapped; the pen is off while turned. Exit full screen (or Escape) puts the chart back.
