import logo from './greenmen-logo.png';

export const DRAGONFLY_BASE = 'https://go.dragonflyathletics.com/sites/OHSAA/7VPXNG';
export const DRAGONFLY_SCHEDULE = `${DRAGONFLY_BASE}/schedule?team=all&range=season`;
export const ASSET_BASE = import.meta.env.BASE_URL;
export const DATA_URL = `${ASSET_BASE}data/data.json`;
export const LOGO_URL = logo;

export const REFRESH_INTERVAL_MS = 15 * 60 * 1000;

export const SPORTS = [
  'Baseball', 'Boys Basketball', 'Girls Basketball', 'Cross Country', 'Football',
  'Boys Golf', 'Girls Golf', 'Gymnastics', 'Ice Hockey', 'Boys Lacrosse',
  'Girls Lacrosse', 'Boys Soccer', 'Girls Soccer', 'Softball',
  'Swimming and Diving', 'Boys Tennis', 'Girls Tennis', 'Track and Field',
  'Volleyball', 'Wrestling',
];

// Used until data.json loads (or if it fails to load).
export const FALLBACK_DATA = {
  updatedAt: null,
  sports: SPORTS.map((name) => ({
    name,
    events: [],
    roster: [],
    staff: [],
    links: { schedule: DRAGONFLY_SCHEDULE },
    dataStatus: {
      schedule: 'Awaiting first successful refresh',
      roster: 'Not yet retrieved',
      staff: 'Not yet retrieved',
    },
  })),
  sources: [],
};
