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

/* Where to double-check results for each sport (sites recommended for Ohio high school sports). */
const BAUM = { name: "Baum's Page", url: 'https://www.baumspage.com/' };
const OHSAA = { name: 'OHSAA', url: 'https://www.ohsaa.org/' };
const OHIOVARSITY = { name: 'OhioVarsity', url: 'https://www.ohiovarsity.com/' };
const MILESPLIT = { name: 'MileSplit Ohio', url: 'https://oh.milesplit.com/' };
const ATHLETICNET = { name: 'Athletic.net', url: 'https://www.athletic.net/track-and-field-outdoor/usa/high-school/ohio' };

export const RESULT_SOURCES = {
  Football: [{ name: 'JoeEitel.com', url: 'https://www.joeeitel.com/hsfoot/' }],
  'Cross Country': [MILESPLIT, ATHLETICNET],
  'Track and Field': [MILESPLIT, ATHLETICNET],
  Wrestling: [{ name: 'Trackwrestling', url: 'https://www.trackwrestling.com/' }, BAUM],
  'Swimming and Diving': [{ name: 'SwimCloud', url: 'https://www.swimcloud.com/' }, BAUM],
  'Boys Golf': [{ name: "Baum's Page", url: 'https://www.baumspage.com/indexT.php' }, { name: 'iWanamaker', url: 'https://www.iwanamaker.com/' }],
  'Girls Golf': [{ name: "Baum's Page", url: 'https://www.baumspage.com/indexT.php' }, { name: 'iWanamaker', url: 'https://www.iwanamaker.com/' }],
  Gymnastics: [OHSAA, OHIOVARSITY],
  'Ice Hockey': [OHSAA, OHIOVARSITY],
  'Boys Lacrosse': [OHSAA, OHIOVARSITY],
  'Girls Lacrosse': [OHSAA, OHIOVARSITY],
  'Boys Tennis': [OHSAA, OHIOVARSITY],
  'Girls Tennis': [OHSAA, OHIOVARSITY],
};

/** Sports whose results are meet / tournament placings rather than game scores. */
export const MEET_BASED = new Set([
  'Cross Country', 'Track and Field', 'Wrestling', 'Swimming and Diving', 'Boys Golf', 'Girls Golf',
]);
