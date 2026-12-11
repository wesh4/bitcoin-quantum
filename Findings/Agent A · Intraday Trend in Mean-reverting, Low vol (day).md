---
tags: [finding, hypothesis, day, regime]
status: hypothesis
agent: "Agent A · Intraday Trend"
environment: day
horizon: intraday
condition: "Mean-reverting · Low vol"
formed: 2026-12-07
tested_out_of_sample: true
knowledge: unverified
confidence_z: -2.26
updated: 2026-12-11T04:48:27.974Z
---
# Agent A · Intraday Trend: worse than a coin flip in Mean-reverting · Low vol

**Status:** hypothesis. Needs more evidence: later forecasts lean the same way, but not clearly enough yet.

| Field | Value |
|---|---|
| Agent | [[Agents/Agent A · Intraday Trend\|Agent A · Intraday Trend]] |
| Environment | [[Environments/Day-Trading Terminal\|Day-Trading Terminal]] (horizon: intraday) |
| Condition | [[Regimes/Mean-reverting, Low vol\|Mean-reverting, Low vol]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (2026-12-07) | right 30% of 33 (z = -2.26) |
| Evidence since (out of sample) | right 40% of 63 (z = -1.64) |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Days/2026-12-07|2026-12-07]]

## Reuse
Used in 21 weighted forecasts; the agent was right in 33% of them (too few to judge).
