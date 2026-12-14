# Survivor Search (2026-12-13)

The owner's videos make one point between them: test thousands of strategies, then keep only the ones that survive other markets, deep drops, costs and luck. This search does that on daily candles.

- Script: `tools/survivor_search.py` and `tools/survivor_sim.c`.
- Every number: `output/survivor-search-2026-12-13.json`.
- See [[Video Lessons]].

Paper research, not financial advice.

## Setup
- **Markets:** ten Binance daily series, each from its listing to Nov 30, 2026: Bitcoin, Ethereum, BNB, XRP, Cardano, Litecoin, Solana, Dogecoin, Chainlink, and PAXG (a gold-backed token).
- **Rules:** 2,669 in seven families:
  - above an average;
  - average crossovers;
  - momentum;
  - breakouts;
  - the video 3 trend pullback;
  - RSI dips;
  - calendar effects.
  Long-only and long/short versions were both tested.
- **Trading:**
  - Every trade has a stop at 2 to 4 times ATR (average true range, the usual daily price swing).
  - Each trade pays 0.15% per side.
  - Size is set for 25% yearly volatility, never more than the account and never added to.
  - Orders fill at the next open.
- **Honesty:**
  - Rules were judged on 2018–2022, then tested once on Jan 2023 – Nov 2026, years they had not seen.
  - Then came the gauntlet from the videos.
  - 1,000 random rules ran the same gauntlet as a luck control.

## The funnel
| Step | Real rules | Random rules |
|---|---|---|
| Tried | 2,669 | 1,000 |
| Made money 2018–2022, after costs | 2,523 | 929 |
| Made money 2023–2026 (unseen) | 1,092 | 826 |
| Worked on 7+ of 10 markets | 349 | 481 |
| Worst drop under 25% | 278 | 349 |
| 3%+ a year | 238 | 331 |
| Cleared the luck bar | **0** | 0 |

- **Random rules got through the first five steps more often than real ones.** Coins rose so much that almost any buying made money, so those steps alone prove little. This is the overfitting video's warning.
- **The luck bar:**
  - With 2,669 tries, a rule needs a Sharpe ratio (return per unit of risk) of about 1.44 on the unseen years. This is a deflated Sharpe ratio at 95%.
  - The best random rule reached 1.70, and the top 1% of random rules 1.32.
  - The best real rule reached 1.24.
- **Video 2's breakdown:** 1,119 rules made money on the unseen years. Of those:
  - 764 worked on fewer than 7 markets;
  - 131 fell more than 25%;
  - 737 made under 3% a year;
  - none cleared the luck bar.

## What held up (not proven)
Simple long-only trend filters with a stop did best on the unseen years, each working on 9 or 10 of the 10 markets.

| Rule (stop in ATR) | 2023–26 a year | Sharpe | Worst drop, all years | Win rate | Worst trade |
|---|---|---|---|---|---|
| Hold while above the 50-day average (stop 2) | +21.1% | 1.24 | 18.8% | 22% | −4.9% |
| Hold while above a rising 20-day average (stop 4) | +14.4% | 1.22 | 11.6% | 30% | −7.8% |
| Hold while the 5-day average is above the 20-day (stop 2) | +17.6% | 1.21 | 20.8% | 35% | −6.3% |
| Hold while the 14-day return is positive (stop 2) | +18.5% | 1.21 | 24.8% | 34% | −5.7% |
| Buy and hold, same 25% volatility sizing | +8.8% | 0.77 | 23.0% | n/a | n/a |
| Buy and hold, full size | +25.9% | 0.70 | 80.0% | n/a | n/a |

- **They beat holding at the same risk.** They cut the worst drop from 80% to under 25%, which matches the daily crash filters in [[Research Findings]].
- **They lose in falling markets:** about −10% a year while Bitcoin sat below a falling 200-day average. They gain in rising and sideways markets.
- **Win rates are only 22–35%.** The money comes from small stopped losses and a few large winners. This is video 1 in reverse.
- **They did not clear the luck bar.** They stay hypotheses to track on new data, not proven edges.
- All of the top dozen rules were long-only.

## What failed
- **Video 3's rule:**
  - The rule: above a rising 200-day average, buy when the 3-month rate of change resets near zero, hold up to 3 months, stop 3 ATR.
  - It made +8.6% a year in 2018–2022 and −0.4% a year in 2023–2026.
  - It worked on 5 of 10 markets, and 20% of its later trades won.
  - The best of its 1,944 variants made 4.2% a year on 6 markets.
  - It was described for stocks; on coins and gold it did not hold.
- **RSI dip buying:** no version made money in both periods and on 7+ markets.
- **Calendar effects (weekdays, weekends, turn of the month):** none made money on the unseen years. Turn of the month had a Sharpe ratio of 1.30 in 2018–2022, then lost money afterwards. This is the regime trap from video 4.

## Not covered yet
- **Stocks:** no free daily stock history reaches the research workspace. The Ultra Chart replay can run these rules on stock candles in the app (Twelve Data).
- **Intraday session momentum** (video 2's NASDAQ example) needs hourly candles.

## What this means for Lodestar
- The Ultra Chart shows the trend filter as "held up, not proven", with win rate next to worst trade and worst drop.
- The trend filter is tracked forward as a paper rule. It counts as proven only if it keeps working on data it has not seen ([[Learning Loop]]).
- No live agent changes without the owner's approval.
