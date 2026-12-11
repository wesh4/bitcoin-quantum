---
tags: [finding, hypothesis, day, regime]
status: hypothesis
agent: "Agent H · Macro Intelligence"
environment: day
horizon: intraday
condition: "Random-walk · Low vol"
formed: 2026-12-08
tested_out_of_sample: false
knowledge: unverified
confidence_z: 2.69
updated: 2026-12-11T17:59:23.456Z
---
# Agent H · Macro Intelligence: better than a coin flip in Random-walk · Low vol

**Status:** hypothesis. Waiting for evidence: 0 of 30 later forecasts so far.

| Field | Value |
|---|---|
| Agent | [[Agents/Agent H · Macro Intelligence\|Agent H · Macro Intelligence]] |
| Environment | [[Environments/Day-Trading Terminal\|Day-Trading Terminal]] (horizon: intraday) |
| Condition | [[Regimes/Random-walk, Low vol\|Random-walk, Low vol]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (2026-12-08) | right 74% of 31 (z = 2.69) |
| Evidence since (out of sample) | right — of 0 |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Days/2026-12-08|2026-12-08]]

## Related research
Closest notes by content (keyword similarity 0.13); review before acting:
- [[wiki/Environments and Agents|Environments and Agents]]
