---
tags: [finding, hypothesis, day, regime]
status: hypothesis
agent: "Agent D · VWAP"
environment: day
horizon: intraday
condition: "Random-walk · Low vol"
formed: 2026-12-07
tested_out_of_sample: true
knowledge: unverified
confidence_z: 2.33
updated: 2026-12-09T15:46:18.756Z
---
# Agent D · VWAP: better than a coin flip in Random-walk · Low vol

**Status:** hypothesis. Waiting for evidence: 12 of 30 later forecasts so far.

| Field | Value |
|---|---|
| Agent | [[Agents/Agent D · VWAP\|Agent D · VWAP]] |
| Environment | [[Environments/Day-Trading Terminal\|Day-Trading Terminal]] (horizon: intraday) |
| Condition | [[Regimes/Random-walk, Low vol\|Random-walk, Low vol]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (2026-12-07) | right 71% of 31 (z = 2.33) |
| Evidence since (out of sample) | right 50% of 12 (z = 0.00) |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Days/2026-12-07|2026-12-07]]

## Reuse
Used in 6 weighted forecasts; the agent was right in 83% of them (too few to judge).
