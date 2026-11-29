// School-year guard, per-source schedule parsers, and multi-source merging.
// Pure functions (no browser needed) so they can be tested on their own.

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const pad = (n) => String(n).padStart(2, '0');

/* ---------------------------------------------------------------- school year */

/** School year runs Aug 1 – Jul 31. Aug–Dec belong to the year that starts that August. */
export function schoolYear(now = new Date()) {
  const month = now.getMonth(); // 0 = Jan
  const startYear = month >= 7 ? now.getFullYear() : now.getFullYear() - 1;
  const yy = (n) => String(n % 100).padStart(2, '0');
  return {
    startYear,
    start: `${startYear}-08-01`,
    end: `${startYear + 1}-07-31`,
    short: `${yy(startYear)}-${yy(startYear + 1)}`, // "26-27" (MaxPreps style)
    long: `${startYear}-${yy(startYear + 1)}`, // "2026-27"
    longFull: `${startYear}-${startYear + 1}`, // "2026-2027" (OhioVarsity style)
  };
}

export const inSchoolYear = (iso, sy) => Boolean(iso) && iso >= sy.start && iso <= sy.end;

/** Year for a month/day that has no year, using the school year (Aug–Dec = start year, Jan–Jul = next). */
export function yearFor(month, sy) {
  return month >= 8 ? sy.startYear : sy.startYear + 1;
}

/** "YYYY-MM-DD" from labels such as "FRI 8/21/2026", "Fri Aug 21, 2026" or "Aug. 21, 2026Friday". '' if no year. */
export function toIso(label) {
  const text = clean(label);
  let m = text.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (m) {
    const y = Number(m[3].length === 2 ? `20${m[3]}` : m[3]);
    return `${y}-${pad(m[1])}-${pad(m[2])}`;
  }
  m = text.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/i);
  if (m) return `${m[3]}-${pad(MONTHS.indexOf(m[1].toLowerCase()) + 1)}-${pad(m[2])}`;
  return '';
}

export function labelFromIso(iso) {
  const d = new Date(`${iso}T12:00:00Z`);
  return d
    .toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
    .replace(/^(\w{3}),\s/, '$1 ');
}

/* -------------------------------------------------------------------- results */

/** Always "W 36-34" with Aurora's score first. MaxPreps lists the winning score first, so losses are flipped. */
export function normalizeResult(text) {
  const m = clean(text).match(/\b([WLT])\s*(\d{1,3})\s*[-–:]\s*(\d{1,3})\b/i);
  if (!m) return '';
  const letter = m[1].toUpperCase();
  let a = Number(m[2]);
  let b = Number(m[3]);
  if ((letter === 'L' && a > b) || (letter === 'W' && a < b)) [a, b] = [b, a];
  return `${letter} ${a}-${b}`;
}

/* ---------------------------------------------------------------- opponents */

