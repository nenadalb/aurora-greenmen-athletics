# Aurora Greenmen Athletics

React/Vite fan app for Aurora City Schools athletics: schedules, results, rosters, staff, directions and stream links for 20 sports.

All files live at the top level of the repository (no folders except `.github/workflows`).

- `site.yml` (in `.github/workflows/`) refreshes the data every 2 hours, saves it to `data.json`, rebuilds and republishes the site.
- `refresh-data.mjs` reads DragonFly (primary), MaxPreps, OhioVarsity and, for football, JoeEitel.com's weekly scoreboards; `season.mjs` holds the school-year filter, the source parsers and the merge logic. Only the current school year (Aug 1 – Jul 31) is published; pages that show a prior season are rejected. A game confirmed by several sources is marked, and score disagreements are flagged. Missing information is labeled as missing, never invented. If a source fails, previous data is kept.
- The Aurora logo is only the supplied `greenmen-logo.png`.

Local use: `npm install`, then `npm run dev`. Always confirm times and cancellations with Aurora City Schools / DragonFly.

Meet-based sports (cross country, track, wrestling, swimming, golf) publish meet placings rather than game scores, so each sport page links to the recommended result sites (MileSplit, Athletic.net, Trackwrestling, Baum's Page, SwimCloud, iWanamaker, OHSAA) instead of scraping them.
