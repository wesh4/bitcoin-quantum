---
tags: [finding, hypothesis, 5m, regime]
status: hypothesis
agent: "Fade · RSI 70m"
environment: 5m
horizon: 5 minutes
condition: "Random-walk · Normal vol"
formed: 2026-12-08
tested_out_of_sample: true
knowledge: unverified
confidence_z: 2.20
updated: 2026-12-11T17:59:23.456Z
---
# Fade · RSI 70m: better than a coin flip in Random-walk · Normal vol

**Status:** hypothesis. Waiting for evidence: 6 of 30 later forecasts so far.

| Field | Value |
|---|---|
| Agent | [[Agents/Fade · RSI 70m\|Fade · RSI 70m]] |
| Environment | [[Environments/5-Minute Market\|5-Minute Market]] (horizon: 5 minutes) |
| Condition | [[Regimes/Random-walk, Normal vol\|Random-walk, Normal vol]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (2026-12-08) | right 69% of 35 (z = 2.20) |
| Evidence since (out of sample) | right 50% of 6 (z = 0.00) |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Days/2026-12-08|2026-12-08]]

## Related research
Closest notes by content (keyword similarity 0.15, 0.14); review before acting:
- [[wiki/Environments and Agents|Environments and Agents]]
- [[output/Engine Tournament 2026-12-05|Engine Tournament 2026-12-05]]

## Reuse
Used in 6 weighted forecasts; the agent was right in 50% of them (too few to judge).