const norm = (s) => clean(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const initials = (s) => clean(s).split(/[^A-Za-z0-9]+/).filter(Boolean).map((w) => w[0].toLowerCase()).join('');

/** Strips rankings, asterisks and generic words so "Orange High School / Brady Middle School" -> "Orange". */
export function cleanOpponent(name) {
  let s = clean(name)
    .replace(/\\?\*+/g, '')
    .replace(/^\d{1,2}\s+(?=[A-Za-z])/, '') // rank prefix: "15 Riverside"
    .replace(/\s*\/\s*.*$/, '') // "Orange High School / Brady Middle School"
    .replace(/\b(High School|Schools?|City Schools|Local|Middle School)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  return s || clean(name);
}

const isAbbreviation = (s) => /^[A-Z0-9&.]{2,7}$/.test(clean(s));

/** True when two opponent names plausibly refer to the same school ("BBHHS" ~ "Brecksville-Broadview Heights"). */
export function sameOpponent(a, b) {
  const x = norm(a);
  const y = norm(b);
  if (!x || !y) return false;
  if (x === y) return true;
  if (x.length >= 3 && y.includes(x)) return true;
  if (y.length >= 3 && x.includes(y)) return true;
  const ix = initials(a);
  const iy = initials(b);
  if (ix.length >= 3 && (y === ix || y.startsWith(ix) || ix.startsWith(y))) return true;
  if (iy.length >= 3 && (x === iy || x.startsWith(iy) || iy.startsWith(x))) return true;
  return false;
}

/* ------------------------------------------------------------------- parsers */

const TIME_RE = /\b(\d{1,2}(?::\d{2})?\s*[ap]\.?m\.?)/i;
const GENERIC = /^(opponent|date|result|watch|game info|match info|tickets|series|time|location)$/i;

function baseEvent(name, source, iso, extra) {
  return {
    isoDate: iso,
    dateLabel: labelFromIso(iso),
    time: '',
    opponent: '',
    home: false,
    venue: '',
    status: 'Scheduled',
    result: '',
    directionsUrl: '',
    streamUrl: '',
    sourceUrl: '',
    sourceName: source,
    level: '',
    ...extra,
  };
}

/** Does the page belong to this school year, and is it the right (boys/girls) team? */
export function pageMatchesSeason(text, sy, teamName = '') {
  const t = String(text || '');
  const hasCurrent = t.includes(sy.short) || t.includes(sy.long) || t.includes(sy.longFull);
  if (!hasCurrent) {
    const other = t.match(/\b(\d{2})-(\d{2})\b/g)?.find((x) => Number(x.slice(3)) === Number(x.slice(0, 2)) + 1);
    return { ok: false, reason: other ? `page is for the ${other} season` : 'season could not be confirmed' };
  }
  if (/^Girls /i.test(teamName) && /Varsity Boys/i.test(t) && !/Varsity Girls/i.test(t)) return { ok: false, reason: 'boys page for a girls team' };
  if (/^Boys /i.test(teamName) && /Varsity Girls/i.test(t) && !/Varsity Boys/i.test(t)) return { ok: false, reason: 'girls page for a boys team' };
  return { ok: true };
}

/**
 * MaxPreps schedule table rows: ["8/21 7:00pm", "vs Stow-Munroe Falls", "W 36-34", "", "Box Score"].
 * Dates have no year, so the year comes from the school year (the page must also say it is the current season).
 */
export function parseMaxPreps(rows, pageText, sy, url, teamName) {
  const check = pageMatchesSeason(pageText, sy, teamName);
  if (!check.ok) return { events: [], reason: check.reason };

  const events = [];
  for (const row of rows || []) {
    const cells = row.map(clean).filter(Boolean);
    if (!cells.length || cells.every((c) => GENERIC.test(c))) continue;
    const dateCell = cells[0].match(/^(\d{1,2})\/(\d{1,2})\b/);
    if (!dateCell) continue;
    const month = Number(dateCell[1]);
    const day = Number(dateCell[2]);
    const oppCell = cells.find((c, i) => i > 0 && /^(vs\.?|@)\s*\S/i.test(c));
    if (!oppCell) continue;
    const opponent = cleanOpponent(oppCell.replace(/^(vs\.?|@)\s*/i, ''));
    if (!opponent) continue;
    const iso = `${yearFor(month, sy)}-${pad(month)}-${pad(day)}`;
    const resultCell = cells.find((c) => /^[WLT]\s*\d/i.test(c));
    const result = resultCell ? normalizeResult(resultCell) : '';
    events.push(
      baseEvent(teamName, 'MaxPreps', iso, {
        time: cells[0].match(TIME_RE)?.[1]?.replace(/([ap])m/i, (_, x) => ` ${x.toUpperCase()}M`).replace(/\s+/g, ' ').trim() || '',
        opponent,
        home: /^vs/i.test(oppCell),
        status: result ? 'Final' : 'Scheduled',
        result,
        streamUrl: cells.some((c) => /watch/i.test(c)) ? url : '',
        sourceUrl: url,
      }),
    );
  }
  return { events };
}

/**
 * OhioVarsity schedule rows: ["Aug. 21, 2026Friday", "vs Stow", "1-0", "W 36-34", "7:00 PM", "Aurora"].
 * Dates carry the full year, and the location column is useful for venues.
 */
export function parseOhioVarsity(rows, pageText, sy, url, teamName) {
  const t = String(pageText || '');
  if (!(t.includes(sy.longFull) || t.includes(sy.long))) {
    return { events: [], reason: /20\d\d-20\d\d/.test(t) ? 'page is for another season' : 'season could not be confirmed' };
  }
  const events = [];
  for (const row of rows || []) {
    const cells = row.map(clean).filter(Boolean);
    const iso = toIso(cells[0] || '');
    if (!iso) continue;
    const oppIdx = cells.findIndex((c, i) => i > 0 && /^(vs\.?|@)\s*\S/i.test(c));
    if (oppIdx < 0) continue;
    const oppCell = cells[oppIdx];
    const opponent = cleanOpponent(oppCell.replace(/^(vs\.?|@)\s*/i, ''));
    if (!opponent) continue;
    const resultCell = cells.find((c) => /^[WLT]\s*\d/i.test(c));
    const result = resultCell ? normalizeResult(resultCell) : '';
    const time = cells.find((c) => /^\d{1,2}:\d{2}\s*[AP]M$/i.test(c)) || '';
    const location = cells[cells.length - 1];
    const venue = location && !TIME_RE.test(location) && !/^[WLT]\s*\d/i.test(location) && !/^\d+-\d+$/.test(location) && location !== oppCell
      ? clean(location.replace(/\bWatch\b/i, '')) : '';
    events.push(
      baseEvent(teamName, 'OhioVarsity', iso, {
        time,
        opponent,
        home: /^vs/i.test(oppCell),
        venue,
        status: result ? 'Final' : 'Scheduled',
        result,
        sourceUrl: url,
      }),
    );
  }
  return { events };
}

/**
 * JoeEitel.com weekly statewide football scoreboard (plain text, one game per line):
 * "2026-10-09     7pm Brecksville-Broadview Heights (Broadview Heights) 21 at Aurora (Aurora) 27 OT1"
 * Only Aurora (Aurora, Ohio) lines are used. Scores are listed visitor first; we convert to Aurora first.
 */
const JOE_LINE = /^(\d{4}-\d{2}-\d{2})\s+(\d{1,2}(?::\d{2})?[ap]m)?\s*(.+?) \(([^)]*)\)(?: \[([^\]]+)\])? ?(\d+|\*{3})? (at|vs) (.+?) \(([^)]*)\)(?: \[([^\]]+)\])? ?(\d+|\*{3}|cancel)?(?: (OT\d+))?$/;

