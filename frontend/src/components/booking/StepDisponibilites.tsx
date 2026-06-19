'use client';
import { CRENEAUX, MOIS_FR, JOURS_FR, formatDate } from '@/lib/data';
import { useBooking } from './BookingContext';
import { Icon } from '@/lib/icons';

export function StepDisponibilites() {
  const {
    calYear, calMonth, prevMonth, nextMonth, selectedDate, selectDate, occupations,
    slots, toggleSlot, selectFullDay,
    heureDebut, heureFin, handleHeureDebut, handleHeureFin, horairesWarn,
    disposition, setDisp, participants, setParticipants, typeEvt, setTypeEvt, typesEvt,
    dispCapWarn, step1Next, profils, selectedProfil, setSelectedProfil,
  } = useBooking();

  function renderCalendar() {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const firstDay = new Date(calYear, calMonth - 1, 1).getDay();
    const total = new Date(calYear, calMonth, 0).getDate();
    const offset = firstDay === 0 ? 6 : firstDay - 1;
    const cells = [];
    for (let i = 0; i < offset; i++) cells.push(<div key={`e${i}`} className="cal-day cal-day-empty" />);
    for (let d = 1; d <= total; d++) {
      const dateStr = `${calYear}-${String(calMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const date = new Date(calYear, calMonth - 1, d);
      const isPast = date < today;
      const isToday = date.toDateString() === today.toDateString();
      const isWeekend = date.getDay() === 0 || date.getDay() === 6;
      const slotsTaken = occupations[dateStr] ?? [];
      const dayFull = ['matin', 'aprem'].every(s => slotsTaken.includes(s));
      const blocked = isPast || isWeekend || dayFull;
      let cls = 'cal-day';
      if (blocked) cls += ' cal-day-past';
      if (isToday && !dayFull) cls += ' cal-day-today';
      if (selectedDate === dateStr) cls += ' cal-day-selected';
      cells.push(
        <div key={dateStr} className={cls} onClick={() => selectDate(dateStr, blocked)} title={dayFull ? 'Journée complète — aucune disponibilité' : undefined}>
          {isToday && <span className="cal-day-star">★</span>}
          <span className="cal-day-num">{d}</span>
          <div className="cal-day-slots">
            {['matin', 'aprem', 'soiree'].map(s => (
              <div key={s} className={`cal-slot ${slotsTaken.includes(s) ? 'slot-busy' : 'slot-free'}`}>
                {s === 'matin' ? 'Matin' : s === 'aprem' ? 'Après-midi' : 'Soirée'}
              </div>
            ))}
          </div>
        </div>
      );
    }
    return cells;
  }

  const occ = occupations[selectedDate ?? ''] ?? [];
  const allFullSel = ['matin', 'aprem', 'soiree'].every(s => slots.includes(s));
  // Journée complète bloquée uniquement si matin ET aprem sont tous les deux pris
  const allTaken = ['matin', 'aprem'].every(s => occ.includes(s));

  return (
    <div className="step-content active card">
      <div className="card-header"><span><Icon.Calendar size={14} /></span><h3>Choisissez une date et vos créneaux</h3></div>
      <div className="card-body">
        <div className="cal-mini-wrap">
          <div className="cal-header">
            <button className="btn btn-ghost btn-sm" onClick={prevMonth}>◀ Préc.</button>
            <span className="cal-month">{MOIS_FR[calMonth - 1]} {calYear}</span>
            <button className="btn btn-ghost btn-sm" onClick={nextMonth}>Suiv. ▶</button>
          </div>
          <div className="cal-grid-head">{JOURS_FR.map(j => <span key={j}>{j}</span>)}</div>
          <div className="cal-grid">{renderCalendar()}</div>
          <div className="cal-legend">
            <span className="cal-legend-item"><span className="cal-legend-dot" style={{ background: '#dcfce7', border: '1px solid #86efac' }} /> Disponible</span>
            <span className="cal-legend-item"><span className="cal-legend-dot" style={{ background: '#f1f5f9', border: '1px solid #cbd5e1' }} /> Réservé</span>
          </div>
        </div>

        {selectedDate && (
          <div className="selected-date-info show">
            <span style={{ display: 'flex', justifyContent: 'center' }}><Icon.Calendar size={32} /></span>
            <div>
              <div style={{ fontWeight: 700 }}>{formatDate(selectedDate)}</div>
              <div style={{ fontSize: '.75rem', color: 'var(--text-muted)' }}>Sélectionnez vos créneaux ci-dessous</div>
            </div>
          </div>
        )}

        {selectedDate && (
          <div className="mt-2">
            <div className="form-label">Créneaux souhaités <span className="req">*</span></div>
            <div className="slot-selector">
              {CRENEAUX.map(c => {
                const isTaken = occ.includes(c.id);
                let cls = 'slot-btn';
                if (isTaken) cls += ' slot-taken';
                else if (slots.includes(c.id)) cls += ' slot-selected';
                return (
                  <div key={c.id} className={cls} onClick={() => !isTaken && toggleSlot(c.id)}>
                    {c.label}<span className="slot-time">{c.hours}</span>
                    {isTaken && <span className="slot-time">Occupé</span>}
                  </div>
                );
              })}
              <div className={`slot-btn slot-btn-full${allTaken ? ' slot-taken' : allFullSel ? ' slot-selected' : ''}`} onClick={() => !allTaken && selectFullDay()}>
                Journée complète<span className="slot-time">Matin + Après-midi</span>
              </div>
            </div>
          </div>
        )}

        {selectedDate && (
          <div className="mt-2">
            <div className="form-label">Plage horaire précise <span style={{ fontSize: '.75rem', fontWeight: 400, color: 'var(--text-muted)' }}>(optionnel)</span></div>
            <div className="horaires-range">
              <input type="time" min="07:00" max="22:00" step="900" value={heureDebut} onChange={e => handleHeureDebut(e.target.value)} className={heureDebut ? 'filled' : ''} />
              <span className="horaires-sep">→</span>
              <input type="time" min="07:00" max="22:00" step="900" value={heureFin} onChange={e => handleHeureFin(e.target.value)} className={heureFin ? 'filled' : ''} />
            </div>
            {horairesWarn && <div style={{ color: 'var(--danger)', fontSize: '.8rem', marginTop: '.35rem', fontWeight: 600 }}>{horairesWarn}</div>}
          </div>
        )}

        {selectedDate && (
          <div className="form-group mt-3">
            <label className="form-label">Type de réservation <span className="req">*</span></label>
            <select className="form-control" value={typeEvt} onChange={e => setTypeEvt(e.target.value)}>
              <option value="">— Choisir un type —</option>
              {typesEvt.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        )}

        {selectedDate && (
          <div className="form-row mt-3">
            <div className="form-group">
              <label className="form-label">Nombre de participants <span className="req">*</span></label>
              <input type="number" className="form-control" placeholder="Ex : 20" min="1" max={disposition === 'u' || disposition === 'classe' ? 21 : 80} value={participants} onChange={e => { const v = parseInt(e.target.value); const mx = disposition === 'u' || disposition === 'classe' ? 21 : 80; setParticipants(v > mx ? String(mx) : e.target.value); }} />
              <div className="form-hint">Capacité max : {disposition === 'u' || disposition === 'classe' ? '21 pers.' : '80 pers.'}</div>
              {dispCapWarn && <div style={{ color: 'var(--danger)', fontSize: '.82rem', marginTop: '.35rem', fontWeight: 600 }}>{dispCapWarn}</div>}
            </div>
            <div className="form-group">
              <label className="form-label">Disposition de la salle <span className="req">*</span></label>
              <div className="disposition-grid">
                {[{ val: 'u', label: 'En U', sub: '≤21 pers.' }, { val: 'classe', label: 'Salle de classe', sub: '≤21 pers.' }, { val: 'cinema', label: 'Cinéma', sub: '≤80 pers. +40 CHF' }].map(d => (
                  <div key={d.val} className={`disp-card${disposition === d.val ? ' selected' : ''}`} onClick={() => setDisp(d.val)}>
                    <div className="disp-label">{d.label}</div>
                    <div className="disp-sub">{d.sub}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
      {profils.length > 0 && (
        <div className="form-group mt-3" style={{ padding: '0 0 .5rem' }}>
          <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '.4rem' }}>
            <Icon.Star size={13} /> Profil tarifaire
            <span style={{ fontWeight: 400, fontSize: '.75rem', color: 'var(--text-muted)' }}>(optionnel)</span>
          </label>
          <select
            className="form-control"
            value={selectedProfil?.id ?? ''}
            onChange={e => {
              const id = parseInt(e.target.value);
              setSelectedProfil(profils.find(p => p.id === id) ?? null);
            }}
          >
            <option value="">— Tarif standard —</option>
            {profils.map(p => (
              <option key={p.id} value={p.id}>
                {p.nom}{p.remise_pct > 0 && !p.tarif_location_demi && !p.tarif_location_journee && !p.tarif_location_soiree
                  ? ` (−${p.remise_pct}% sur location)` : ''}
              </option>
            ))}
          </select>
          {selectedProfil?.description && (
            <div className="form-hint" style={{ marginTop: '.3rem' }}>{selectedProfil.description}</div>
          )}
        </div>
      )}
      <div className="card-footer" style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button className="btn btn-primary" onClick={step1Next}>Continuer →</button>
      </div>
    </div>
  );
}
