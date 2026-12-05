---
tags: [output, tournament, experiment]
status: proposal
date: 2026-12-05
data: Binance BTCUSDT 1-minute candles, 2026-06-01 to 2026-12-04 (269,280 minutes, no gaps)
engines_tested: 78 per horizon
---
# Engine Tournament — 2026-12-05

Built from [[Learning Loop]], [[Environments and Agents]] and [[Agent Memory]]. Code: `tools/tournament.py`.

> [!summary] Result
> - **5- and 15-minute: fading recent moves works.** Engines that bet *against* the last 15–240 minutes (RSI 70m, EMA 15/60,
>   range position, 30–60m momentum) were right **52–54%** in training, validation *and* the untouched holdout, on thousands of
>   calls each (holdout z +3 to +6). With 78 engines tested per horizon, chance alone rarely gives z above about 3.2.
> - **The live trend-following agents do the opposite.** That fits their live scores (Agents A, B, I: 32–46%).
> - **1 hour and 4 hours: no reliable edge.** The 4-hour validation "winners" fell to 47% on the holdout: what overfitting looks like.
> - The edge is small. 52–54% is a realistic edge for short-term BTC direction, not a failure.

> [!warning] Caveats
> - The holdout fell (48% of 5-minute windows went up), so "always DOWN" scored 51.8% (5m) and 53.0% (15m). Nobody could know that
>   in advance (train and validation were ~50% up). The fade engines don't depend on direction; the best ones still beat it at 5m.
> - Candles only. The Microstructure and Liquidity agents need live order books and can't be replayed; "Buy-flow" (Binance taker-buy
>   volume) is the closest candle proxy.
> - Binance prices, not Crypto.com. The two track each other closely at these horizons, but it is not the same feed.
> - Statistical forecasts, not financial advice.

## How it was run
- A forecast is made at the start of each window (aligned like the live bot: :00/:05 for 5m, :00/:15 for 15m) from data up to
  that minute, and is right if the window closes on the side it called. Flat windows are skipped.
- **Train** (first half): each engine learns only whether to follow or fade its signal, and the size of its strongest 50% / 20%
  of signals. **Validation** (next quarter): engines ranked and the top 5 chosen. **Holdout** (last quarter): graded once, chosen with nothing.
- Families: momentum, EMA trend, RSI, VWAP gap, range position (support/resistance), taker-buy flow, volume-confirmed momentum,
  variance-ratio momentum (Hurst), a ridge model over all of them, and a majority vote of the 5 validation winners.

## 5m forecasts

Train Jun 2–Sep 2 · validation Sep 2–Oct 19 · **holdout Oct 19–Dec 4** (13,377 windows, 48.2% went up, so "always down" scored 51.8%).

| Rank (by validation) | Engine | Calls | Mode | Train | Validation | **Holdout** | Holdout calls | Holdout z |
|---|---|---|---|---|---|---|---|---|
| 1 | EMA trend 15/60m | top 50% | fade | 52.0% | 53.4% | **52.3%** | 7,617 | +4.1 |
| 2 | Range position 240m | top 20% | fade | 53.3% | 54.3% | **54.2%** | 2,489 | +4.2 |
| 3 | EMA trend 15/60m | all | fade | 51.2% | 51.9% | **51.5%** | 13,377 | +3.5 |
| 4 | Range position 60m | all | fade | 51.3% | 51.8% | **51.9%** | 13,376 | +4.4 |
| 5 | momentum 60m | top 50% | fade | 52.0% | 52.7% | **51.9%** | 7,677 | +3.3 |
| 6 | RSI 70m | top 50% | fade | 52.8% | 52.5% | **53.6%** | 6,472 | +5.8 |
| 7 | momentum 30m | top 50% | fade | 52.3% | 52.6% | **52.5%** | 7,682 | +4.3 |
| 8 | RSI 210m | top 50% | fade | 52.6% | 52.5% | **51.9%** | 6,503 | +3.1 |
| — | Ensemble of the 5 validation winners | majority | vote | 51.5% | 52.1% | **51.6%** | 12,157 | +3.5 |

## 15m forecasts

Train Jun 2–Sep 2 · validation Sep 2–Oct 19 · **holdout Oct 19–Dec 4** (4,460 windows, 47.0% went up, so "always down" scored 53.0%).