export function parseJoeEitel(text, sy, url, teamName = 'Football') {
  const isAurora = (name, city, state) => clean(name) === 'Aurora' && clean(city) === 'Aurora' && !state;
  const events = [];
  for (const raw of String(text || '').split('\n')) {
    const line = raw.trim();
    if (!line.includes('Aurora (Aurora)')) continue;
    const m = line.match(JOE_LINE);
    if (!m) continue;
    const [, iso, time, vName, vCity, vState, vScore, kind, hName, hCity, hState, hScore, ot] = m;
    const auroraHome = isAurora(hName, hCity, hState);
    const auroraAway = isAurora(vName, vCity, vState);
    if (!auroraHome && !auroraAway) continue;
    const ours = auroraHome ? hScore : vScore;
    const theirs = auroraHome ? vScore : hScore;
    const opponent = cleanOpponent(auroraHome ? vName : hName);
    const cancelled = hScore === 'cancel' || vScore === 'cancel';
    let result = '';
    if (/^\d+$/.test(ours || '') && /^\d+$/.test(theirs || '')) {
      const a = Number(ours);
      const b = Number(theirs);
      result = `${a > b ? 'W' : a < b ? 'L' : 'T'} ${a}-${b}`;
    }
    const t = time?.match(/^(\d{1,2})(?::(\d{2}))?([ap])m$/i);
    events.push(
      baseEvent(teamName, 'JoeEitel.com', iso, {
        time: t ? `${t[1]}:${t[2] || '00'} ${t[3].toUpperCase()}M` : '',
        opponent,
        home: auroraHome && kind === 'at',
        status: cancelled ? 'Cancelled' : result ? 'Final' : 'Scheduled',
        result,
        sourceUrl: url,
        overtime: Boolean(ot),
      }),
    );
  }
  return events;
}

