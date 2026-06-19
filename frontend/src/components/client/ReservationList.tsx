'use client';

import { calcPrix, formatMoney } from '@/lib/data';
import { useClient, MOIS_COURT, SLOT_LABEL, DISP_LABEL, getStatutLabel, isLocked, type Filter } from './ClientContext';
import { Icon } from '@/lib/icons';

export default function ReservationList() {
  const { sorted, filter, setFilter, setSelectedId, cateringOptions, getCateringPrices } = useClient();

  const filters: Array<{ key: Filter; label: string }> = [
    { key: 'all',       label: 'Toutes'      },
    { key: 'en_attente', label: 'Nouvelles'  },
    { key: 'confirmee', label: 'Confirmees'  },
    { key: 'a_facturer',  label: 'Historique'  },
  ];

  return (
    <>
      <div className="section-head">
        <h3>Mes reservations</h3>
        <span className="count">{sorted.length}</span>
        <div className="filters">
          {filters.map(f => (
            <button
              key={f.key}
              className={`filter-btn${filter === f.key ? ' active' : ''}`}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="res-list">
        {!sorted.length ? (
          <div className="empty-state">
            <div className="empty-state-icon"><Icon.ClipboardList size={48} /></div>
            <h3>Aucune reservation trouvee</h3>
            <p>Aucune reservation ne correspond a ce filtre.</p>
          </div>
        ) : sorted.map(r => {
          const d = new Date(r.date + 'T00:00');
          const { label, cls } = getStatutLabel(r.statut);
          const { total } = calcPrix(
            { creneaux: r.creneaux, disposition: r.disposition, participants: r.participants, catering: r.catering, supplements: r.supplements },
            getCateringPrices()
          );
          return (
            <div key={r.id} className="res-card" onClick={() => setSelectedId(r.id)}>
              <div className="res-card-inner">
                <div className="res-date-col">
                  <div className="res-date-day">{d.getDate()}</div>
                  <div className="res-date-mon">{MOIS_COURT[d.getMonth()]}</div>
                  <div className="res-date-year">{d.getFullYear()}</div>
                </div>
                <div className="res-body">
                  <div className="res-top">
                    <span className={`badge ${cls}`}>{label}</span>
                    <span className="res-id">{r.id}</span>
                    {isLocked(r) && <span className="badge badge-grey" style={{ fontSize: '.7rem' }}>Verrouille</span>}
                  </div>
                  <div className="res-title">{r.client?.societe || r.client?.nom} — {r.participants} participants</div>
                  <div className="res-meta">
                    <span>Salle de l&apos;Avenir, Delemont</span>
                    <span>{DISP_LABEL[r.disposition] ?? r.disposition}</span>
                    {r.catering?.length > 0 && <span>{r.catering.length} prestation(s)</span>}
                  </div>
                  <div className="slot-pills">
                    {r.creneaux.map(c => <span key={c} className="slot-pill">{SLOT_LABEL[c] ?? c}</span>)}
                  </div>
                </div>
                <div className="res-right">
                  <div>
                    <div className="res-total">{formatMoney(total)}</div>
                    <div className="res-total-label">TTC estimé</div>
                  </div>
                  <span style={{ fontSize: '.75rem', color: 'var(--text-muted)' }}>Voir →</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
