---
tags: [performance, experiment, early-learning]
---
# Early learning (shadow test)

Started 2026-12-07 at the owner's request. Question: does letting findings nudge agent weights early (from 15 forecasts, at most ±15% to ±30% until a finding passes the normal bar) pick better moments to call than the current rule (no change until 30 forecasts and 3 standard errors)? Weights only change confidence, which decides whether a forecast becomes a call; direction comes from the model either way. Each version is graded on the same forecasts with the paper-desk rule.

| Environment | Forecasts compared | Calls: no weights | Calls: current weights | Calls: early learning | Calls that differ |
|---|---|---|---|---|---|
| [[Environments/5-Minute Market|5-Minute Market]] | 205 | 36 of 52 (69%) | 36 of 52 (69%) | 36 of 52 (69%) | 0 |
| [[Environments/15-Minute Market|15-Minute Market]] | 76 | 8 of 10 (80%) | 8 of 10 (80%) | 8 of 10 (80%) | 0 |
| [[Environments/Day-Trading Terminal|Day-Trading Terminal]] | 122 | — | — | — | 0 |

The plan: after about 300 compared forecasts, if early learning picks clearly better calls than the current weights, propose it to the owner as the main rule. If not, keep the current rule and record why. Until then this is a hypothesis.

See [[Learning Loop]] · [[Research Findings]] · [[Bitcoin Quantum|Bitcoin Quantum]]
