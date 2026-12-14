---
title: Research Findings
tags: [research, findings, summary]
---
# Research Findings

Every test run on Bitcoin so far, newest first, with the numbers that matter. Each was graded on data it did not see while being built. Full reports are in `output/`. Paper research, not financial advice. See [[Learning Loop]] and [[Market Backdrop]].

## What works
- **Spike Guard on 5m.** During spikes the best 5m rule fell from 53.3% to 52.2% right (below break-even), so staying out helps; on 15m no difference. ([[output/Order Flow and Spike Guard 2026-12-08]])
- **Short-term snap-back, as direction calls.** After a sharp 5m or 15m move, the next candle leans the other way. Held through the whole Sep 2025 → Dec 2026 crash, every quarter. The fast-RSI fade alone: 53.5% right on 5m (27,892 calls), 53.9% on 15m (9,893). ([[output/Predictor Search 2026-12-07]])
- **Combining information, betting only when confident.** Models that combine indicators, chart structure, backdrop, time of day, buyer flow and bigger timeframes. Their most confident 10% of 15m calls were about 57–58% right on the crash; all of the top 50 engines were profitable at $0.53 a share. 1h about 56%, 5m about 55%, 4h failed. ([[output/Engine Search 2026-12-07]])
- **Live-style race over Sep 7 → Dec 6 2026:** 154 bots, $1,000 each, Up/Down at $0.53. All 62 model bots on 5m and 15m finished up; every control bot went broke. Best: 5m model on everything, top 20% → $2,890 (55.3% right, 4,428 bets, worst drop 14%). ([[output/Bot Race 2026-12-07]])
- **Crash filters (daily).** Holding Bitcoin only while its 30-day return is positive, or while the 20-day average is above the 50-day, lost far less than holding through every crash since 2018. This crash: −9% and −6% vs −63%. ([[output/Predictor Search 2026-12-07]])
- **Simple trend filters with stops, across ten markets (held up, not proven).**
  - The rule: hold coins and gold only while price is above the 50-day average, with a stop at 2×ATR (average true range).
  - On 2023–2026: +21% a year at 25% volatility sizing, on 9 of 10 markets.
  - Worst drop: 19%, against 80% for holding.
  - Caveat: it did not clear the luck bar for the 2,669 rules tried, and random rules scored as high. ([[output/Survivor Search 2026-12-13]])
- **Price Paths range.** The 48h fan's middle 50% band is honest (53%); the 90% band is a little narrow (85–87%). ([[output/Price Paths 2026-12-06]])

## What does not work
- **Absorption (order flow).** Heavy one-sided aggression that price refuses: 49–51% right after 5, 15 and 60 minutes on 5 years, at key levels or not, confirmed or not. Chart-only. ([[output/Order Flow and Spike Guard 2026-12-08]])
- **Anything short-term as a trade after fees.** 6 bp round trip eats the edge on 5m/15m/1h. ~227,000 systems; none survived after fees. ([[output/Predictor Search 2026-12-07]], [[output/Strategy Lab 2026-12-06]])
- **Classic chart patterns on their own.** Supply/demand zones, order blocks, fair value gaps and liquidity sweeps were coin flips on the crash, drawn on wicks or bodies, as bounces or breaks. Day trading them lost every time. ([[output/Price-Action Search 2026-12-07]])
- **Being barely right.** The 5m RSI fade alone was 52.9% right in the race, just under the 53% break-even at $0.53, and went broke over 10,883 bets.
- **The AI Chart Trader's 4h checklist.** 887 trades over 5 years, +0.01R each: no edge; higher scores did no better. ([[output/AI Chart Trader 2026-12-06]])
- **Daily direction calls.** No model beat 50% on the daily horizon.
- **On coins and gold: video 3's 200-day plus rate-of-change pullback, RSI dip buying and calendar effects.**
  - None held up on 2023–2026 across markets.
  - Turn of the month went from a Sharpe ratio of 1.30 to a loss. ([[output/Survivor Search 2026-12-13]])
- **Profit alone as a test.**
  - 1,000 random rules passed the profit, markets, drawdown and return checks more often than the real rules.
  - Only the luck bar told them apart. ([[output/Survivor Search 2026-12-13]])

## Open questions
- Does the 50-day trend filter keep working on new data, and does it work on stocks? ([[output/Survivor Search 2026-12-13]])
- Do the 5m/15m edges survive real Polymarket prices (not a fixed $0.53)? The live Prediction Markets page logs real odds.
- Do any of these tools work on ETH, SOL or stocks? The [[Performance/Markets|Markets journal]] is collecting that record.
- Proposed (owner approval needed): add the 5m/15m confident-call models and the daily crash filter as live paper agents.
