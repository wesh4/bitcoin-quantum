---
tags: [finding, hypothesis, 5m, session]
status: hypothesis
agent: "Microstructure agent"
environment: 5m
horizon: 5 minutes
condition: "Late US session"
formed: 2026-12-06
tested_out_of_sample: false
knowledge: unverified
confidence_z: -2.02
updated: 2026-12-06T23:26:31.210Z
---
# Microstructure agent: worse than a coin flip in Late US session

**Status:** hypothesis. Waiting for evidence: 0 of 30 later forecasts so far.

| Field | Value |
|---|---|
| Agent | [[Agents/Microstructure agent\|Microstructure agent]] |
| Environment | [[Environments/5-Minute Market\|5-Minute Market]] (horizon: 5 minutes) |
| Condition | [[Sessions/Late US session\|Late US session]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (2026-12-06) | right 36% of 55 (z = -2.02) |
| Evidence since (out of sample) | right — of 0 |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Days/2026-12-06|2026-12-06]]

## Related research
Closest notes by content (keyword similarity 0.16); review before acting:
- [[wiki/Environments and Agents|Environments and Agents]]

## Reuse
Used in 8 weighted forecasts; the agent was right in 50% of them (too few to judge).
