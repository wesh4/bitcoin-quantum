---
tags: [finding, hypothesis, day, regime]
status: hypothesis
agent: "Agent C · Volume Profile"
environment: day
horizon: intraday
condition: "Mean-reverting · Low vol"
formed: 2026-12-08
tested_out_of_sample: true
knowledge: unverified
confidence_z: 2.29
updated: 2026-12-11T17:59:23.456Z
---
# Agent C · Volume Profile: better than a coin flip in Mean-reverting · Low vol

**Status:** hypothesis. Waiting for evidence: 19 of 30 later forecasts so far.

| Field | Value |
|---|---|
| Agent | [[Agents/Agent C · Volume Profile\|Agent C · Volume Profile]] |
| Environment | [[Environments/Day-Trading Terminal\|Day-Trading Terminal]] (horizon: intraday) |
| Condition | [[Regimes/Mean-reverting, Low vol\|Mean-reverting, Low vol]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (2026-12-08) | right 67% of 43 (z = 2.29) |
| Evidence since (out of sample) | right 79% of 19 (z = 2.52) |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Days/2026-12-08|2026-12-08]]

## Reuse
Used in 9 weighted forecasts; the agent was right in 89% of them (too few to judge).
