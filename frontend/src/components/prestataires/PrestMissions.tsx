'use client';

import { usePrestataires, MOIS_COURT, SLOT_LABEL, DISP_LABEL } from './PrestContext';

const STATS = [
  { icon: '&#128203;', label: 'À venir',       key: 'upcoming' as const, color: '#fef3c7', tc: '#92400e' },
  { icon: '&#128194;', label: 'Historique',     key: 'history'  as const, color: '#dbeafe', tc: '#1e40af' },
  { icon: '&#128197;', label: 'Cette semaine',  key: 'weekRes'  as const, color: '#d4f4e0', tc: '#065f46' },
];

const DOCS = [
  { icon: '&#128203;', title: 'Cahier des charges prestataires 2026', sub: 'PDF · Mis à jour le 15 janvier 2026' },
  { icon: '&#127869;&#65039;', title: 'Brochure tarifs & forfaits CJ 2026', sub: 'PDF · Référence tarifaire officielle' },
  { icon: '&#9997;&#65039;', title: 'Modèle de devis prestataire', sub: 'DOCX · Modèle à compléter pour chaque mission' },
];

export default function PrestMissions() {
  const { upcoming, history, weekRes } = usePrestataires();
  const vals = { upcoming: upcoming.length, history: history.length, weekRes: weekRes.length };

  return (
    <>
      {/* Stats */}
      <div className="prest-stats">
        {STATS.map(s => (
          <div key={s.key} className="prest-stat-card">
            <div className="prest-stat-icon" style={{ background: s.color }}
              dangerouslySetInnerHTML={{ __html: s.icon }} />
            <div>
              <div className="prest-stat-val" style={{ color: s.tc }}>{vals[s.key]}</div>
              <div className="prest-stat-label">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Upcoming missions */}
      <div className="card mb-2">
        <div className="card-header">
          <span>&#128203;</span>
          <h3>Prochaines missions propos&#233;es</h3>
          <span className="badge badge-yellow">{upcoming.length}</span>
        </div>
        <div className="card-body">
          {!upcoming.length
            ? <div style={{ color: 'var(--text-muted)', fontSize: '.85rem', fontStyle: 'italic' }}>Aucune mission &#224; venir.</div>
            : upcoming.map(r => {
              const d = new Date(r.date + 'T00:00');
              return (
                <div key={r.id} className="prest-mission-row">
                  <div className="prest-mission-date">
                    <div className="day">{d.getDate()}</div>
                    <div className="mon">{MOIS_COURT[d.getMonth()]}</div>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: '.95rem', marginBottom: '.25rem' }}>
                      {r.id} &#8212; {r.client?.societe ?? r.client?.nom}
                    </div>
                    <div style={{ fontSize: '.78rem', color: 'var(--text-muted)', display: 'flex', flexWrap: 'wrap', gap: '.3rem .8rem' }}>
                      <span>&#128336; {r.creneaux.map(c => SLOT_LABEL[c]).join(' + ')}</span>
                      <span>&#129681; {DISP_LABEL[r.disposition] ?? r.disposition}</span>
                      <span>&#128101; {r.participants} pers.</span>
                    </div>
                  </div>
                  <span className={`badge ${r.statut === 'confirmee' ? 'badge-success' : 'badge-warning'}`}>
                    {r.statut === 'confirmee' ? 'Confirm\u00E9e' : 'En attente'}
                  </span>
                </div>
              );
            })
          }
        </div>
      </div>

      {/* Documents */}
      <div className="card">
        <div className="card-header"><span>&#128196;</span><h3>Documents partag&#233;s</h3></div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '.65rem' }}>
          {DOCS.map((d, i) => (
            <div key={i} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <span style={{ fontSize: '1.4rem' }} dangerouslySetInnerHTML={{ __html: d.icon }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: '.88rem' }}>{d.title}</div>
                <div style={{ fontSize: '.75rem', color: 'var(--text-muted)', marginTop: '.15rem' }}>{d.sub}</div>
              </div>
              <button className="btn btn-outline btn-sm">&#11015;&#65039;</button>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
