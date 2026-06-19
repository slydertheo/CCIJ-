'use client';

import { usePrestataires, JOURS_COURTS, SLOT_LABEL, DISP_LABEL, addDays, toDateStr } from './PrestContext';

export default function PrestWeekPlanning() {
  const { weekStart, setWeekStart, weekLabel, active, selectedDay, setSelectedDay, today, dayRes } = usePrestataires();

  return (
    <div className="prest-week-section">
      <div className="prest-week-toolbar">
        <h2>&#128197; Planning de la semaine</h2>
        <div className="prest-week-nav">
          <button className="btn btn-outline btn-sm" onClick={() => setWeekStart(w => addDays(w, -7))}>
            &#9668; Sem. pr&#233;c.
          </button>
          <span className="prest-week-label">{weekLabel}</span>
          <button className="btn btn-outline btn-sm" onClick={() => setWeekStart(w => addDays(w, 7))}>
            Sem. suiv. &#9658;
          </button>
        </div>
      </div>

      <div className="prest-legend">
        <span className="prest-legend-item">
          <span className="prest-legend-dot" style={{ background: '#fde8e8', borderLeft: '3px solid var(--primary)' }} />
          Mission &#224; venir
        </span>
        <span className="prest-legend-item">
          <span className="prest-legend-dot" style={{ background: '#d4f4e0', borderLeft: '3px solid #1a5c3a' }} />
          Mission r&#233;alis&#233;e
        </span>
        <span>Matin&#8239;: 07h00&#8211;13h00 | Apr&#232;s-midi&#8239;: 13h00&#8211;18h00 | Soir&#233;e&#8239;: 18h00&#8211;22h00</span>
      </div>

      <div className="prest-week-grid">
        {Array.from({ length: 7 }, (_, i) => {
          const day = addDays(weekStart, i);
          const ds = toDateStr(day);
          const isToday = day.toDateString() === today.toDateString();
          const isSel = ds === selectedDay;
          const isPast = day < today;
          const isWeekend = day.getDay() === 0 || day.getDay() === 6;
          const dayReservations = active.filter(r => r.date === ds);
          return (
            <div key={ds} onClick={() => setSelectedDay(ds)} className="prest-day-cell"
              style={{
                border: `2px solid ${isSel ? 'var(--primary)' : isToday ? '#e74c3c' : 'var(--border)'}`,
                background: isSel ? 'var(--primary-pale)' : isWeekend ? 'var(--surface-alt)' : 'white',
                opacity: isWeekend ? .65 : 1,
              }}>
              <div className="prest-day-name" style={{ color: isToday ? 'var(--primary)' : 'var(--text-muted)' }}>
                {JOURS_COURTS[i]}
                {isToday && <span className="prest-day-badge">Auj.</span>}
              </div>
              <div className="prest-day-num">{day.getDate()}</div>
              {!dayReservations.length
                ? <div className="prest-day-empty">Libre</div>
                : dayReservations.map(r => (
                  <div key={r.id} className="prest-day-res"
                    style={{
                      background: isPast ? '#d4f4e0' : 'var(--primary-pale)',
                      borderLeft: `3px solid ${isPast ? '#1a5c3a' : 'var(--primary)'}`,
                    }}>
                    {r.creneaux.map(c => c === 'matin' ? '\u{1F305}' : c === 'aprem' ? '\u2600\uFE0F' : '\u{1F319}').join('')} {r.id}
                  </div>
                ))
              }
            </div>
          );
        })}
      </div>

      {dayRes.length > 0 && (
        <div className="prest-day-detail">
          <h3>
            &#128269; Missions &#8212; {new Date(selectedDay + 'T00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
          </h3>
          {dayRes.map(r => (
            <div key={r.id} className="prest-res-row">
              <div className="prest-res-bar" />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: '.95rem' }}>{r.id} &#8212; {r.client?.societe ?? r.client?.nom}</div>
                <div style={{ fontSize: '.78rem', color: 'var(--text-muted)', marginTop: '.25rem', display: 'flex', flexWrap: 'wrap', gap: '.4rem .9rem' }}>
                  <span>&#128336; {r.creneaux.map(c => SLOT_LABEL[c]).join(' + ')}</span>
                  <span>&#129681; {DISP_LABEL[r.disposition] ?? r.disposition}</span>
                  <span>&#128101; {r.participants} participants</span>
                </div>
              </div>
              <span className={`badge ${r.statut === 'confirmee' ? 'badge-success' : r.statut === 'en_attente' ? 'badge-warning' : 'badge-grey'}`}>
                {r.statut === 'confirmee' ? 'Confirm\u00E9e' : r.statut === 'en_attente' ? 'En attente' : r.statut}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
