---
tags: [finding, hypothesis, day, regime]
status: hypothesis
agent: "Agent A · Intraday Trend"
environment: day
horizon: intraday
condition: "Random-walk · Low vol"
formed: 2026-12-07
tested_out_of_sample: true
knowledge: unverified
confidence_z: 2.19
updated: 2026-12-11T17:59:23.456Z
---
# Agent A · Intraday Trend: better than a coin flip in Random-walk · Low vol

**Status:** hypothesis. Waiting for evidence: 5 of 30 later forecasts so far.

| Field | Value |
|---|---|
| Agent | [[Agents/Agent A · Intraday Trend\|Agent A · Intraday Trend]] |
| Environment | [[Environments/Day-Trading Terminal\|Day-Trading Terminal]] (horizon: intraday) |
| Condition | [[Regimes/Random-walk, Low vol\|Random-walk, Low vol]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (2026-12-07) | right 70% of 30 (z = 2.19) |
| Evidence since (out of sample) | right 20% of 5 (z = -1.34) |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Days/2026-12-07|2026-12-07]]
