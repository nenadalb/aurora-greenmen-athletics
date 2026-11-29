# Aurora Greenmen Athletics

React/Vite fan app for Aurora City Schools athletics: schedules, results, rosters, staff, directions and stream links for 20 sports.

All files live at the top level of the repository (no folders except `.github/workflows`).

- `site.yml` (in `.github/workflows/`) refreshes the data every 2 hours, saves it to `data.json`, rebuilds and republishes the site.
- `refresh-data.mjs` reads DragonFly (primary) and MaxPreps (supplemental). Missing information is labeled as missing, never invented. If a source fails, previous data is kept.
- The Aurora logo is only the supplied `greenmen-logo.png`.

Local use: `npm install`, then `npm run dev`. Always confirm times and cancellations with Aurora City Schools / DragonFly.