/** Candidate OhioVarsity team-page URLs for a sport (tried in order; failures are skipped). */
export function ohioVarsityCandidates(sportName) {
  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const list = [`aurora-${slug(sportName)}`];
  if (/^Boys /.test(sportName)) list.push(`aurora-${slug(sportName.slice(5))}`);
  if (sportName === 'Volleyball') list.push('aurora-girls-volleyball');
  if (sportName === 'Softball') list.push('aurora-girls-softball');
  return [...new Set(list)].slice(0, 2).map((s) => `https://www.ohiovarsity.com/tag/${s}/`);
}

/* --------------------------------------------------------------------- merge */

const FINISHED = /final|completed|forfeit/i;

/**
 * Combine events from several sources. `lists` is ordered best-source-first
 * ([{name, events}]). Same game = same date + matching opponent. Blank fields are filled
 * from lower-priority sources; if two sources report different scores the game is flagged
 * (resultConflict) and the higher-priority score is kept.
 */
export function mergeEvents(lists) {
  const merged = [];
  for (const { name: source, events } of lists) {
    for (const ev of events || []) {
      if (!ev.isoDate) continue;
      let match = merged.find((m) => m.isoDate === ev.isoDate && m._names.some((n) => sameOpponent(n, ev.opponent)));
      // Same date + same score is practically always the same game even when names differ.
      if (!match && ev.result) match = merged.find((m) => m.isoDate === ev.isoDate && m.result && m.result === ev.result);
      if (!match) {
        merged.push({ ...ev, sources: [source], _names: [ev.opponent], _byName: { [source]: ev.opponent } });
        continue;
      }
      if (!match.sources.includes(source)) match.sources.push(source);
      match._names.push(ev.opponent);
      match._byName[source] = ev.opponent;
      for (const key of ['time', 'venue', 'streamUrl', 'directionsUrl', 'level']) if (!match[key] && ev[key]) match[key] = ev[key];
      if (!match.opponentLogo && ev.opponentLogo) match.opponentLogo = ev.opponentLogo;
      if (ev.result) {
        if (!match.result) {
          match.result = ev.result;
          match.status = 'Final';
          match.supplementalSourceUrl = ev.sourceUrl;
        } else if (match.result !== ev.result) {
          match.resultConflict = true;
          (match.alternateResults ||= []).push({ source, result: ev.result });
        }
      }
      if (/cancel|postpon/i.test(ev.status || '') && !FINISHED.test(match.status || '') && !match.result) {
        match.status = ev.status;
        match.statusSource = source;
      }
    }
  }
  return merged.map(({ _names, _byName, ...e }) => {
    // Friendliest opponent name: MaxPreps / DragonFly short names beat abbreviations and truncated names.
    const order = ['MaxPreps', 'DragonFly Athletics', 'OhioVarsity', 'JoeEitel.com'];
    const options = order.map((s) => _byName[s]).filter(Boolean);
    const full = options.find((n) => !isAbbreviation(n));
    return { ...e, opponent: full || options[0] || e.opponent };
  });
}

/** Keep only events inside the school year, give each a stable id, and sort by date. */
export function finalizeEvents(events, sportSlug, sy) {
  const inYear = events.filter((e) => inSchoolYear(e.isoDate, sy));
  inYear.sort((a, b) => (a.isoDate === b.isoDate ? String(a.time).localeCompare(String(b.time)) : a.isoDate.localeCompare(b.isoDate)));
  const perDate = {};
  return inYear.map((e) => {
    const n = (perDate[e.isoDate] = (perDate[e.isoDate] || 0) + 1);
    return { ...e, id: `${sportSlug}-${e.isoDate}${n > 1 ? `-${n}` : ''}` };
  });
}
