# Aurora Greenmen Athletics

A responsive React/Vite application for Aurora City Schools athletics. The Aurora identity mark in `public/greenmen-logo.png` is the exact user-supplied image (SHA-256: `662526637b2bbb7c79f069067a95b52f8c43a5f2b48dec636615e236af4e34aa`). No generic or generated school/mascot art is used.

## Sports covered

Baseball; Boys Basketball; Girls Basketball; Cross Country; Football; Boys Golf; Girls Golf; Gymnastics; Ice Hockey; Boys Lacrosse; Girls Lacrosse; Boys Soccer; Girls Soccer; Softball; Swimming and Diving; Boys Tennis; Girls Tennis; Track and Field; Volleyball; Wrestling.

## App features

- Individual team selection and Schedule, Results, Rosters, Staff, and Venues & Streams views.
- Event source links and Google Maps search directions where a venue is published.
- Stream/replay links when the source page exposes a matching event link.
- Source freshness and per-sport data coverage indicators.
- Optional browser notifications for event status changes detected during refresh checks. Browser notifications require permission and the app open in that browser; this is not a background push-notification service.
- Search, responsive mobile layout, and manual refresh.
- GitHub Actions scheduled data collection every two hours, followed by an automatic redeploy.

## Source hierarchy and logos

1. DragonFly Athletics / Aurora City Schools is the primary athletics source.
2. MaxPreps is supplemental for schedules/results, rosters, staff, and watch links where a matching public team page exposes records.
3. Aurora All Sports Boosters provides the official sport directory and links.
4. GoFan and the Ohio Scholastic Soccer Coaches Association are linked as additional event/sport sources.

Aurora's displayed logo is only the user's exact supplied file. Opponent logos are optional: the refresh script only stores a logo if it finds a matching image in the event context on a trusted source page and can associate its alt text with the opponent. If it cannot verify the match, the app displays no opponent logo. Do not add a logo by guessing, searching generic image results, or using a similarly named school.

## How automatic updates work

1. Every two hours the `site.yml` workflow runs `scripts/refresh-data.mjs`, which reads DragonFly (primary) and MaxPreps (supplemental) in a headless browser.
2. The script writes `public/data/data.json` and commits it. Completed games are kept even if a source later drops them, and event IDs are stable so alerts work.
3. The same workflow then rebuilds and redeploys the site.
4. Open browsers re-read the data every 15 minutes and whenever the tab regains focus. The header shows how fresh the data is and warns if it is over 12 hours old.
5. If a source is unreachable or changes layout, the previous data is kept (nothing is blanked out) and the failure is recorded under `health` in `data.json` and in the Actions log.

## Data accuracy and limitations

The package starts with the prior verified data snapshot: 30 event records (10 football, 20 ice hockey), two football staff entries, and no verified roster records. It does **not** claim that all 20 current schedules, rosters, or coaching staffs are already populated. The refresh workflow attempts to retrieve each sport's DragonFly page and supplemental MaxPreps schedule, roster, and staff pages. These sites are dynamically rendered and may limit automated access or change their page markup. If a source does not expose a reliable record, the app labels it unavailable instead of inventing an event, result, player, coach, stream, venue, or logo.

The refresh parser is a best-effort public-page reader, not an official API integration. After the first GitHub refresh, inspect `data/data.json`, `data/source-snapshot.json`, and the Actions log. If a provider changes its page layout, adjust `scripts/refresh-data.mjs` and rerun the workflow. Always confirm cancellations and last-minute changes with Aurora/DragonFly.

## Run locally

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev            # open the URL Vite prints (normally http://localhost:5173/aurora-greenmen-athletics/)
```

Run the data refresh locally (optional):

```bash
npm run setup:browser  # one-time Playwright Chromium download
npm run refresh
```

Production build: `npm run build` (output in `dist/`).

## Publish to GitHub Pages

1. Create a **public** repository named `aurora-greenmen-athletics`.
2. Upload everything in this folder to the repository (use **Add file → Upload files**).
3. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
4. **Add file → Create new file**, name it `.github/workflows/site.yml`, paste in the contents of `PASTE-THIS-WORKFLOW.txt` (included next to this folder in the ZIP), and commit.
5. Open the **Actions** tab. The workflow starts by itself; a green check means the site is live at `https://YOUR-GITHUB-USERNAME.github.io/aurora-greenmen-athletics/`.

That one workflow refreshes the data every two hours, saves it, rebuilds the site and republishes it. If you use a different repository name, update `base` in `vite.config.js` and the favicon path in `index.html`.

## Project structure

```text
.github/workflows/site.yml           refresh data every 2 hours, then build + deploy (you create this file)
public/data/data.json                data the app loads (shipped with the site)
public/greenmen-logo.png
data/source-snapshot.json            raw scrape text for debugging (created by refresh, not deployed)
scripts/refresh-data.mjs
src/main.jsx, src/App.jsx
src/components/                      Hero, EventCard, RosterPanels / StaffPanels / VenuePanels
src/lib/                             constants, helpers, notifications
src/style.css
```
