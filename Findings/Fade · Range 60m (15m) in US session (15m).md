---
tags: [finding, hypothesis, 15m, session]
status: hypothesis
agent: "Fade · Range 60m (15m)"
environment: 15m
horizon: 15 minutes
condition: "US session"
formed: Engine Tournament (historical, Sep–Dec 2026)
tested_out_of_sample: true
knowledge: unverified
confidence_z: 2.26
updated: 2026-12-08T22:03:49.987Z
---
# Fade · Range 60m (15m): better than a coin flip in US session

**Status:** hypothesis. Waiting for evidence: 13 of 30 later forecasts so far.

| Field | Value |
|---|---|
| Agent | [[Agents/Fade · Range 60m (15m)\|Fade · Range 60m (15m)]] |
| Environment | [[Environments/15-Minute Market\|15-Minute Market]] (horizon: 15 minutes) |
| Condition | [[Sessions/US session\|US session]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (Engine Tournament (historical, Sep–Dec 2026)) | right 53% of 1386 (z = 2.26) |
| Evidence since (out of sample) | right 38% of 13 (z = -0.83) |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Engine Tournament 2026-12-05]]

## Related research
Closest notes by content (keyword similarity 0.25, 0.20, 0.12); review before acting:
- [[output/Engine Tournament 2026-12-05|Engine Tournament 2026-12-05]]
- [[wiki/Environments and Agents|Environments and Agents]]
- [[wiki/Log|Log]]

## Reuse
Used in 7 weighted forecasts; the agent was right in 43% of them (too few to judge).
