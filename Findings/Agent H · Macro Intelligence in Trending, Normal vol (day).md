---
tags: [finding, hypothesis, day, regime]
status: hypothesis
agent: "Agent H · Macro Intelligence"
environment: day
horizon: intraday
condition: "Trending · Normal vol"
formed: 2026-12-06
tested_out_of_sample: false
knowledge: unverified
confidence_z: -2.47
updated: 2026-12-11T17:59:23.456Z
---
# Agent H · Macro Intelligence: worse than a coin flip in Trending · Normal vol

**Status:** hypothesis. Waiting for evidence: 0 of 30 later forecasts so far.

| Field | Value |
|---|---|
| Agent | [[Agents/Agent H · Macro Intelligence\|Agent H · Macro Intelligence]] |
| Environment | [[Environments/Day-Trading Terminal\|Day-Trading Terminal]] (horizon: intraday) |
| Condition | [[Regimes/Trending, Normal vol\|Trending, Normal vol]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (2026-12-06) | right 28% of 32 (z = -2.47) |
| Evidence since (out of sample) | right — of 0 |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Days/2026-12-06|2026-12-06]]

## Related research
Closest notes by content (keyword similarity 0.14); review before acting:
- [[wiki/Environments and Agents|Environments and Agents]]
