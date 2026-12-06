---
tags: [index]
---
# Bitcoin Quantum — master index

Updated 2026-12-06T22:01:31.219Z · 369 resolved forecasts scored.

- [[Environments/5-Minute Market|5-Minute Market]]
- [[Environments/15-Minute Market|15-Minute Market]]
- [[Environments/Day-Trading Terminal|Day-Trading Terminal]]

Brain: [[Home]] · [[Performance/Learning Pipeline|Learning pipeline]] · Performance: [[Performance/5-Minute Market|5-Minute Market]] · [[Performance/15-Minute Market|15-Minute Market]] · [[Performance/Day-Trading Terminal|Day-Trading Terminal]] · Reviews: [[Reviews/Week of 2026-11-30|Week of 2026-11-30]] · Days: [[Days/2026-12-06|2026-12-06]] · [[Days/2026-12-05|2026-12-05]] · [[Days/2026-12-04|2026-12-04]]

## Market conditions
Every condition the agents are scored in, including ones with no forecasts yet.

Regimes: [[Regimes/Trending, High vol|Trending, High vol]] · [[Regimes/Trending, Low vol|Trending, Low vol]] · [[Regimes/Trending, Normal vol|Trending, Normal vol]] · [[Regimes/Mean-reverting, High vol|Mean-reverting, High vol]] · [[Regimes/Mean-reverting, Low vol|Mean-reverting, Low vol]] · [[Regimes/Mean-reverting, Normal vol|Mean-reverting, Normal vol]] · [[Regimes/Random-walk, High vol|Random-walk, High vol]] · [[Regimes/Random-walk, Low vol|Random-walk, Low vol]] · [[Regimes/Random-walk, Normal vol|Random-walk, Normal vol]]

Sessions: [[Sessions/Asia session|Asia session]] · [[Sessions/Europe session|Europe session]] · [[Sessions/US session|US session]] · [[Sessions/Late US session|Late US session]]

## Findings
Tested on later data before they count. [[Home]] has the rules.

### Confirmed
_None yet._

### Hypotheses (unverified)
- [[Findings/Fade · RSI 70m in US session (5m)|Fade · RSI 70m in US session (5m)]] · hypothesis
- [[Findings/Fade · Range 240m in Europe session (5m)|Fade · Range 240m in Europe session (5m)]] · hypothesis
- [[Findings/Fade · Range 240m in US session (5m)|Fade · Range 240m in US session (5m)]] · hypothesis
- [[Findings/Fade · RSI 70m in Europe session (5m)|Fade · RSI 70m in Europe session (5m)]] · hypothesis
- [[Findings/Fade · RSI 70m (15m) in US session (15m)|Fade · RSI 70m (15m) in US session (15m)]] · hypothesis
- [[Findings/Agent I · Multi-Timeframe Confirmation in Asia session (day)|Agent I · Multi-Timeframe Confirmation in Asia session (day)]] · hypothesis
- [[Findings/Fade · Range 60m (15m) in Late US session (15m)|Fade · Range 60m (15m) in Late US session (15m)]] · hypothesis
- [[Findings/Fade · Range 240m in Late US session (5m)|Fade · Range 240m in Late US session (5m)]] · hypothesis
- [[Findings/Agent A · Intraday Trend in Asia session (day)|Agent A · Intraday Trend in Asia session (day)]] · hypothesis
- [[Findings/Fade · Range 60m (15m) in US session (15m)|Fade · Range 60m (15m) in US session (15m)]] · hypothesis
- [[Findings/Fade · RSI 70m (15m) in Late US session (15m)|Fade · RSI 70m (15m) in Late US session (15m)]] · hypothesis
- [[Findings/Agent H · Macro Intelligence in Trending, Normal vol (day)|Agent H · Macro Intelligence in Trending, Normal vol (day)]] · hypothesis
- [[Findings/Fade · RSI 70m in Late US session (5m)|Fade · RSI 70m in Late US session (5m)]] · hypothesis
- [[Findings/Fade · Range 60m (15m) in Europe session (15m)|Fade · Range 60m (15m) in Europe session (15m)]] · hypothesis
- [[Findings/Agent D · VWAP in Trending, Normal vol (day)|Agent D · VWAP in Trending, Normal vol (day)]] · hypothesis
- [[Findings/Agent I · Multi-Timeframe Confirmation in Trending, Low vol (day)|Agent I · Multi-Timeframe Confirmation in Trending, Low vol (day)]] · hypothesis

### Failed (kept as mistakes and lessons)
_None yet._

## Strongest lessons
- Fade · RSI 70m was right 53% of 13191 times overall (5-Minute Market) — trusted more wherever no condition record says otherwise.
- Fade · Range 240m was right 54% of 5185 times overall (5-Minute Market) — trusted more wherever no condition record says otherwise.
- Fade · RSI 70m was right 54% of 4218 times in US session (5-Minute Market) — trusted more there.
- Fade · Range 240m was right 56% of 1223 times in Europe session (5-Minute Market) — trusted more there.
- Fade · Range 240m was right 55% of 1717 times in US session (5-Minute Market) — trusted more there.
- Fade · RSI 70m (15m) was right 53% of 4337 times overall (15-Minute Market) — trusted more wherever no condition record says otherwise.
- Fade · RSI 70m was right 54% of 3337 times in Europe session (5-Minute Market) — trusted more there.
- Fade · Range 60m (15m) was right 53% of 4341 times overall (15-Minute Market) — trusted more wherever no condition record says otherwise.
- Agent H · Macro Intelligence was right 29% of 56 times overall (Day-Trading Terminal) — trusted less wherever no condition record says otherwise.

## How this works
An agent is scored when it took a side (reading ≥ 0.10) on a forecast that resolved UP or DOWN. Records start from 20 imaginary forecasts at 50%, and only change trust after 30 real ones. An agent's overall record in its environment changes its trust when the hit rate is at least 2.5 standard errors away from 50%; a record in one regime or session overrides that at 3 (so luck alone rarely moves either). Trust ranges from ×0.5 to ×1.5 and weights how much an agent counts in the agreement and confidence of each forecast; it never changes the forecast model's direction.
