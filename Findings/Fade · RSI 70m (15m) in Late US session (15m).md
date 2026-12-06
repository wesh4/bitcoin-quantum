---
tags: [finding, hypothesis, 15m, session]
status: hypothesis
agent: "Fade · RSI 70m (15m)"
environment: 15m
horizon: 15 minutes
condition: "Late US session"
formed: Engine Tournament (historical, Sep–Dec 2026)
tested_out_of_sample: true
knowledge: unverified
confidence_z: 2.21
updated: 2026-12-06T22:01:31.219Z
---
# Fade · RSI 70m (15m): better than a coin flip in Late US session

**Status:** hypothesis. Waiting for evidence: 3 of 30 later forecasts so far.

| Field | Value |
|---|---|
| Agent | [[Agents/Fade · RSI 70m (15m)\|Fade · RSI 70m (15m)]] |
| Environment | [[Environments/15-Minute Market\|15-Minute Market]] (horizon: 15 minutes) |
| Condition | [[Sessions/Late US session\|Late US session]] |
| Research question | Does this agent point the right way more (or less) often than 50% in this condition? |
| Data source | Bitcoin Quantum forecast ledger: Crypto.com prices, forecasts resolved UP or DOWN |
| Method | Hit rate of the agent's side (reading ≥ 0.10). Formed when the running record reached 30+ forecasts and 2+ standard errors from 50%; tested only on forecasts from later days (walk-forward, no look-ahead). |
| Evidence when formed (Engine Tournament (historical, Sep–Dec 2026)) | right 55% of 556 (z = 2.21) |
| Evidence since (out of sample) | right 67% of 3 (z = 0.58) |
| Confirmation rule | 30+ later forecasts, 2+ standard errors the same way |

See also: [[Bitcoin Quantum]] · [[Engine Tournament 2026-12-05]]

## Reuse
Used in 2 weighted forecasts; the agent was right in 100% of them (too few to judge).
