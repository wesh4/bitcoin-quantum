# Log

Newest first. One line per change.

- 2026-12-07: Predictor Search (`tools/predictor_search.py`): ~200k systems, holdout = the Sep 2025 → Dec 2026 crash. After fees nothing works. As direction calls, short-term mean reversion holds (15m about 54%, top-confidence model about 57%). Trend filters cut all four crashes. Agents proposed, not added. See [[output/Predictor Search 2026-12-07]].
- 2026-12-06: Fix: the live Crypto.com feed gives only ~49 one-hour and four-hour candles, so the Chart Trader (needs 201) never scored. Price Paths and the Chart Trader now add 400 candles of Twelve Data history (refreshed every 30 min). The test mock now matches the 49-candle limit.
- 2026-12-06: Price Paths page (`paths.js`): 48h fan from 1,000 bootstrapped paths. 5-year check: 50% band right (53%), 90% band a little narrow (85–87%). See [[output/Price Paths 2026-12-06]].
- 2026-12-06: AI Chart Trader page (`trader.js`): 4h checklist score, paper desk, 5-year backtest. 887 trades at 70+, +0.010R each, t 0.29: no proven edge. Higher scores did not do better. See [[output/AI Chart Trader 2026-12-06]].
- 2026-12-06: Smart Money page (`smc.js`): port of joshyattridge/smart-money-concepts (MIT), matching the Python library output on a fixed sample; chart with order blocks, fair value gaps, liquidity, BOS/CHoCH and sweeps; signal log; new 15m signals in the activity feed. Not yet tested as a predictor.
- 2026-12-06: Strategy Lab run 2 (owner's point about the market backdrop): added 7d/30d trend and distance below the 30-day high, re-ran on five years of data incl. the 2022 bear market. 9,600 ideas, 44 kept, 0 survived a fresh 15-month holdout, but losses shrank to about −4/−28 bp a trade. See [[Strategy Lab 2026-12-06]].
- 2026-12-06: Order Flow page (`flow.js`): liquidity heatmap from the live Crypto.com book with trade bubbles, per-minute delta and cumulative delta, open interest, walls and a wall log (pulled vs traded through, also in the activity feed). Design after flowsurface, re-implemented (GPL). Test: `tests/flow.test.js`.
- 2026-12-06: Strategy Lab (`tools/strategy_lab.py`, RD-Agent-style loop, freqtrade-style accounting): 9,000 strategies after 6 bp fees; 36 kept on validation, 0 survived the holdout. The fade engines' 53% hit rate makes ~0 bp a trade before costs. Shown on the Engine Tournament page. See [[Strategy Lab 2026-12-06]].
- 2026-12-05: Owner-requested features inspired by a site he liked (own design, nothing copied): starfield theme with glass panels; Session Replay (hidden past BTC session, 78 five-minute bars, paper ticket with stops/targets and 2× margin, scored against holding); Bitcoin vs Markets (BTC vs SPY/QQQ/GLD/UUP/TLT indexed to 100, replay scrubber, returns, 90-day correlation).
- 2026-12-05: Prediction Markets page: Polymarket US Bitcoin 5m/15m lines from the `Blinko line` connector (owner approved; Blinko-line-2 stays unused). Crowd odds at the open vs the bot's opening call, scored on the official result; heat map of recent windows. See [[Data Sources]].
- 2026-12-05: Owner approved the tournament winners: four fade agents added (fr5, fg5 in 5m; fr15, fg15 in 15m), their tournament record seeded into memory (`memory/seed`, historical, judged by later live days), and an Engine Tournament page added. See [[Engine Tournament 2026-12-05]].
- 2026-12-05: Engine Tournament (`tools/tournament.py`): 78 candle engines per horizon on 6 months of Binance 1-minute BTC, train/validation/holdout. Fading recent moves at 5m and 15m held up on the holdout (52–54%); nothing reliable at 1h/4h. Report: `output/Engine Tournament 2026-12-05.md`.
- 2026-12-05: Trust now falls back to each agent's overall record (2.5 SE, ~25 records) when no regime or session record qualifies (3 SE, ~300 records). The owner chose this over lowering the 30-call minimum, which alone would have changed nothing. See [[Agent Memory]].
- 2026-12-05: Smart Connections links reach the bot: `vault_index.py` reads the plugin's newer binary vector files and falls back to `smart-connections.json` (saved on `main`, 57 notes), because the cloud sync can't see the iMac's `.smart-env`. Imported into `kb/vault`.
- 2026-12-05: Learning loop built ([[Learning Loop]]). Findings are tested walk-forward; the vault is imported back into the bot (`kb/vault`, `kb.js`) with search. Added the Knowledge Center in [[Quantum City]], plus `Performance/` and `Reviews/` notes. The sync writes only the app's own folders and validates Markdown. Sync stays daily: the hourly version could not push.
- 2026-12-05: Vault opened in Obsidian on the iMac (folder `brain`, synced with Obsidian Git). Added [[How to Use This Brain]].

- 2026-12-05: Brain set up. Added `CLAUDE.md` (read-the-wiki rule + Karpathy guidelines) and the `raw/`, `wiki/`,
  `output/` layout. Processed raw/2026-12-05 Obsidian brain videos.md.
- 2026-12-05: [[Pro Chart]] gained the BLINKO chart, with the classic chart kept behind a toggle.
- 2026-12-05: [[Quantum City]] redesigned as a scale model, with Data Center, Agent Operations Center and dashboards.
- 2026-12-05: Backfill now matches Twelve Data prices to Crypto.com before filling ([[Data Sources]]).
- 2026-12-05: [[Agent Memory]] added, with daily sync of notes to this vault.
- 2026-12-05: The hub note links every market condition. New app page "What Obsidian Is Learning" (hour/day/week summary and a 3D brain graph); see [[Learning Loop]].
- 2026-12-05: Fixed the 5-minute engine (it crashed on read-only forecasts loaded from the database). Agent briefings, reuse tracking, the Learning Pipeline note, keyword similarity and a Smart Connections index reader added; see [[Learning Loop]].