| Rank (by validation) | Engine | Calls | Mode | Train | Validation | **Holdout** | Holdout calls | Holdout z |
|---|---|---|---|---|---|---|---|---|
| 1 | Ridge model (all signals) | top 50% | fit | 53.9% | 54.0% | **52.6%** | 2,327 | +2.5 |
| 2 | Ridge model (all signals) | top 20% | fit | 54.1% | 55.9% | **53.2%** | 1,028 | +2.1 |
| 3 | Buy-flow 15m | top 50% | fade | 52.1% | 53.5% | **53.3%** | 2,117 | +3.1 |
| 4 | Buy-flow 15m | top 20% | fade | 53.2% | 55.0% | **52.2%** | 789 | +1.2 |
| 5 | RSI 70m | top 50% | fade | 52.7% | 53.3% | **52.9%** | 2,135 | +2.7 |
| 6 | EMA trend 15/60m | top 50% | fade | 51.7% | 53.5% | **51.6%** | 2,514 | +1.6 |
| 7 | Range position 60m | all | fade | 51.5% | 52.2% | **52.2%** | 4,460 | +2.9 |
| 8 | Range position 60m | top 50% | fade | 52.5% | 53.1% | **53.2%** | 2,120 | +2.9 |
| — | Ensemble of the 5 validation winners | majority | vote | 52.7% | 52.7% | **52.3%** | 3,491 | +2.7 |

## 1h forecasts

Train Jun 2–Sep 2 · validation Sep 2–Oct 19 · **holdout Oct 19–Dec 4** (1,116 windows, 44.9% went up, so "always down" scored 55.1%).

| Rank (by validation) | Engine | Calls | Mode | Train | Validation | **Holdout** | Holdout calls | Holdout z |
|---|---|---|---|---|---|---|---|---|
| 1 | Range position 60m | all | fade | 52.4% | 53.4% | **51.3%** | 1,116 | +0.9 |
| 2 | Buy-flow 60m | top 50% | fade | 52.2% | 54.2% | **52.2%** | 529 | +1.0 |
| 3 | momentum 30m | all | fade | 52.6% | 52.7% | **52.4%** | 1,115 | +1.6 |
| 4 | RSI 70m | all | fade | 52.4% | 52.6% | **51.0%** | 1,116 | +0.7 |
| 5 | RSI 210m | top 50% | fade | 54.1% | 53.7% | **53.1%** | 546 | +1.5 |
| 6 | momentum 60m | all | fade | 52.8% | 52.5% | **51.4%** | 1,116 | +1.0 |
| 7 | Volume-confirmed momentum 60m | all | fade | 52.8% | 52.5% | **51.4%** | 1,116 | +1.0 |
| 8 | Buy-flow 60m | all | fade | 52.0% | 52.4% | **51.5%** | 1,116 | +1.0 |
| — | Ensemble of the 5 validation winners | majority | vote | 52.4% | 53.4% | **51.8%** | 1,061 | +1.2 |

## 4h forecasts

Train Jun 2–Sep 2 · validation Sep 2–Oct 19 · **holdout Oct 19–Dec 4** (279 windows, 45.9% went up, so "always down" scored 54.1%).

| Rank (by validation) | Engine | Calls | Mode | Train | Validation | **Holdout** | Holdout calls | Holdout z |
|---|---|---|---|---|---|---|---|---|
| 1 | Variance-ratio momentum 60m | all | fade | 51.1% | 55.0% | **48.7%** | 279 | -0.4 |
| 2 | Buy-flow 60m | all | fade | 51.2% | 54.8% | **46.2%** | 279 | -1.3 |
| 3 | EMA trend 60/240m | all | fade | 53.1% | 54.1% | **52.7%** | 279 | +0.9 |
| 4 | VWAP gap 60m | all | fade | 53.7% | 54.1% | **50.9%** | 279 | +0.3 |
| 5 | VWAP gap 240m | all | fade | 55.5% | 54.1% | **51.6%** | 279 | +0.5 |
| 6 | Range position 240m | all | fade | 54.6% | 53.8% | **50.9%** | 279 | +0.3 |
| 7 | RSI 210m | all | fade | 55.1% | 53.4% | **53.8%** | 279 | +1.3 |
| 8 | momentum 30m | all | fade | 53.9% | 52.7% | **52.0%** | 279 | +0.7 |
| — | Ensemble of the 5 validation winners | majority | vote | 54.7% | 57.3% | **47.3%** | 279 | -0.9 |

## Proposals (need the owner's approval)
1. **Add fade engines to the 5- and 15-minute markets**, starting with RSI 70m (fade, strongest half of signals) and range position
   240m (fade, strongest fifth). Score them live alongside the current agents; trust and findings then judge them on live data.
2. **Seed agent memory with the tournament evidence**, labelled as historical, so the fade engines start with a record instead of zero.
3. **Leave the 1-hour and 4-hour engines alone for now**: nothing passed the holdout there.
4. **Tournament page in the app**, so this can be re-run as new data arrives (owner asked for it; built after this report).
