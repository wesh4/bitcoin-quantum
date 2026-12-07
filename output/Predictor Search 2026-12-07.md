# Predictor Search 2026-12-07

Paper research, not financial advice. Script: `tools/predictor_search.py`. Data: Binance BTCUSDT 1-minute candles Jan 2022 → Dec 6 2026, and daily candles Aug 2017 → Dec 6 2026.

About 226,864 systems were tested in two ways: as trades after 6 bp round-trip fees, and as direction calls with no fee (how the 5m/15m Up/Down markets score). Rules: one indicator at an extreme (cut points from training only), or an extreme plus a second indicator's half, calling UP or DOWN. Plus logistic regression and gradient boosting.

Splits: train Jan 2022 → Dec 2024, validation Jan → Aug 2025, **holdout Sep 2025 → Dec 2026 (the crash from ~$126k to ~$46k)**, used once. The daily 2017+ run trains on Aug 2017 → Dec 2022, so the 2018, 2020 and 2022 crashes are in training.

## 1. As trades after fees: nothing works

| Horizon | Systems | Passed train + validation | Best ML on the holdout |
|---|---|---|---|
| 5m | 20,678 | 0 | -5.7 bp per trade (t -42.4) |
| 15m | 20,678 | 0 | -5.0 bp per trade (t -16.55) |
| 1h | 20,678 | 0 | -5.3 bp per trade (t -4.05) |
| 4h | 18,338 | 2 | -6.8 bp per trade (t -2.44) |
| 1d | 17,558 | 0 | -19.2 bp per trade (t -1.69) |
| 1d (2017+) | 15,502 | 341 | -23.8 bp per trade (t -0.46) |

The few rules that passed lost on the holdout. Short moves are too small for fees: an average 5-minute move is 8.9 bp against a 6 bp round trip.

## 2. As direction calls (no fee): short-term mean reversion is real

| Horizon | Best simple rule (picked on 2022–Aug 2025) | Holdout right | Holdout calls | z |
|---|---|---|---|---|
| 5m | RSI 6 top 20% → DOWN | 53.5% | 27,892 | 11.66 |
| 15m | RSI 6 bottom 20% → UP | 53.9% | 9,893 | 7.83 |
| 1h | return 2 bars bottom 20% → UP | 52.6% | 2,139 | 2.4 |
| 4h | buyer share last bar bottom 20% and return 1 bars low half → UP | 51.8% | 691 | 0.95 |

| Horizon | Model | Holdout right, all bars | Holdout right, top 10% confidence (calls) |
|---|---|---|---|
| 5m | logistic regression | 51.6% of 133,055 | 54.6% (15,949) |
| 5m | gradient boosting | 51.7% of 133,055 | 54.4% (18,005) |
| 15m | logistic regression | 52.8% of 44,351 | 56.9% (6,394) |
| 15m | gradient boosting | 52.7% of 44,351 | 57.6% (6,127) |
| 1h | logistic regression | 52.6% of 11,087 | 55.8% (1,746) |
| 1h | gradient boosting | 52.7% of 11,087 | 56.4% (1,553) |
| 4h | logistic regression | 52.4% of 2,771 | 52.6% (418) |
| 4h | gradient boosting | 51.9% of 2,771 | 53.0% (396) |
| 1d | logistic regression | 48.4% of 461 | 49.2% (63) |
| 1d | gradient boosting | 48.2% of 461 | 47.2% (53) |

- 5m and 15m: after a sharp short-term rise (fast RSI in its top 20%) the next bar leaned DOWN, and after a sharp drop it leaned UP. It held in every quarter of the crash (15m logistic regression by quarter: 2025-07 53.3%, 2025-10 52.9%, 2026-01 53.5%, 2026-04 53.4%, 2026-07 51.6%, 2026-10 52.1%).
- The more confident the model, the better it did: the 15m model's top 10% of calls were right about 57% of the time.
- 4h is weak and 1d has no direction edge (below 50% on the holdout).
- Caveats: this is Binance close-to-close. The Up/Down markets settle on their own index, and the crowd's odds may already price this in. Untested against real market odds.

## 3. Crashes: simple trend filters cut every one

Long Bitcoin only while the rule is on, otherwise cash. Standard settings, nothing fitted, 3 bp per switch.

| Period | buy and hold | above 200-day average | 50-day above 200-day average | 30-day return positive | less than 20% below 90-day high | 20-day above 50-day average |
|---|---|---|---|---|---|---|
| 2018 crash (Dec 2017 → Dec 2018) | -83% (worst -83%) | -35% (worst -35%) | -40% (worst -41%) | -69% (worst -68%) | -44% (worst -44%) | -70% (worst -71%) |
| COVID crash (Feb → Mar 2020) | -49% (worst -54%) | -24% (worst -24%) | -49% (worst -53%) | -14% (worst -15%) | -22% (worst -22%) | -12% (worst -18%) |
| 2022 crash (Nov 2021 → Nov 2022) | -75% (worst -76%) | -33% (worst -34%) | -34% (worst -37%) | -38% (worst -38%) | -55% (worst -55%) | -55% (worst -57%) |
| This crash (Oct 2025 → Dec 2026) | -63% (worst -65%) | -17% (worst -18%) | -56% (worst -56%) | -9% (worst -29%) | -37% (worst -41%) | -6% (worst -28%) |
| Whole history (2018 → 2026) | +325% (worst -77%) | +610% (worst -63%) | +156% (worst -67%) | +1637% (worst -63%) | +883% (worst -57%) | +671% (worst -58%) |

- Each rule lost less than buy and hold in every crash, except the slow 50/200-day cross in the fast COVID crash (−49%, same as buy and hold). "30-day return positive" and "20-day above 50-day average" cut this crash from −63% to −9% and −6%.
- Over 2018 → 2026, "30-day return positive" gained about 16× versus about 4× for buy and hold (in the market about half the time). It is a known trend rule, chosen with hindsight from the literature, and the whipsaws in sideways markets are real.
- As of Dec 6 2026 all of these rules are OFF: Bitcoin is far below its 30-day, 50-day and 200-day levels. They say stay out, which matches the owner's "no dip buying right now".

## Proposal (needs the owner's approval)

1. Add two direction agents: a 5m and a 15m fast-RSI mean-reversion agent (rule above), plus the 15m logistic model (coefficients exported, runs in the browser). They go through the same live grading and trust system as every other agent.
2. Add a daily crash filter (30-day return and 20/50-day average) to the backdrop the agents see, and show it on the Overview.
3. Nothing changes until approved.
