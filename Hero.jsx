import { CalendarDays, ExternalLink, Clock3, MapPin, Trophy, Users } from 'lucide-react';
import { DRAGONFLY_SCHEDULE, LOGO_URL } from './constants';
import { dateParts, mapsUrl } from './helpers';

function Stat({ icon: Icon, value, label }) {
  return (
    <div className="stat">
      <Icon size={18} />
      <div><b>{value}</b><span>{label}</span></div>
    </div>
  );
}

export default function Hero({ next, stats, season, onOpenSport }) {
  const parts = next ? dateParts(next.dateLabel) : null;
  const directions = next ? mapsUrl(next) : '';

  return (
    <section className="hero">
      <div className="heroInner">
        <div className="heroCopy">
          <div className="eyebrow light">AURORA CITY SCHOOLS · {season} SEASON</div>
          <h1>Every team.<br /><em>Every game.</em></h1>
          <p>Schedules, scores, rosters and coaches for all 20 Aurora High School sports, refreshed automatically throughout the day.</p>
          <div className="heroLinks">
            <a className="btn solid" href={DRAGONFLY_SCHEDULE} target="_blank" rel="noreferrer">
              Official DragonFly schedule <ExternalLink size={14} />
            </a>
            <a className="btn outline" href="https://ahs.aurora-schools.org/" target="_blank" rel="noreferrer">
              Aurora High School <ExternalLink size={14} />
            </a>
          </div>
        </div>

        <div className="heroCard">
          <img className="heroLogo" src={LOGO_URL} alt="" aria-hidden="true" />
          <div className="eyebrow light">NEXT UP</div>
          {next ? (
            <>
              <h3>{next.home ? 'vs' : 'at'} {next.opponent || 'Opponent TBA'}</h3>
              <p className="nextSport">{next.sport}</p>
              <div className="nextMeta">
                <span><CalendarDays size={15} />{parts ? `${parts.weekday} ${parts.month} ${parts.day}` : next.dateLabel || 'Date TBA'}</span>
                <span><Clock3 size={15} />{next.time || 'Time TBA'}</span>
                <span><MapPin size={15} />{next.venue || 'Venue not listed'}</span>
              </div>
              <div className="nextActions">
                <button className="btn solid small" onClick={() => onOpenSport(next.sport)}>View team</button>
                {directions && (
                  <a className="btn outline small" href={directions} target="_blank" rel="noreferrer">Directions</a>
                )}
              </div>
            </>
          ) : (
            <p className="nextEmpty">No upcoming events are published yet. New games appear here automatically.</p>
          )}
        </div>
      </div>

      <div className="statStrip">
        <Stat icon={Users} value={stats.sports} label="Teams" />
        <Stat icon={CalendarDays} value={stats.upcoming} label="Upcoming events" />
        <Stat icon={Trophy} value={stats.record || '—'} label="Overall record (W-L-T)" />
        <Stat icon={Clock3} value={stats.updated} label="Last data refresh" />
      </div>
    </section>
  );
}
