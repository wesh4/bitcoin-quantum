---
tags: [output, strategy-lab, experiment]
status: result
date: 2026-12-06
ideas_tested: 9000
kept: 36
survived_holdout: 0
---
# Strategy Lab — 2026-12-06

Built from [[Engine Tournament 2026-12-05]] and [[Learning Loop]]. Code: `tools/strategy_lab.py`.

> [!warning] Result: nothing survives fees and fresh data
> - **9,000 strategies** invented and tested (3 runs × 500 rounds × 6 ideas), on Binance BTC 5-minute bars, Jun 1 – Dec 4 2026,
>   after **6 bp round-trip costs** (the Session Replay simulator's costs).
> - **36** were profitable on training *and* validation. **0** made money on the untouched holdout (Oct 19 – Dec 4): each lost
>   about 40–55 bp a trade there. They were mostly "buy the dip" longs; the holdout was a sharp fall.
> - **The fade engines' 53% hit rate does not make money:** at 5 and 15 minutes their average trade is about +0.1 bp before
>   costs, so −2 bp to −10 bp after. Being right more often is not the same as being profitable: their losses are larger than
>   their wins. Only the 4-hour RSI fade was slightly positive after small costs (+2.6 bp at 2 bp, on 273 trades).

## How it works
- Loop after Microsoft RD-Agent (MIT): **idea → code → backtest → keep → feedback**. Each round: 4 refinements of the best
  training ideas + 2 fresh ones. An idea = 1–3 entry conditions on 18 features (returns, RSI, range position, EMA and VWAP gaps,
  taker-buy share, volatility and volume ratios, hour), long or short, hold 15 min – 12 h, stop 0.5–2%, target 0.5–4%.
- Trade accounting after freqtrade's conventions (fees both sides, stop first when a bar hits both, 0.03% stop slippage),
  re-implemented here because freqtrade is GPL-3.0.
- Train (Jun–Aug) scores ideas; validation (Sep–mid Oct) decides what is kept; the holdout is graded once.
- Score = t-statistic of net return per trade, so tiny or rare profits don't count.

## What this means for the bot
- The live fade agents stay: they help the **direction** forecast (53%), which is what the bot scores. They are not a trading
  strategy on their own.
- No strategy is promoted. The lab keeps hunting as new data arrives; a strategy is promoted only after it beats the holdout
  and the owner approves.
- Statistical research, not financial advice.
