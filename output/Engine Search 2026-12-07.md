# Engine Search 2026-12-07

Paper research, not financial advice. Script: `tools/engine_search.py`. Combines the Predictor Search, the Price-Action Search and the owner's ideas (crash backdrop, multi-timeframe, flow, time of day). Data: Binance BTCUSDT 1-minute candles Jan 2022 → Dec 6 2026.

7,000 engines (1,750 per timeframe): 10 mixes of information (indicators, chart structure, backdrop, time, buyer flow, bigger timeframes) × 7 models (3 logistic, 3 gradient boosting, 1 blend) × 5 market filters (all, uptrend only, downtrend only, with the 30-day trend, against it) × 5 confidence cuts (all calls, top 50/20/10/3%).

Models fitted on Jan 2022 → Dec 2024. Engines ranked on Jan → Aug 2025 only, by how far they beat 53% (the breakeven at $0.53). Graded once on **Sep 2025 → Dec 2026 (the crash)**. Bet = buy UP/DOWN for the next window, paid $1 if the next candle closes the called way.

## Results on the crash

| Timeframe | Top 10 engines (ranked before the crash): average right | Top 50: profitable at $0.53 | Champion (rank 1) | Champion bets | Right | Per $1 at $0.53 |
|---|---|---|---|---|---|---|
| 5m | 54.8% | 50 of 50 | structure + backdrop + bigger tf / boosting large / all markets / top 10% | 17,965 | 53.8% | +1.6% |
| 15m | 57.6% | 50 of 50 | indicators / boosting medium / all markets / top 10% | 5,540 | 56.9% | +7.4% |
| 1h | 56.0% | 49 of 50 | indicators + structure + backdrop + time + flow + bigger tf / boosting small / all markets / top 10% | 1,573 | 56.3% | +6.2% |
| 4h | 52.7% | 15 of 50 | indicators + structure + bigger tf / boosting medium / all markets / top 10% | 373 | 52.3% | -1.4% |

### 5m: top 10 engines by validation

| Information | Model | Filter | Calls | Validation right | Crash bets | Crash right | Per $1 at $0.53 |
|---|---|---|---|---|---|---|---|
| structure + backdrop + bigger tf | boosting large | all markets | top 10% | 56.6% | 17,965 | 53.8% | +1.6% |
| structure + backdrop + bigger tf | boosting small | with the 30-day trend | top 10% | 57.4% | 8,199 | 54.6% | +3.1% |
| indicators + structure + bigger tf | boosting large | all markets | top 10% | 55.9% | 15,128 | 55.0% | +3.7% |
| indicators + structure + bigger tf | boosting small | all markets | top 10% | 55.9% | 14,909 | 55.0% | +3.7% |
| structure + backdrop + bigger tf | boosting small | all markets | top 10% | 56.0% | 16,967 | 54.2% | +2.2% |
| indicators + structure + backdrop + time + flow + bigger tf | logistic C=0.01 | all markets | top 10% | 55.8% | 15,678 | 55.1% | +4.0% |
| indicators + structure + backdrop + time + flow + bigger tf | boosting small | all markets | top 10% | 56.0% | 17,852 | 55.0% | +3.7% |
| indicators + structure + backdrop + time + flow + bigger tf | boosting medium | all markets | top 10% | 56.1% | 19,020 | 54.8% | +3.3% |
| indicators + structure + bigger tf | logistic C=0.01 | all markets | top 10% | 55.7% | 15,544 | 55.2% | +4.2% |
| indicators + structure + backdrop + time + flow + bigger tf | logistic C=1 | all markets | top 3% | 58.2% | 4,632 | 55.4% | +4.4% |

Strongest inputs (full-information logistic model, standardized coefficient; + leans UP): EMA 12 vs 48 (+0.21), RSI 28 (+0.13), distance from 50-bar average (-0.12), [15m] RSI 14 (-0.12), RSI 6 (-0.07), [1h] RSI 14 (-0.06), distance from 100-bar average (-0.06), RSI 14 (-0.06).

### 15m: top 10 engines by validation

| Information | Model | Filter | Calls | Validation right | Crash bets | Crash right | Per $1 at $0.53 |
|---|---|---|---|---|---|---|---|
| indicators | boosting medium | all markets | top 10% | 58.1% | 5,540 | 56.9% | +7.4% |
| indicators + structure + backdrop + time | boosting medium | all markets | top 10% | 58.1% | 5,512 | 57.5% | +8.5% |
| indicators + structure + backdrop + time + flow + bigger tf | boosting medium | all markets | top 10% | 57.8% | 5,935 | 57.6% | +8.6% |
| indicators + structure + backdrop + time | boosting small | all markets | top 10% | 57.9% | 5,421 | 57.9% | +9.2% |
| indicators + structure + backdrop + time + flow + bigger tf | boosting large | all markets | top 10% | 57.8% | 6,028 | 57.5% | +8.5% |
| indicators + structure + bigger tf | boosting large | all markets | top 10% | 57.7% | 5,611 | 57.2% | +8.0% |
| indicators + backdrop + time + flow | boosting large | all markets | top 3% | 61.2% | 2,060 | 59.1% | +11.5% |
| indicators + structure | boosting large | all markets | top 10% | 57.7% | 5,531 | 57.4% | +8.4% |
| indicators + backdrop + time + flow | blend | all markets | top 10% | 57.4% | 6,173 | 57.5% | +8.4% |
| indicators + backdrop + time + flow | boosting large | all markets | top 10% | 57.6% | 6,129 | 57.8% | +9.0% |

