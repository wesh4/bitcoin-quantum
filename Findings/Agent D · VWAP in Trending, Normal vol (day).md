---
tags: [finding, hypothesis, day, regime]
status: hypothesis
agent: "Agent D · VWAP"
environment: day
horizon: intraday
condition: "Trending · Normal vol"
formed: 2026-12-05
tested_out_of_sample: true
knowledge: unverified
confidence_z: -2.06
updated: 2026-12-11T04:48:27.974Z
---
# Agent D · VWAP: worse than a coin flip in Trending · Normal vol

**Status:** hypothesis. Waiting for evidence: 1 of 30 later forecasts so far.

| Field | Value |
|---|---|
| Agent | [[Agents/Agent D · VWAP\|Agent D · VWAP]] |
| Environment | [[Environments/Day-Trading Terminal\|Day-Trading Terminal]] (horizon: intraday) |
| Condition | [[Regimes/Trending, Normal vol\|Trending, Normal vol]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (2026-12-05) | right 35% of 46 (z = -2.06) |
| Evidence since (out of sample) | right 100% of 1 (z = 1.00) |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Days/2026-12-05|2026-12-05]]
