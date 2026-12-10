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
- **Autopilot:** every hour a research run writes `Research/` notes (patterns, agent clinic, market pulse, strategies, log); see [[Autopilot]]. `Research/` is indexed into `kb/vault` too.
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

## Agent briefings (retrieval)
At the start of every forecast window each agent is briefed from the brain (`BQ.KB.retrieve`, `kb.js`):
- **Findings to use:** its own non-failed findings for the current regime and session. These are the only knowledge that
  changes its weight (trust).
- **Past mistakes:** its failed findings.
- **Context notes:** the owner's notes (wiki, raw, output) on its topics first, then the app's findings, performance and
  reviews, then notes most similar to its own agent note. Topics come from the agent's role: volatility, liquidity,
  momentum, trend, volume, regime, validation (performance notes for validation agents), session, macro, anomaly.
- When a forecast that used a finding resolves, the agent's call is scored against it (`Mem.reuse`): "reused successfully".

## Smart Connections
The Smart Connections plugin runs only inside Obsidian on the iMac; the app can't call it. Its index (`.smart-env/`) is
read by `tools/vault_index.py` when it is in the synced folder: each note's closest notes by Smart Connections' own
embeddings are sent to the app (`kb/vault` → `sc`) and used before keyword similarity.
- The index sits at the top of the iMac vault, outside the synced `brain` folder, so the cloud sync can't read it. A saved
  copy of the neighbours, `smart-connections.json` on `main`, is used instead. Refresh it from a session that can reach the
  iMac: `python3 -I tools/vault_index.py --save-sc <brain folder>` (it finds `../.smart-env`), then commit it to `main`.
- Newer Smart Connections versions keep vectors in a binary file (`smart_sources/mf_*`, float32 rows) rather than in the
  `.ajson`; `vault_index.py` reads both. Model: TaylorAI/bge-micro-v2, 384 dimensions.
- Neighbours only change which notes an agent's briefing and Knowledge search show. They never change forecasts or trust.
Similar-but-unlinked notes are drawn as dashed lines in the app's brain graph; they are never written into notes.

## Engine Tournament
`tools/tournament.py` replays candle-based engines on months of history with a train / validation / holdout split, so an
engine's record no longer has to wait for live calls. Data: Binance's public 1-minute archives (data.binance.vision).
Results go to `output/` as proposals; nothing is promoted into the live bot without the owner's approval.
**Strategy Lab** (`tools/strategy_lab.py`) judges whole strategies by money after fees rather than hit rate; see
[[Strategy Lab 2026-12-06]]. The owner approved four fade agents (2026-12-05). The app's **Engine Tournament** page (Analytics) shows the leaderboard
(`kb/tournament`), the promoted agents' historical vs live records, and re-checks them on the app's own recorded history.

## Measuring it
`Performance/Learning Pipeline` (and the app's What Obsidian Is Learning page) shows the funnel from scored forecasts to
verified findings, where it is waiting, the records closest to a finding (knowledge gaps), retrieval counts, reuse, and
evidence-based proposals. Proposals are never applied without the owner's approval.

## Not built yet
- **Agent-vs-agent disagreement notes:** the ledger keeps each forecast's readings, but pairwise disagreement isn't analysed yet.
- **Experiments notes:** proposals with isolated test results.
- **Semantic search inside the app:** queries are keyword-based; semantic neighbours come only from Smart Connections' index once synced.

## Early learning (shadow test, started 2026-12-07)
Owner's idea: let findings start nudging agent weights before they pass the full bar, so the bot can build on them sooner. Approved as a shadow test, not a live change.
- From 15 forecasts, a record at ≥ 2 standard errors nudges the agent's weight by up to ±15%, growing to ±30% by 30 forecasts. Past the normal bar (30 forecasts, 3 SE in a condition or 2.5 SE overall) it uses the normal full range (×0.5 to ×1.5). (`multEarly`, `trustEarly` in `memory.js`.)
- Weights only change confidence, and confidence decides whether a forecast becomes a call (paper-desk rule: confidence ≥ 40 and edge ≥ the threshold). Direction always comes from the model.
- Every forecast now stores three confidences: `cf` (current weights, live), `cf0` (no weights) and `cfE` (early learning, shadow). `Mem.shadow()` grades the calls each would have made on the same forecasts.
- Results: page "What Obsidian Is Learning" → Early learning card, and the note `Performance/Early Learning` (written by the nightly sync).
- Decision rule: after about 300 compared forecasts, if early learning picks clearly better calls than the current weights, it is proposed to the owner as the main rule; otherwise the current rule stays and the reason is recorded.
- Why not simply drop the bar: with hundreds of findings, about 1 in 20 look strong at 2 SE by luck alone. Acting on those fully would chase noise; small, capped nudges keep the cost of a lucky finding low.
