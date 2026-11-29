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

/* Where to double-check results for each sport. Aurora-specific team pages are used where we have them. */
const now = new Date();
const SEASON_START = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1; // school year starts in August

const BAUM = { name: "Baum's Page", url: 'https://www.baumspage.com/' };
const OHSAA = { name: 'OHSAA', url: 'https://www.ohsaa.org/' };
const OHIOVARSITY = { name: 'OhioVarsity', url: 'https://www.ohiovarsity.com/' };
const MILESPLIT_AURORA = { name: 'MileSplit — Aurora', url: 'https://oh.milesplit.com/teams/9384-aurora' };
const ATHLETICNET_XC = { name: 'Athletic.net — Aurora XC', url: `https://www.athletic.net/team/8435/cross-country/${SEASON_START}` };
const ATHLETICNET_TRACK = { name: 'Athletic.net — Aurora Track', url: `https://www.athletic.net/team/8435/track-and-field-outdoor/${SEASON_START + 1}` };
const SWIMCLOUD_AURORA = { name: 'SwimCloud — Aurora', url: 'https://www.swimcloud.com/team/8771/' };
const OHIOHSGOLF_AURORA = { name: 'OhioHSGolf — Aurora Girls', url: 'https://ohiohsgolf.com/leagues-and-conferences/suburban-league/aurora-greenmen/' };
const IWANAMAKER = { name: 'iWanamaker', url: 'https://www.iwanamaker.com/' };

export const RESULT_SOURCES = {
  Football: [{ name: 'JoeEitel.com', url: 'https://www.joeeitel.com/hsfoot/' }],
  'Cross Country': [ATHLETICNET_XC, MILESPLIT_AURORA],
  'Track and Field': [MILESPLIT_AURORA, ATHLETICNET_TRACK],
  Wrestling: [{ name: 'Trackwrestling', url: 'https://www.trackwrestling.com/' }, BAUM],
  'Swimming and Diving': [SWIMCLOUD_AURORA, BAUM],
  'Boys Golf': [{ name: "Baum's Page (golf)", url: 'https://www.baumspage.com/indexT.php' }, IWANAMAKER],
  'Girls Golf': [OHIOHSGOLF_AURORA, { name: "Baum's Page (golf)", url: 'https://www.baumspage.com/indexT.php' }, IWANAMAKER],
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
