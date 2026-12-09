---
tags: [finding, hypothesis, 15m, session]
status: hypothesis
agent: "Liquidity Analysis Agent"
environment: 15m
horizon: 15 minutes
condition: "Asia session"
formed: 2026-12-09
tested_out_of_sample: false
knowledge: unverified
confidence_z: 2.02
updated: 2026-12-09T09:58:46.333Z
---
# Liquidity Analysis Agent: better than a coin flip in Asia session

**Status:** hypothesis. Waiting for evidence: 0 of 30 later forecasts so far.

| Field | Value |
|---|---|
| Agent | [[Agents/Liquidity Analysis Agent\|Liquidity Analysis Agent]] |
| Environment | [[Environments/15-Minute Market\|15-Minute Market]] (horizon: 15 minutes) |
| Condition | [[Sessions/Asia session\|Asia session]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (2026-12-09) | right 65% of 48 (z = 2.02) |
| Evidence since (out of sample) | right — of 0 |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Days/2026-12-09|2026-12-09]]

## Related research
Closest notes by content (keyword similarity 0.20); review before acting:
- [[wiki/Environments and Agents|Environments and Agents]]
