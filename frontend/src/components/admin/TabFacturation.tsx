'use client';
import { formatMoney } from '@/lib/data';
import { useAdmin } from '../../app/admin/_context';
import { SLOT_LABEL, sortCreneaux } from '../../app/admin/_types';

export function TabFacturation() {
  const { reservations, confirmed, facturee, getTotal, doAction, setPreBillRes } = useAdmin();

  const aFact2 = reservations.filter(r => r.statut === 'facturee');
  const factOK = reservations.filter(r => r.facture_num && r.statut !== 'annulee');
  const caFact = factOK.reduce((s, r) => s + getTotal(r), 0);
  const caEnCours = aFact2.reduce((s, r) => s + getTotal(r), 0);
  const sansFacture = reservations.filter(r => r.statut === 'confirmee' && !r.facture_num);

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.7rem', marginBottom: '1.1rem' }}>
        <div className="tab-kpi-box">
          <div className="tkv" style={{ color: '#2E7D32' }}>{formatMoney(caFact)}</div>
          <div className="tkl">CA Total Facturé</div>
          <div className="tks text-muted">{factOK.length} facture(s)</div>
        </div>
        <div className="tab-kpi-box">
          <div className="tkv" style={{ color: '#E65100' }}>{formatMoney(sansFacture.reduce((s, r) => s + getTotal(r), 0))}</div>
          <div className="tkl">À facturer</div>
          <div className="tks text-muted">{sansFacture.length} réservation(s)</div>
        </div>
      </div>
      <div className="card mb-2">
        <div className="card-header"><h3>À facturer</h3><span className="badge badge-yellow">{confirmed.length}</span></div>
        <div className="card-body">
          {!confirmed.length ? <div style={{ color: '#6b7280', fontStyle: 'italic', fontSize: '.85rem' }}>Aucune réservation confirmée à facturer.</div>
            : confirmed.map(r => (
              <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: '.85rem', padding: '.7rem .85rem', border: '1px solid #e5e7eb', borderRadius: 6, marginBottom: '.45rem', background: '#f9fafb' }}>
                <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#f59e0b', flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: '.85rem' }}>{r.client?.societe ?? `${r.client?.prenom} ${r.client?.nom}`}</div>
                  <div style={{ fontSize: '.72rem', color: '#6b7280' }}>{r.id} · {new Date(r.date + 'T00:00').toLocaleDateString('fr-FR')} · {sortCreneaux(r.creneaux ?? []).map(c => SLOT_LABEL[c]).join(' + ')}</div>
                </div>
                <div style={{ fontWeight: 800, color: '#B5121B', fontSize: '.9rem' }}>{formatMoney(getTotal(r))}</div>
                <button className="btn btn-primary btn-sm" onClick={() => setPreBillRes(r)}>Facturer</button>
              </div>
            ))}
        </div>
      </div>
      <div className="card">
        <div className="card-header"><h3>Factures enregistrées</h3><span className="badge badge-success">{facturee.length}</span></div>
        <div className="card-body">
          {!facturee.length ? <div style={{ color: '#6b7280', fontStyle: 'italic', fontSize: '.85rem' }}>Aucune facture enregistrée.</div>
            : facturee.map(r => (
              <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: '.85rem', padding: '.7rem .85rem', border: '1px solid #e5e7eb', borderRadius: 6, marginBottom: '.45rem', background: '#f9fafb' }}>
                <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#16a34a', flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: '.85rem' }}>{r.client?.societe ?? `${r.client?.prenom} ${r.client?.nom}`}</div>
                  <div style={{ fontSize: '.72rem', color: '#6b7280' }}>{r.id} · {new Date(r.date + 'T00:00').toLocaleDateString('fr-FR')} · {r.facture_num}</div>
                </div>
                <div style={{ fontWeight: 800, color: '#16a34a', fontSize: '.9rem' }}>{formatMoney(getTotal(r))}</div>
                <button className="btn btn-sm" style={{ background: '#16a34a', color: 'white', border: 'none', fontSize: '.78rem' }} onClick={() => doAction(r.id, 'close')}>Clôturer</button>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
