---
title: Video Lessons
tags: [research, videos, backtesting]
---
# Video Lessons

Short trading videos the owner collected (Dec 13, 2026), boiled down to the point each one makes. Sales pitches (links in bio, free e-books, paid bots) are left out. The numbers are the videos' own claims, not verified; Lodestar tests the ideas on its own data. Paper research, not financial advice. See [[Research Findings]] and [[output/Ultra Chart Plan 2026-12-13]].

**Tested (Dec 13):** see [[output/Survivor Search 2026-12-13]].
- 2,669 rules ran on ten markets through the gauntlet from videos 1, 2 and 4, and none cleared the luck bar.
- Simple trend filters with stops held up best.
- Video 3's rule failed on coins and gold.

## 1. A 98.9% win rate that still wipes out the account
- A gold bot buys every drop and doubles its size each time, with no stop loss. It closed 98.9% of its cycles in profit over seven years.
- But one slide in September 2023 cost $820,000 in a single cycle, and the account was wiped out 14 times in those seven years.
- With equal-sized buys instead of doubling, 99.9% of cycles won, yet the last one never recovered ($140,000 under water when the data ended).
- The same channel's index system wins only 56.4% of trades, but every trade has a stop. Its worst drawdown since 2019 was 26.6%.
- **Point:** a win rate says how often you win, not what one loss can cost. Judge by worst loss and drawdown, stop every trade, never add size to a loser.
- **Already in Lodestar:** Up/Down bets are a fixed size (no doubling); the simulator has stop loss and take profit; the bot race reported each bot's worst drop.
- **New:** show worst loss and max drawdown next to every win rate, and reject any backtest that sizes up after a loss.

## 2. 2,642 strategies from research papers, 3 kept
- A team backtested 2,642 strategies from 2,293 papers on SSRN (an online library of research papers). Thousands made money after costs, even on years they had not seen.
- They trade only three, because making money is not the bar. They threw out:
  - 571 that worked on one market only;
  - 599 that fell more than 25% along the way;
  - 358 that made less than 3% a year;
  - most of the rest for too much risk per unit of return.
- A keeper has to work across markets, survive bad months and hold up with real broker spreads.
- **Point:** run a survival gauntlet, not a profit test.
- **Already in Lodestar:** fees in every search (6 bp round trip); every search graded on data it did not see.
- **New:** the cross-market rule (ETH, SOL and stocks are still an open question in [[Research Findings]]), a drawdown limit, a minimum yearly return, and a funnel report of how many fail at each step.

## 3. AI agents as a research desk
- A trader's advice: start from backtesting or technicals and build a few agents that paper trade for a while, then refine the process.
- His example desk for stocks:
  - a fundamentals agent (earnings, analysts, forecasts);
  - a news and sentiment agent (X, bull and bear cases, coming catalysts);
  - a technical agent with one simple rule: trade only names above a rising 200-day average, buying when the rate of change has reset to about zero after being high, to ride trends of about three months.
- **Already in Lodestar:** 29 agents on 5m, 15m and day; a Macro agent reading news; LunarCrush sentiment in the [[Autopilot]]; paper trading and [[Agent Memory]].
- **New:** a slower horizon (weeks to months), a fundamentals agent for stocks (FMP has earnings and analyst data), and the 200-day plus rate-of-change rule as a strategy to test.

## 4. Why great backtests lie (overfitting)
- Try enough rules and one will look great by luck. In the video, the best of 1,000 random rules on a market with no pattern scored a Sharpe ratio above 1, then earned about nothing over the next five years.
- Markets change mood: a rule from a calm rising market can fail in a crash or a sideways market.
- The fix:
  - build a rule on early data;
  - test it once on later data it has never seen;
  - count how many rules were tried, because more tries need a higher bar;
  - prefer simple rules with an economic reason.
- **Already in Lodestar:** findings change status only on forecasts made after they formed ([[Learning Loop]]); the searches hold out the Sep 2025 → Dec 2026 crash; regime notes per market mood.
- **New:** count every rule tried and raise the bar to match (a deflated Sharpe ratio), report results per regime, prefer simple rules.

## Not processed yet
- A TikTok of an Anthropic founder's speech: TikTok blocks fetching, so it needs a screen recording.
