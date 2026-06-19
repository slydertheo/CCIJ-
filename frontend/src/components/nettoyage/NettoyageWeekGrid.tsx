'use client';

import { useNettoyage, JOURS_COURTS, SLOT_META, DISP_LABEL, addDays, toDateStr } from './NettoyageContext';

export default function NettoyageWeekGrid() {
  const { weekStart, setWeekStart, weekLabel, active, selectedDay, setSelectedDay, today, dayRes, selDate } = useNettoyage();

  return (
    <div className="nett-week-section">
      <div className="nett-week-toolbar">
        <h2>&#128197; Planning de la semaine</h2>
        <div className="nett-week-nav">
          <button className="btn btn-outline btn-sm" onClick={() => setWeekStart(w => addDays(w, -7))}>
            &#9668; Sem. pr&#233;c.
          </button>
          <span className="nett-week-label">{weekLabel}</span>
          <button className="btn btn-outline btn-sm" onClick={() => setWeekStart(w => addDays(w, 7))}>
            Sem. suiv. &#9658;
          </button>
        </div>
      </div>

      <div className="nett-legend">
        <span className="nett-legend-item">
          <span className="nett-legend-dot nett-dot-ext" /> Client externe
        </span>
        <span className="nett-legend-item">
          <span className="nett-legend-dot nett-dot-int" /> Interne CJ
        </span>
        <span>Matin&#8239;: 08h00&#8211;12h30 | Apr&#232;s-midi&#8239;: 13h30&#8211;18h00 | Soir&#233;e&#8239;: 19h00&#8211;23h00</span>
      </div>

      <div className="nett-week-grid">
        {Array.from({ length: 7 }, (_, i) => {
          const day = addDays(weekStart, i);
          const ds = toDateStr(day);
          const isToday = day.toDateString() === today.toDateString();
          const isSel = ds === selectedDay;
          const isWeekend = day.getDay() === 0 || day.getDay() === 6;
          const dayReservations = active.filter(r => r.date === ds);
          return (
            <div key={ds} onClick={() => setSelectedDay(ds)} className="nett-day-cell"
              style={{
                border: `2px solid ${isSel ? '#1a5c3a' : isToday ? '#27ae60' : 'var(--border)'}`,
                background: isSel ? '#d4f4e0' : isWeekend ? 'var(--surface-alt)' : 'white',
                opacity: isWeekend ? .65 : 1,
              }}>
              <div className="nett-day-name" style={{ color: isToday ? '#1a5c3a' : 'var(--text-muted)' }}>
                {JOURS_COURTS[i]}
                {isToday && <span className="nett-today-badge-small">Auj.</span>}
              </div>
              <div className="nett-day-num">{day.getDate()}</div>
              {!dayReservations.length
                ? <div className="nett-day-empty">Libre</div>
                : dayReservations.map(r => (
                  <div key={r.id} className="nett-day-res"
                    style={{
                      background: r.type_client === 'interne' ? '#daeeff' : '#fde8e8',
                      borderLeft: `3px solid ${r.type_client === 'interne' ? '#2563a8' : '#c0392b'}`,
                    }}>
                    {r.creneaux.map(c => SLOT_META[c]?.icon ?? c).join(' ')} {r.id}
                  </div>
                ))
              }
            </div>
          );
        })}
      </div>

      {dayRes.length > 0 ? (
        <div className="nett-day-detail">
          <h3>
            &#128269; D&#233;tail &#8212; {selDate.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
          </h3>
          {dayRes.map(r => (
            <div key={r.id} className="nett-res-row">
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 800, fontSize: '.95rem', marginBottom: '.3rem' }}>
                  {r.id} &#8212; {r.client?.societe ?? r.client?.nom}
                </div>
                <div style={{ fontSize: '.82rem', color: 'var(--text-muted)', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  <span>&#129681; {DISP_LABEL[r.disposition] ?? r.disposition}</span>
                  <span>&#128101; {r.participants} participants</span>
                  {(r.catering?.length ?? 0) > 0 && <span>Catering&#8239;: {r.catering.length} option(s)</span>}
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '.35rem' }}>
                {r.creneaux.map(c => {
                  const m = SLOT_META[c];
                  if (!m) return null;
                  return (
                    <div key={c} className="nett-slot-tag">
                      <span>{m.icon}</span>
                      <span style={{ fontWeight: 700 }}>{m.label}</span>
                      <span style={{ color: 'var(--text-muted)' }}>Avant&#8239;: {m.cleanBefore} | Apr&#232;s&#8239;: {m.cleanAfter}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="nett-no-work">Aucune intervention ce jour.</div>
      )}
    </div>
  );
}
