---
tags: [finding, hypothesis, 5m, session]
status: hypothesis
agent: "Fade · RSI 70m"
environment: 5m
horizon: 5 minutes
condition: "Late US session"
formed: Engine Tournament (historical, Sep–Dec 2026)
tested_out_of_sample: true
knowledge: unverified
confidence_z: 2.16
updated: 2026-12-08T22:03:49.987Z
---
# Fade · RSI 70m: better than a coin flip in Late US session

**Status:** hypothesis. Needs more evidence: later forecasts lean the same way, but not clearly enough yet.

| Field | Value |
|---|---|
| Agent | [[Agents/Fade · RSI 70m\|Fade · RSI 70m]] |
| Environment | [[Environments/5-Minute Market\|5-Minute Market]] (horizon: 5 minutes) |
| Condition | [[Sessions/Late US session\|Late US session]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (Engine Tournament (historical, Sep–Dec 2026)) | right 53% of 1697 (z = 2.16) |
| Evidence since (out of sample) | right 64% of 36 (z = 1.67) |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Engine Tournament 2026-12-05]]

## Related research
Closest notes by content (keyword similarity 0.19, 0.16); review before acting:
- [[wiki/Environments and Agents|Environments and Agents]]
- [[output/Engine Tournament 2026-12-05|Engine Tournament 2026-12-05]]

## Reuse
Used in 29 weighted forecasts; the agent was right in 59% of them (too few to judge).
