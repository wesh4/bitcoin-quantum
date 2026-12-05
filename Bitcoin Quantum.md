---
tags: [index]
---
# Bitcoin Quantum — master index

Updated 2026-12-05T16:38:28.128Z · 63 resolved forecasts scored.

- [[Environments/5-Minute Market|5-Minute Market]]
- [[Environments/15-Minute Market|15-Minute Market]]
- [[Environments/Day-Trading Terminal|Day-Trading Terminal]]

Brain: [[Home]] · [[Performance/Learning Pipeline|Learning pipeline]] · Performance: [[Performance/5-Minute Market|5-Minute Market]] · [[Performance/15-Minute Market|15-Minute Market]] · [[Performance/Day-Trading Terminal|Day-Trading Terminal]] · Reviews: [[Reviews/Week of 2026-11-30|Week of 2026-11-30]] · Days: [[Days/2026-12-05|2026-12-05]] · [[Days/2026-12-04|2026-12-04]]

## Market conditions
Every condition the agents are scored in, including ones with no forecasts yet.

Regimes: [[Regimes/Trending, High vol|Trending, High vol]] · [[Regimes/Trending, Low vol|Trending, Low vol]] · [[Regimes/Trending, Normal vol|Trending, Normal vol]] · [[Regimes/Mean-reverting, High vol|Mean-reverting, High vol]] · [[Regimes/Mean-reverting, Low vol|Mean-reverting, Low vol]] · [[Regimes/Mean-reverting, Normal vol|Mean-reverting, Normal vol]] · [[Regimes/Random-walk, High vol|Random-walk, High vol]] · [[Regimes/Random-walk, Low vol|Random-walk, Low vol]] · [[Regimes/Random-walk, Normal vol|Random-walk, Normal vol]]

Sessions: [[Sessions/Asia session|Asia session]] · [[Sessions/Europe session|Europe session]] · [[Sessions/US session|US session]] · [[Sessions/Late US session|Late US session]]

## Findings
Tested on later data before they count. [[Home]] has the rules.

### Confirmed
_None yet._

### Hypotheses (unverified)
_None yet._

### Failed (kept as mistakes and lessons)
_None yet._

## Strongest lessons
_None yet._

## How this works
An agent is scored when it took a side (reading ≥ 0.10) on a forecast that resolved UP or DOWN. Records start from 20 imaginary forecasts at 50%, and only change trust after 30 real ones, and only when the hit rate is at least 3 standard errors away from 50% (so luck alone rarely moves it). Trust ranges from ×0.5 to ×1.5 and weights how much an agent counts in the agreement and confidence of each forecast; it never changes the forecast model's direction.
