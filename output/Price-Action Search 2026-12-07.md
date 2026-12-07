# Price-Action Search 2026-12-07

Paper research, not financial advice. Built from the owner's supply-and-demand / Smart Money brief (raw/ paste). Script: `tools/price_action_search.py`. Data: Binance BTCUSDT 1-minute candles Jan 2022 → Dec 6 2026, as 5m and 15m candles, with 1h candles for confluence.

Settings are picked on Jan 2022 → Aug 2025 (train + validation) and graded once on **Sep 2025 → Dec 2026 (the crash)**. This is stricter than the brief's 70/30 split and covers 5 years instead of 90 days.

Modules: fresh supply/demand zones (drop-base-rally / rally-base-drop, first touch only), order blocks, breaker blocks, fair value gaps (50% retrace), liquidity sweeps (reversal and follow-through), each again with a 1-hour zone required nearby, and a gradient-boosting model that sees structure features only. Every zone module was tested drawn on wicks and on bodies, as a bounce and as a break. 500 systems in total. Benchmark: the fast-RSI fade from the earlier Predictor Search.

## Polymarket mode (buy UP/DOWN for the next window at $0.53, paid $1 if right)
Breakeven is 53% right at $0.53 (52% at $0.52, 54% at $0.54).

| Timeframe | System (passed train + validation) | Crash-period bets | Right | Return per $1 bet at $0.53 |
|---|---|---|---|---|
| 5m | structure-only model: top 20% confidence | 28,855 | 53.5% | +1.0% |
| 5m | structure-only model: top 10% confidence | 15,127 | 54.2% | +2.3% |
| 5m | structure-only model: top 3% confidence | 4,683 | 54.3% | +2.5% |
| 5m | supply/demand zone + 1h zone: base<0.5 disp>2.0ATR vol>1.0x bodies bounce | 119 | 53.8% | +1.5% |
| 5m | supply/demand zone + 1h zone: base<0.5 disp>1.5ATR vol>1.5x bodies bounce | 203 | 54.7% | +3.2% |
| 5m | supply/demand zone + 1h zone: base<0.3 disp>1.5ATR vol>1.5x wicks bounce | 150 | 52.0% | -1.9% |
| 5m | supply/demand zone + 1h zone: base<0.5 disp>1.5ATR vol>1.5x wicks bounce | 259 | 48.3% | -8.9% |
| 5m | breaker block: swing 20 bodies bounce | 116 | 56.9% | +7.3% |
| 5m | supply/demand zone + 1h zone: base<0.4 disp>1.5ATR vol>1.5x bodies bounce | 162 | 54.9% | +3.7% |
| 5m | breaker block: swing 20 wicks bounce | 176 | 54.5% | +2.9% |
| 5m | supply/demand zone + 1h zone: base<0.4 disp>1.5ATR vol>1.0x wicks bounce | 287 | 49.1% | -7.3% |
| 15m | structure-only model: top 20% confidence | 9,903 | 54.9% | +3.5% |
| 15m | benchmark: fast RSI fade: RSI 6 top/bottom 20% | 19,183 | 54.5% | +2.8% |
| 15m | structure-only model: top 10% confidence | 5,124 | 55.3% | +4.4% |
| 15m | structure-only model: top 3% confidence | 1,660 | 56.0% | +5.6% |
| 15m | fair value gap + 1h zone: gap>1.0ATR 50% retrace | 176 | 52.3% | -1.4% |
| 15m | fair value gap + 1h zone: gap>0.5ATR 50% retrace | 615 | 53.7% | +1.2% |
| 15m | order block + 1h zone: swing 5 wicks bounce | 513 | 50.3% | -5.1% |
| 15m | supply/demand zone + 1h zone: base<0.5 disp>1.5ATR vol>1.5x bodies bounce | 124 | 54.0% | +1.9% |
| 15m | supply/demand zone: base<0.5 disp>2.0ATR vol>1.5x wicks bounce | 207 | 53.6% | +1.2% |
| 15m | supply/demand zone + 1h zone: base<0.5 disp>1.5ATR vol>1.5x wicks bounce | 144 | 55.6% | +4.8% |

## Each module on its own: no edge on the crash

| Timeframe | Module | Best training setting: right in training → on the crash (bets) |
|---|---|---|
| 5m | supply/demand zone | 52.8% → 50.2% (1,719) |
| 5m | supply/demand zone + 1h zone | 56.9% → 53.6% (263) |
| 5m | order block | 52.1% → 49.7% (4,315) |
| 5m | order block + 1h zone | 56.0% → 49.8% (299) |
| 5m | breaker block | 52.3% → 50.0% (1,228) |
| 5m | breaker block + 1h zone | 52.2% → 44.8% (145) |
| 5m | fair value gap | 51.6% → 50.4% (20,728) |
| 5m | fair value gap + 1h zone | 52.5% → 51.0% (1,860) |
| 5m | liquidity sweep | 51.5% → 50.3% (11,606) |
| 5m | liquidity sweep + 1h zone | 52.1% → 50.5% (1,654) |
| 5m | structure-only model | 57.6% → 53.5% (28,855) |
| 5m | benchmark: fast RSI fade | 54.6% → 52.8% (57,181) |
| 15m | supply/demand zone | 54.1% → 53.5% (437) |
| 15m | supply/demand zone + 1h zone | 57.4% → 54.9% (144) |
| 15m | order block | 52.4% → 50.9% (1,734) |
| 15m | order block + 1h zone | 54.8% → 51.7% (431) |
| 15m | breaker block | 50.7% → 52.2% (134) |
| 15m | breaker block + 1h zone | 47.9% → 52.2% (159) |
| 15m | fair value gap | 52.4% → 53.6% (2,095) |
| 15m | fair value gap + 1h zone | 58.5% → 52.3% (176) |
| 15m | liquidity sweep | 50.7% → 51.0% (4,078) |
| 15m | liquidity sweep + 1h zone | 52.2% → 51.4% (1,011) |
| 15m | structure-only model | 55.1% → 52.6% (44,351) |
| 15m | benchmark: fast RSI fade | 56.2% → 54.5% (19,183) |

## Day-trading mode (stop beyond the zone or wick, 1.5R and 2R targets, 6 bp fees)

- 5m: 0 of 247 systems passed training and validation. On the crash, 0 of 221 made money at 1.5R; the median was -0.60R per trade. Stops on 5m/15m zones are small next to fees.
- 15m: 0 of 253 systems passed training and validation. On the crash, 5 of 207 made money at 1.5R; the median was -0.30R per trade. Stops on 5m/15m zones are small next to fees.

## What it means
- On their own, the classic chart signals (zones, order blocks, gaps, sweeps) were coin flips on the crash, whichever way they were drawn or traded. A few small 1-hour-confluence setups looked good, but on 100–250 bets that could be luck.
- What works is the model that reads structure: candle body and wicks, distances to recent zones and gaps, and sweep flags. Its most confident 10% of 15m calls were right 55.3% of the time on 5,124 crash-period bets: +4.4% per $1 at $0.53, +2.4% at $0.54. On 5m it was 54.2% (+2.3% at $0.53, about even at $0.54).
- That is the same short-term mean reversion the Predictor Search found (fast-RSI fade: 54.5% on 15m), seen through chart structure.
- Untested against real Polymarket odds. If the crowd already prices these setups, the edge shrinks or disappears.

## Proposal (needs the owner's approval)
Add the 15m and 5m structure models as live agents (trees exported to the browser), graded and trusted like every other agent.
