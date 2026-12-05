# Bitcoin Quantum — agent memory

Updated 2026-12-05T05:44:21.252Z · 8 resolved forecasts scored.

- [[Environments/5-Minute Market|5-Minute Market]]
- [[Environments/15-Minute Market|15-Minute Market]]
- [[Environments/Day-Trading Terminal|Day-Trading Terminal]]

Brain: [[Home]] · Days: [[Days/2026-12-05|2026-12-05]] · [[Days/2026-12-04|2026-12-04]]

## Strongest lessons
_None yet._

## How this works
An agent is scored when it took a side (reading ≥ 0.10) on a forecast that resolved UP or DOWN. Records start from 20 imaginary forecasts at 50%, and only change trust after 30 real ones, and only when the hit rate is at least 3 standard errors away from 50% (so luck alone rarely moves it). Trust ranges from ×0.5 to ×1.5 and weights how much an agent counts in the agreement and confidence of each forecast; it never changes the forecast model's direction.
