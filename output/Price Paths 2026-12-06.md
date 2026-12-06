# Price Paths: 5-year calibration check (2026-12-06)

`paths.js`: 1,000 simulated 48h paths from the last 300 hourly returns (6-hour block bootstrap, demeaned, scaled to
EWMA volatility with a 24h half-life). It sizes the range; it makes no direction call. Kronos and TimesFM need Python
and a GPU, so this is the browser-sized version of the same fan-chart idea. Script: `tools/paths_bt.js`.

## Result (1,785 days, Jan 2022 to Dec 2026, nothing tuned)
| Horizon | Inside 90% band | Inside 50% band | Ended above median |
|---|---|---|---|
| 24h | 86.8% | 53.1% | 50.0% |
| 48h | 85.2% | 53.3% | 50.4% |

- The 50% band is about right. The 90% band is a little narrow: big moves happen more often than the fan expects.
- Same in every year (82.7%–89.6% inside the 90% band).
- Possible fix for the owner to approve: widen the tails (e.g. heavier-tailed scaling), then check it on data after Dec 2026.
