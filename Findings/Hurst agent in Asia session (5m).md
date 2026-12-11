---
tags: [finding, hypothesis, 5m, session]
status: hypothesis
agent: "Hurst agent"
environment: 5m
horizon: 5 minutes
condition: "Asia session"
formed: 2026-12-10
tested_out_of_sample: false
knowledge: unverified
confidence_z: 2.04
updated: 2026-12-11T04:48:27.974Z
---
# Hurst agent: better than a coin flip in Asia session

**Status:** hypothesis. Waiting for evidence: 0 of 30 later forecasts so far.

| Field | Value |
|---|---|
| Agent | [[Agents/Hurst agent\|Hurst agent]] |
| Environment | [[Environments/5-Minute Market\|5-Minute Market]] (horizon: 5 minutes) |
| Condition | [[Sessions/Asia session\|Asia session]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (2026-12-10) | right 61% of 87 (z = 2.04) |
| Evidence since (out of sample) | right — of 0 |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Days/2026-12-10|2026-12-10]]
