# Agent Memory

Code: `memory.js`. Tests: `tests/memory.test.js`.

- Every directional agent is scored on each resolved forecast: did it lean the right way? Scores are split by
  market regime and by trading session.
- Records are saved as daily summaries (`memory/day-*`), so memory outlasts the 14 days of ledger loaded at start.
- **Trust:** ×0.5 to ×1.5. It weights how much an agent counts in agreement and confidence, never the model's
  direction. It only moves after 30 scored forecasts and a hit rate at least 3 standard errors from 50%.
- Every forecast also stores `cf0`, its confidence without memory, so the effect can be measured.
- Memory can be switched off or erased in Settings.
- **Known limitation:** regime and session are scored separately, so a strong effect in one shows up weakly in the other.

## Into this vault
The app writes its memory as linked notes (`memory/vault`, refreshed every 10 minutes): one per agent, regime,
session and environment, plus a journal note per day (`Days/YYYY-MM-DD`) that links every agent that took a side that
day, how often it was right, and the regimes and sessions it traded in. Agent notes link back to their last 7 days, and
the hub links the last 14 days and [[Home]]. A daily scheduled task (22:13 UTC) exports them with `tools/sync_vault.py` and pushes them to the `main` branch,
into `Agents/`, `Regimes/`, `Sessions/`, `Environments/`, `Days/`, `Findings/`, `Performance/`, `Reviews/` and [[Bitcoin Quantum]]. Obsidian Git then pulls them
onto the owner's devices.

Related: [[Environments and Agents]], [[Quantum City]] (trust bars on the Agent Operations Center).
