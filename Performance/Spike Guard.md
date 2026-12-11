---
tags: [orderflow, spike-guard]
---
# Spike Guard

During a spike (1-minute range ≥ 3× ATR, or a 3-minute move ≥ 4× ATR) and the window after, Bitcoin's 5m/15m calls say STAY OUT and paper trades and Polymarket picks are blocked. The forecasts still run underneath so we can see what staying out saved.

- Guarded windows graded: 18. Calls the bot would have made in them: 6, right 4 (67%).
- Staying out saves money when those calls are right less than the Polymarket price paid (about 53% at $0.53).
- 5-year backtest: during spikes the fast-RSI fade fell from 53.3% to 52.2% right on 5m (below break-even), and was unchanged on 15m (53.7% vs 53.5%).

## Recent guarded windows
| Time | Market | Would have called | Right? |
|---|---|---|---|
| 2026-12-08 23:15 UTC | 15m | DOWN (no call) | yes |
| 2026-12-08 21:45 UTC | 15m | UP (no call) | no |
| 2026-12-08 19:45 UTC | 15m | UP (no call) | yes |
| 2026-12-08 19:30 UTC | 15m | UP (no call) | yes |
| 2026-12-09 02:00 UTC | 15m | DOWN (no call) | yes |
| 2026-12-09 00:00 UTC | 15m | UP (no call) | yes |
| 2026-12-10 04:30 UTC | 15m | DOWN | no |
| 2026-12-11 16:00 UTC | 15m | UP (no call) | no |
| 2026-12-11 15:45 UTC | 15m | UP (no call) | yes |
| 2026-12-08 23:55 UTC | 5m | UP | yes |
| 2026-12-08 23:50 UTC | 5m | UP (no call) | no |
| 2026-12-08 23:10 UTC | 5m | UP | yes |
| 2026-12-08 21:45 UTC | 5m | DOWN | yes |
| 2026-12-08 19:40 UTC | 5m | DOWN | yes |
| 2026-12-09 01:55 UTC | 5m | DOWN (no call) | no |
| 2026-12-10 04:30 UTC | 5m | DOWN | no |
| 2026-12-10 01:50 UTC | 5m | UP (no call) | no |
| 2026-12-11 15:55 UTC | 5m | DOWN (no call) | yes |
