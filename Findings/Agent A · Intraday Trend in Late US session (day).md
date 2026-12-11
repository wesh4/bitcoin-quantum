---
tags: [finding, confirmed, day, session]
status: confirmed
agent: "Agent A · Intraday Trend"
environment: day
horizon: intraday
condition: "Late US session"
formed: 2026-12-06
tested_out_of_sample: true
knowledge: verified
confidence_z: -2.47
updated: 2026-12-11T17:59:23.456Z
---
# Agent A · Intraday Trend: worse than a coin flip in Late US session

**Status:** confirmed. Confirmed on later forecasts that were not used to form it.

| Field | Value |
|---|---|
| Agent | [[Agents/Agent A · Intraday Trend\|Agent A · Intraday Trend]] |
| Environment | [[Environments/Day-Trading Terminal\|Day-Trading Terminal]] (horizon: intraday) |
| Condition | [[Sessions/Late US session\|Late US session]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (2026-12-06) | right 30% of 37 (z = -2.47) |
| Evidence since (out of sample) | right 29% of 31 (z = -2.33) |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Days/2026-12-06|2026-12-06]]

## Related research
Closest notes by content (keyword similarity 0.14); review before acting:
- [[wiki/Environments and Agents|Environments and Agents]]

## Reuse
Used in 7 weighted forecasts; the agent was right in 43% of them (too few to judge).
