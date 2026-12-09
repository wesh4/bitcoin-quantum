# Look and Feel

**Name:** Lodestar (owner choice, Dec 8; the star you steer by). Shown on the login, top bar and browser tab. Internal names are unchanged: the repository, the `BQ` code namespace, database keys and the hub note `Bitcoin Quantum.md`.

**Logo:** a tall candle (the stem) and a short candle (the foot) form an L, made of light, with the login screen's beams converging behind it (`img/logo.svg`; `img/logo-icon.svg` is the small version without beams for the top bar and browser tab). The name is written L✦DESTAR, the star standing in for the O.

How the bot looks, and why. Set by the owner on 2026-12-08 after comparing mockups in the design canvas "Bitcoin Quantum: five looks".

## The ember theme
- Taken from the login screen: near-black ground, light beams in ember red → orange → amber → peach, a white-hot centre.
- Panels are soft glass with a warm hairline border and rounded corners; titles are light weight with a warm glow.
- Chosen options are pills lit with the ember gradient. Up is teal (`#8fe3ea`), down is coral (`#ff8a7a`), so the two never blur into the warm accents.
- Lives in `ember.css`, loaded last. It is styling only: no feature was added or removed by it.
- The [[Pro Chart]] keeps its own chart base, colours and every indicator (owner instruction: "don't change anything" on the chart). Only the page around it changed.

## Navigation
- No sidebar (owner, Dec 8). On desktop the top bar carries the spaced BITCOIN QUANTUM title and tabs for Menu, Desk, 5m, 15m, Day, Chart and Brain; **All sections** opens the full-screen index with every page. The 24-hour stats sit in a slim second row.
- On phones the bottom tab bar and its More sheet are unchanged.

## Bitcoin Desk hero
The Overview page opens with the owner-approved hero: the live price inside a ring that fills as the UTC day passes, the last 6 hours of price drawn through it, the 5-minute call, the 15-minute and day calls, the Polymarket 5-minute line, Spike Guard, the best agents right now (highest hit rate among agents with 10+ scored calls in 24 hours) and buy/sell pressure (taker buy vs sell volume in the last 5 one-minute bars). Everything below it on the page is unchanged.

## The brain as a solar system
"What Obsidian Is Learning" has a Solar system / Note map switch (solar by default; the note map is the old 3D view, unchanged).
- The centre is the hub note. Each planet is a folder: Agents, Findings, Regimes, Sessions, Days, Markets (Environments), Scoreboards (Performance), Reviews, and the market journal.
- Agents with scored calls in the chosen period orbit the Agents planet as moons (all-time records if none in the period). A moon's ring turns teal or coral once its agent is clearly better or worse than a coin flip.
- Sparks in the Findings rings are findings formed or judged in the period. Pulses from the centre run to folders whose notes changed in the last hour.
- Tap a planet (or its button) to fly in; + / − or pinch to zoom; drag to look around. The panel shows what the folder is, live counts, and its latest notes (tap one to read it).
- Planet pictures are rendered by `tools/render_planets.py` (procedural surfaces lit from the centre) and stored in `img/planets/`. Code: `solar.js`.

See also: [[Architecture]] · [[Learning Loop]] · [[Log]]

## Phone bottom bar
Same look as the desktop top tabs: a floating glass pill bar with text tabs (Menu, Asset, Chart, 5m, 15m, More); the open page is lit in ember. It stays at the bottom on phones (owner choice, Dec 9).
