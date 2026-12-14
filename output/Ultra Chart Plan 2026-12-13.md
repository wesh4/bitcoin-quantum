# Ultra Chart plan (2026-12-13)

The owner asked for an Ultra Chart: the best of the Pro Chart plus what the [[Video Lessons]] teach. To be built after the weekly reset. Nothing is removed: the BLINKO chart and the Classic chart stay as they are.

## Where it lives
A third mode on the chart page, next to BLINKO chart and Classic chart. It runs on the same Lightweight Charts base and the same candles, so every indicator, preset, drawing tool, layer, timeframe, Order Flow, Forecast window and full screen carries over. Ultra adds layers and one side panel; it is not a new app.

## On the chart: only what has earned its place
From [[Research Findings]] ("What works"):
- **Confident calls:** markers for the 5m/15m engines' most confident calls only.
- **Snap-back:** fade markers after sharp 5m/15m moves.
- **Spike Guard:** shaded stay-out zones.
- **Crash filter:** a risk-off tint while the 30-day return is negative or the 20-day average is below the 50-day.
- **Price Paths:** the 50% and 90% bands.

From the videos:
- **Trend gauge:** the 200-day average coloured by its slope, with an "above and rising" status (video 3).
- **Stops:** a stop drawn with every signal, and the risk per trade. No averaging down, ever (video 1).
- **Survivors:** rules from the Survivor Search, drawn as entry, stop and exit marks.
  - None cleared the luck bar on Dec 13 ([[output/Survivor Search 2026-12-13]]).
  - The best that held up are simple trend filters with stops. They show as "held up, not proven" until new data confirms them.

## Side panel: the honest scorecard
- Win rate shown next to worst loss, max drawdown and number of trades (video 1).
- Out-of-sample next to in-sample results, with how many rules were tried and the bar that number sets (video 4).
- Results per regime (rising, falling, sideways), and on which markets the rule works (video 2).
- The survivor funnel: tried → profitable after costs → works on several markets → drawdown under 25% → at least 3% a year → clears the trial-adjusted bar (video 2).
- **Replay:** run a survivor on the visible chart, with its trades drawn, an equity curve in a lower pane and costs included.
- **Agent strip:** a verdict chip from the technical, news/sentiment and Macro agents (fundamentals for stocks), each with its own record (video 3). Uses the existing agents and [[Agent Memory]].

## Build order (test after each step)
1. Done (Dec 13): `ultra.js` holds the Survivor Search results and a replay engine. On Bitcoin's daily candles it gives the same trades as the search for all five rules (`tests/ultra.test.js`). Loaded by the app since Dec 14.
2. Done (Dec 14): the Ultra mode, with entries, exits, stops and risk-off stretches drawn on the chart. The BLINKO chart's own layers all still work in it.
3. Done (Dec 14): the scorecard and the funnel.
4. Done (Dec 14): the replay runs on the candles the chart shows, with the account-value line in the scorecard. Candle sizes other than daily are labelled untested.
5. Done (Dec 14): the desk's live calls, Spike Guard and best agents, in the "Right now" card.
6. Run `tests/chartdata.js` and `tests/clickall.js`, update the wiki, publish.

Paper only, not financial advice.
