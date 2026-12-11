---
tags: [finding, hypothesis, day, regime]
status: hypothesis
agent: "Agent B · Momentum"
environment: day
horizon: intraday
condition: "Trending · Low vol"
formed: 2026-12-06
tested_out_of_sample: true
knowledge: unverified
confidence_z: -3.33
updated: 2026-12-11T17:59:23.456Z
---
# Agent B · Momentum: worse than a coin flip in Trending · Low vol

**Status:** hypothesis. Waiting for evidence: 11 of 30 later forecasts so far.

| Field | Value |
|---|---|
| Agent | [[Agents/Agent B · Momentum\|Agent B · Momentum]] |
| Environment | [[Environments/Day-Trading Terminal\|Day-Trading Terminal]] (horizon: intraday) |
| Condition | [[Regimes/Trending, Low vol\|Trending, Low vol]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (2026-12-06) | right 22% of 36 (z = -3.33) |
| Evidence since (out of sample) | right 55% of 11 (z = 0.30) |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Days/2026-12-06|2026-12-06]]

## Related research
Closest notes by content (keyword similarity 0.15, 0.13); review before acting:
- [[wiki/Environments and Agents|Environments and Agents]]
- [[output/Price-Action Search 2026-12-07|Price-Action Search 2026-12-07]]
