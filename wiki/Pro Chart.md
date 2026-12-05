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