Strongest inputs (full-information logistic model, standardized coefficient; + leans UP): RSI 28 (+0.26), RSI 6 (-0.20), distance from 50-bar average (-0.17), EMA 12 vs 48 (+0.16), distance from 20-bar average (+0.16), [1h] RSI 14 (-0.12), distance from 100-bar average (-0.11), RSI 14 (-0.10).

### 1h: top 10 engines by validation

| Information | Model | Filter | Calls | Validation right | Crash bets | Crash right | Per $1 at $0.53 |
|---|---|---|---|---|---|---|---|
| indicators + structure + backdrop + time + flow + bigger tf | boosting small | all markets | top 10% | 60.1% | 1,573 | 56.3% | +6.2% |
| indicators + backdrop + time + flow | blend | all markets | top 20% | 58.1% | 3,022 | 56.1% | +5.9% |
| indicators + backdrop + time + flow | boosting medium | all markets | top 10% | 59.8% | 1,429 | 57.5% | +8.5% |
| indicators + backdrop + time + flow | boosting small | all markets | top 20% | 58.0% | 2,786 | 55.5% | +4.8% |
| indicators + structure + backdrop + time + flow + bigger tf | boosting large | all markets | top 10% | 59.9% | 1,435 | 57.1% | +7.8% |
| indicators + structure + backdrop + time + flow + bigger tf | boosting large | all markets | top 3% | 63.7% | 496 | 54.6% | +3.1% |
| indicators + structure + backdrop | boosting small | all markets | top 10% | 59.2% | 1,387 | 55.4% | +4.6% |
| indicators + structure + bigger tf | logistic C=0.01 | all markets | top 10% | 59.7% | 1,383 | 56.9% | +7.4% |
| indicators + backdrop + time + flow | boosting small | all markets | top 3% | 62.9% | 431 | 54.8% | +3.3% |
| indicators + structure + backdrop + time | boosting small | all markets | top 10% | 59.1% | 1,473 | 55.9% | +5.4% |

Strongest inputs (full-information logistic model, standardized coefficient; + leans UP): RSI 6 (-0.35), distance from 20-bar average (+0.18), [4h] position in 20-bar range (-0.11), RSI 28 (+0.11), EMA 12 vs 48 (-0.10), RSI 14 (+0.08), return 48 bars (+0.06), buyer share last bar (-0.06).

### 4h: top 10 engines by validation

| Information | Model | Filter | Calls | Validation right | Crash bets | Crash right | Per $1 at $0.53 |
|---|---|---|---|---|---|---|---|
| indicators + structure + bigger tf | boosting medium | all markets | top 10% | 66.9% | 373 | 52.3% | -1.4% |
| indicators + structure + backdrop + time + flow + bigger tf | blend | all markets | top 10% | 64.3% | 433 | 52.7% | -0.6% |
| indicators + structure + backdrop | boosting medium | all markets | top 10% | 66.4% | 335 | 51.6% | -2.6% |
| indicators + structure + backdrop + time + flow + bigger tf | blend | against the 30-day trend | top 10% | 67.3% | 294 | 50.7% | -4.4% |
| indicators + structure + flow | boosting medium | all markets | top 10% | 63.3% | 377 | 51.2% | -3.4% |
| indicators + structure | boosting medium | with the 30-day trend | top 20% | 63.9% | 326 | 57.1% | +7.7% |
| indicators + structure + flow | boosting medium | all markets | top 20% | 60.5% | 685 | 52.7% | -0.6% |
| indicators + structure + flow | boosting large | all markets | top 20% | 60.5% | 646 | 52.8% | -0.4% |
| indicators + structure | boosting medium | all markets | top 20% | 60.5% | 655 | 53.6% | +1.1% |
| indicators + structure + flow | boosting medium | uptrend only (30-day return > 0) | top 10% | 64.6% | 197 | 52.8% | -0.4% |

Strongest inputs (full-information logistic model, standardized coefficient; + leans UP): vs 200-day average (+0.22), [3D] EMA 12 vs 48 (-0.20), RSI 14 (+0.19), return 24 bars (+0.19), EMA 12 vs 48 (-0.18), distance from 20-bar average (+0.18), candle body (-0.17), [1D] return 3 bars (-0.16).

## What it means
- Combining information helped the confident calls most. The best 15m engines are now right about 57–58% of the time on the crash (vs 55.3% for structure alone and 54.5% for the RSI fade), and 50 of the top 50 were profitable at $0.53.
- The edge lives in the confident calls. Taking every call, the best engines are only 52–53% right: below the $0.53 breakeven.
- 15m is the sweet spot. 5m works (about 55%) but is thinner at $0.54. 1h is about 56% on fewer bets. 4h failed (only 15 of the top 50 profitable).
- Same pattern underneath: short-term snap-back (fast RSI negative), read alongside the slower trend (RSI 28, EMA gap positive) and the bigger timeframe.
- Untested against real Polymarket odds; the crowd may price some of this in. Per-quarter results were steady (15m champion: 54–60% every quarter).

## Proposal (needs the owner's approval)
Put the 15m, 5m and 1h champions in the bot as live agents (models exported to run in the browser), betting only on their confident calls, graded and trusted like every other agent. Plus the daily crash filter.
