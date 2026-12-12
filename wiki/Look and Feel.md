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
- Opening the page flies in from further out.

### Planet crews (owner request, Dec 11)
Little astronauts live on each planet and do that folder's job (`crew.js`). They grow with the zoom: tiny specks on the whole system, readable when you fly in. What they show comes from the same live data as the panels:
- **Agents:** one crew member types at a console, another carries data cubes to a dish that beams to the nearest agent moon, while agent calls are being scored in the period. When none were, the crew sits and sleeps (z z z).
- **Findings:** an astronomer at a telescope and an explorer with a magnifier. Teal flags are confirmed findings, amber beacons are hypotheses, and drooping coral flags are failed ones (a few of each).
- **Regimes:** the windsock and the board show the latest regime. The sock is stiff in a trend, swings when the market ranges, wanders when it's random, and hangs limp when quiet. Wind streaks blow when volatility is high.
- **Sessions:** the clock tower shows UTC time. The lit lamp is the current session (Asia, EU, US, late US), and the lamplighter stands by it.
- **Days:** a calendar with today's date. There is one crate per day note (up to 9), carried in by a porter.
- **Markets:** three runners lap the planet: 5-minute (fastest), 15-minute and day. A runner walks when its market scored nothing in the period.
- **Scoreboards:** the bars are this period's hit rate per market. The crew raises a trophy when one is at 55% or better.
- **Reviews:** an inspector ticks a clipboard. Teal ticks and coral crosses float up in the proportion of right and wrong calls.
- **Market journal:** a scribe writes at a lectern, and a messenger carries pages to the mailbox (its flag is up once reads exist).
- Every crew hops when the centre's pulse reaches a folder whose notes changed in the last hour. Walking, writing and waving are decoration. Under "reduce motion" the crews stand still.

See also: [[Architecture]] · [[Learning Loop]] · [[Log]]

## Motion (owner request, Dec 11)
- **Passcode screen:**
  - The light pours in from both sides, the centre ignites, the candles rise and the name writes itself in, letter by letter.
  - Typing sends light racing to the centre, with an ember rising from the line.
  - A wrong code flashes the centre red.
  - The right one warps into the light: the name rushes toward you, the screen flashes white-hot, and the bot eases in from it.
  - At rest the candles flicker, the beams sway, the star in the O twinkles and the name's glow breathes.
- **Pages:** the old page slips out toward where you came from, and the new one slides in from where you're heading, its blocks one after another.
- **Tabs:** a lit highlight glides between the top tabs (and the phone's bottom bar).
- **Taps:** a small ember spark where you tap a button, tab or link. There is none on the charts or the passcode screen.
- **Other:** dialogs and the "All sections" sheet rise in, and opened sections unfold.
- **Performance:** once unlocked, the background light runs calmer (fewer, simpler pulses at about 18 fps, 9 fps behind the chart, city and brain pages), so the rest stays smooth.
- **Reduce motion:** everything above is skipped.
- Code: `fx.js` (scripted parts), `ember.css` (Motion block), `crew.js` (planet crews).

## Phone bottom bar
Same look as the desktop top tabs: a floating glass pill bar with text tabs (Menu, Asset, Chart, 5m, 15m, More); the open page is lit in ember. It stays at the bottom on phones (owner choice, Dec 9).
