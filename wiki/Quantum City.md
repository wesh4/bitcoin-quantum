# Quantum City

Code: `city.js`, plus the department dashboards in `ui.js`.

- An isometric scale-model city on a 4×3 grid, drawn with Canvas 2D and no libraries.
- Departments include Central Command, the environments, the Data Center and the Agent Operations Center.
- The characters are the real agents from [[Environments and Agents]]. They move only on real `BQ.Bus` events:
  forecasts, checkpoints, resolutions, retraining, memory lessons, signals, errors, feed, backfill and storage.
- The sun follows the real UTC hour. At night, windows glow in proportion to each department's activity.
- Agents and buildings are clickable and open dashboards. On phones these open as a bottom sheet.
- Trust bars on the ops roof come from [[Agent Memory]].
