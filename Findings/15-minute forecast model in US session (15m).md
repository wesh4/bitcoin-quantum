---
tags: [finding, hypothesis, 15m, session]
status: hypothesis
agent: "15-minute forecast model"
environment: 15m
horizon: 15 minutes
condition: "US session"
formed: 2026-12-09
tested_out_of_sample: true
knowledge: unverified
confidence_z: -2.12
updated: 2026-12-11T17:59:23.456Z
---
# 15-minute forecast model: worse than a coin flip in US session

**Status:** hypothesis. Waiting for evidence: 3 of 30 later forecasts so far.

| Field | Value |
|---|---|
| Agent | [[Agents/15-minute forecast model\|15-minute forecast model]] |
| Environment | [[Environments/15-Minute Market\|15-Minute Market]] (horizon: 15 minutes) |
| Condition | [[Sessions/US session\|US session]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (2026-12-09) | right 31% of 32 (z = -2.12) |
| Evidence since (out of sample) | right 67% of 3 (z = 0.58) |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Days/2026-12-09|2026-12-09]]

## Related research
Closest notes by content (keyword similarity 0.24, 0.14); review before acting:
- [[wiki/Environments and Agents|Environments and Agents]]
- [[wiki/Agent Memory|Agent Memory]]
