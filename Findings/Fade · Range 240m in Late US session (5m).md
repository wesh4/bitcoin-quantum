---
tags: [finding, hypothesis, 5m, session]
status: hypothesis
agent: "Fade · Range 240m"
environment: 5m
horizon: 5 minutes
condition: "Late US session"
formed: Engine Tournament (historical, Sep–Dec 2026)
tested_out_of_sample: true
knowledge: unverified
confidence_z: 2.65
updated: 2026-12-09T15:46:18.756Z
---
# Fade · Range 240m: better than a coin flip in Late US session

**Status:** hypothesis. Waiting for evidence: 10 of 30 later forecasts so far.

| Field | Value |
|---|---|
| Agent | [[Agents/Fade · Range 240m\|Fade · Range 240m]] |
| Environment | [[Environments/5-Minute Market\|5-Minute Market]] (horizon: 5 minutes) |
| Condition | [[Sessions/Late US session\|Late US session]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (Engine Tournament (historical, Sep–Dec 2026)) | right 55% of 639 (z = 2.65) |
| Evidence since (out of sample) | right 70% of 10 (z = 1.26) |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Engine Tournament 2026-12-05]]

## Related research
Closest notes by content (keyword similarity 0.19, 0.17); review before acting:
- [[wiki/Environments and Agents|Environments and Agents]]
- [[output/Engine Tournament 2026-12-05|Engine Tournament 2026-12-05]]

## Reuse
Used in 7 weighted forecasts; the agent was right in 57% of them (too few to judge).
