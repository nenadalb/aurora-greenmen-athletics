import { LOGO_URL } from './constants';

const SNAPSHOT_KEY = 'greenmen-event-snapshot';
const ENABLED_KEY = 'greenmen-notifications';

export function notificationsEnabled() {
  try {
    return localStorage.getItem(ENABLED_KEY) === 'on';
  } catch {
    return false;
  }
}

export function setNotificationsEnabled(on) {
  try {
    localStorage.setItem(ENABLED_KEY, on ? 'on' : 'off');
  } catch { /* storage unavailable */ }
}

/** Compare event statuses to the last snapshot and show a browser notification per change. */
export function checkForChanges(data) {
  try {
    const previous = JSON.parse(localStorage.getItem(SNAPSHOT_KEY) || '{}');
    const current = {};
    const changes = [];

    for (const sport of data.sports || []) {
      for (const event of sport.events || []) {
        const key = `${sport.name}|${event.id}`;
        current[key] = event.status || '';
        if (previous[key] && previous[key] !== current[key]) {
          changes.push(`${sport.name}: ${event.opponent || 'event'} changed to ${event.status}`);
        }
      }
    }

    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(current));

    if (changes.length && 'Notification' in window && Notification.permission === 'granted') {
      changes.slice(0, 4).forEach((body) => {
        new Notification('Aurora Greenmen schedule update', { body, icon: LOGO_URL });
      });
    }
  } catch { /* never let alerts break the app */ }
}
