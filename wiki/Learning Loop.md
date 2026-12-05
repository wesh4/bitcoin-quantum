# Learning Loop

How Bitcoin Quantum learns, and how the Obsidian brain connects back to the bot. Related: [[Agent Memory]], [[Home]].

## The cycle
1. **Retrieve:** before an agent's reading is weighed, it looks up its own findings for the current regime and
   session (`BQ.Mem.consult`). Failed findings are skipped. Each lookup is recorded and shown in [[Quantum City]].
2. **Analyze:** the agents and models run as before.
3. **Forecast:** each forecast is fixed when issued, with every agent's reading.
4. **Compare:** when the window closes, each agent that took a side is scored right or wrong.
5. **Find:** a record becomes a **hypothesis** once it has 30+ forecasts and is 2+ standard errors from 50%.
6. **Test:** only forecasts from later days judge it (walk-forward, no look-ahead).
   - **Confirmed:** later data leans the same way by 2+ standard errors.
   - **Failed:** later data doesn't repeat it. It is kept as a mistake/lesson.
   - **Still a hypothesis:** not enough later data yet.
7. **Record:** findings, performance, daily research and weekly reviews are written as linked notes.
8. **Reuse:** confirmed and pending findings are what agents retrieve next time.

One forecast can never create or settle a finding.

## Vault ↔ bot
- **Bot → vault:** the app saves its notes to its database every 10 minutes. The daily sync writes them into this vault.
- **Vault → bot:** the daily sync also indexes `wiki/`, `raw/` and `output/` (`tools/vault_index.py`) into the
  database (`kb/vault`). The app searches them in Quantum City → Knowledge search, alongside its own live notes.
- **Prose vs findings:** your prose notes don't change agent maths. They are searchable knowledge for you and for
  Claude, who reads them to propose upgrades. Only tested findings feed back into the agents.

## Note types
| Kind | Where | Status |
|---|---|---|
| Raw observations | `raw/`, `Days/` | unverified / observation |
| Hypotheses | `Findings/` | hypothesis |
| Confirmed findings | `Findings/` | confirmed |
| Failed hypotheses | `Findings/` | failed (kept) |
| Model performance | `Performance/` | Brier, log loss, calibration, by regime, by day |
| Summaries | `Reviews/`, `Days/` | weekly review, daily research |

## In the app: What Obsidian Is Learning
The app's **What Obsidian Is Learning** page (`brain.js`, sidebar under Intelligence) shows:
- **What it learned** in the last hour, 24 hours or 7 days: resolved forecasts, model skill against the no-edge baseline,
  the best and weakest agents (with "too few calls" under 30), conditions seen, findings formed or judged, finding
  lookups and changed notes. Every line is counted from the ledger, `Mem.kbLog` and the notes; nothing is generated.
- **The brain** as a 3D station: every note is a light on the hull, every link a beam over it, the hub note the red core.
  Drag to turn, scroll to zoom, tap a light to read the note and jump along its links. Pulses run along links when an
  agent looks up a finding or a forecast resolves.

## Not built yet
- **Agent-vs-agent disagreement notes:** the ledger keeps each forecast's readings, but pairwise disagreement isn't analysed yet.
- **Experiments notes:** proposals with isolated test results.
- **Semantic search:** it would need a new dependency. Search is keyword plus filters and links.
