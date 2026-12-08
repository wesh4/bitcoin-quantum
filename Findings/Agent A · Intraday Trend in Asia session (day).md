---
tags: [finding, failed, day, session]
status: failed
agent: "Agent A · Intraday Trend"
environment: day
horizon: intraday
condition: "Asia session"
formed: 2026-12-06
tested_out_of_sample: true
knowledge: rejected
confidence_z: -3.61
updated: 2026-12-08T22:03:49.987Z
---
# Agent A · Intraday Trend: worse than a coin flip in Asia session

**Status:** failed. Failed: later forecasts did not repeat it. Kept as a record of what did not hold.

| Field | Value |
|---|---|
| Agent | [[Agents/Agent A · Intraday Trend\|Agent A · Intraday Trend]] |
| Environment | [[Environments/Day-Trading Terminal\|Day-Trading Terminal]] (horizon: intraday) |
| Condition | [[Sessions/Asia session\|Asia session]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (2026-12-06) | right 25% of 52 (z = -3.61) |
| Evidence since (out of sample) | right 64% of 42 (z = 1.85) |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Days/2026-12-06|2026-12-06]]

## Reuse
Used in 19 weighted forecasts; the agent was right in 84% of them (too few to judge).
