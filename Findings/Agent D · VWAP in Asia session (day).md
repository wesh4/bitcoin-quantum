---
tags: [finding, hypothesis, day, session]
status: hypothesis
agent: "Agent D · VWAP"
environment: day
horizon: intraday
condition: "Asia session"
formed: 2026-12-08
tested_out_of_sample: false
knowledge: unverified
confidence_z: 2.01
updated: 2026-12-08T03:24:01.603Z
---
# Agent D · VWAP: better than a coin flip in Asia session

**Status:** hypothesis. Waiting for evidence: 0 of 30 later forecasts so far.

| Field | Value |
|---|---|
| Agent | [[Agents/Agent D · VWAP\|Agent D · VWAP]] |
| Environment | [[Environments/Day-Trading Terminal\|Day-Trading Terminal]] (horizon: intraday) |
| Condition | [[Sessions/Asia session\|Asia session]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (2026-12-08) | right 61% of 80 (z = 2.01) |
| Evidence since (out of sample) | right — of 0 |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Days/2026-12-08|2026-12-08]]

## Reuse
Used in 1 weighted forecast; the agent was right in 0% of them (too few to judge).
