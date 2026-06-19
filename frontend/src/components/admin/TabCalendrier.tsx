'use client';
import { formatMoney } from '@/lib/data';
import { MOIS_FR } from '@/lib/data';
import { useAdmin } from '../../app/admin/_context';
import { STATUT_CONFIG, SLOT_LABEL, sortCreneaux } from '../../app/admin/_types';
import { addMonths } from '../../app/admin/_types';

export function TabCalendrier() {
  const {
    reservations, calYear, calMonth, setCalYear, setCalMonth,
    calSelected, setCalSelected, setDetailRes, setCreneauModal, setExterneModal,
    renderCalendarGrid, getTotal,
  } = useAdmin();

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', minHeight: 'calc(100vh - 155px)' }}>
      <div className="card-header">
        <button className="btn btn-ghost btn-sm" onClick={() => { const [y, m] = addMonths(calYear, calMonth, -1); setCalYear(y); setCalMonth(m); }}>◀</button>
        <h3 style={{ flex: 1, textAlign: 'center' }}>{MOIS_FR[calMonth - 1]} {calYear}</h3>
        <button className="btn btn-ghost btn-sm" onClick={() => { const [y, m] = addMonths(calYear, calMonth, 1); setCalYear(y); setCalMonth(m); }}>▶</button>
        <button className="btn btn-primary btn-sm" style={{ fontSize: '.8rem' }} onClick={() => setCreneauModal(true)}>+ Réservation interne</button>
        <button className="btn btn-sm" style={{ background: '#B5121B', color: 'white', border: 'none', fontSize: '.8rem' }} onClick={() => setExterneModal(true)}>+ Réservation externe</button>
      </div>
      <div className="card-body">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 2, marginBottom: 4 }}>
          {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map(d => (
            <div key={d} style={{ textAlign: 'center', fontSize: '.7rem', fontWeight: 700, color: '#6b7280', padding: '.2rem' }}>{d}</div>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 3 }}>
          {renderCalendarGrid()}
        </div>
        {calSelected && (() => {
          const dayRes = reservations.filter(r => r.date === calSelected && r.statut !== 'annulee');
          return dayRes.length > 0 ? (
            <div style={{ marginTop: '1rem', borderTop: '1px solid #e5e7eb', paddingTop: '1rem' }}>
              <div style={{ fontWeight: 700, fontSize: '.88rem', color: '#B5121B', marginBottom: '.65rem' }}>
                {new Date(calSelected + 'T00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
              </div>
              {dayRes.map(r => (
                <div key={r.id} style={{ fontSize: '.82rem', padding: '.45rem .7rem', background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 6, marginBottom: '.35rem', display: 'flex', alignItems: 'center', gap: '.6rem', cursor: 'pointer' }} onClick={() => setDetailRes(r)}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: STATUT_CONFIG[r.statut]?.color ?? '#999', flexShrink: 0 }} />
                  <span style={{ fontWeight: 700 }}>{r.id}</span>
                  <span>{r.client?.prenom} {r.client?.nom}</span>
                  <span style={{ color: '#6b7280', marginLeft: 'auto' }}>{sortCreneaux(r.creneaux ?? []).map(c => SLOT_LABEL[c]).join(' + ')}</span>
                  <span style={{ color: '#B5121B', fontWeight: 700 }}>{formatMoney(getTotal(r))}</span>
                </div>
              ))}
            </div>
          ) : <div style={{ marginTop: '1rem', color: '#6b7280', fontSize: '.83rem', fontStyle: 'italic' }}>Aucune réservation ce jour.</div>;
        })()}
        <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem', fontSize: '.7rem', color: '#6b7280' }}>
          {[['#d4f4e0', 'Disponible'], ['#fdf2d6', 'Partiel'], ['#fde8e8', 'Complet'], ['#daeeff', 'Interne']].map(([bg, l]) => (
            <span key={l} style={{ display: 'flex', alignItems: 'center', gap: '.3rem' }}><span style={{ width: 10, height: 10, borderRadius: 2, background: bg, border: '1px solid #ddd' }} />{l}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
