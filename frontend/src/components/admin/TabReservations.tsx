'use client';
import { formatDate, formatMoney } from '@/lib/data';
import { useAdmin } from '../../app/admin/_context';
import { STATUT_CONFIG, SLOT_LABEL, DISP_LABEL, MOIS_COURT, sortCreneaux } from '../../app/admin/_types';
import { Icon } from '@/lib/icons';

export function TabReservations() {
  const {
    reservations, filteredRes, pending, facturee,
    sortMode, setSortMode, viewFilter, setViewFilter,
    filterStatut, setFilterStatut, filterType, setFilterType,
    filterDate, setFilterDate, filterSearch, setFilterSearch,
    setDetailRes, doAction, getTotal, setChoiceModal, openPlanning, setActiveTab, setPreBillRes,
  } = useAdmin();

  const todayStr2 = new Date().toISOString().slice(0, 10);
  const monthEnd2 = new Date(); monthEnd2.setDate(1); monthEnd2.setMonth(monthEnd2.getMonth() + 1); monthEnd2.setDate(0);
  const monthEndStr = monthEnd2.toISOString().slice(0, 10);
  const aVenir = reservations.filter(r => r.statut !== 'annulee' && r.statut !== 'a_facturer' && r.statut !== 'cloturee' && r.date >= todayStr2);
  const aConfirmer = reservations.filter(r => r.statut === 'en_attente');
  const aFacturer = reservations.filter(r => r.statut === 'confirmee' && !r.facture_num);
  const prochaine = [...aVenir].sort((a, b) => (a.date || '').localeCompare(b.date || ''))[0];
  const prochaineMois = [...aVenir].filter(r => r.date <= monthEndStr).sort((a, b) => (a.date || '').localeCompare(b.date || ''))[0];

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(155px,1fr))', gap: '.7rem', marginBottom: '1.1rem' }}>
        {[
          { val: aVenir.length,      label: 'Événements à venir',      sub: `${aConfirmer.length} à confirmer`, color: 'var(--text)' },
          { val: aFacturer.length,   label: 'À facturer',               sub: `${facturee.length} facturée(s)`,  color: '#E65100' },
          { val: prochaine ? prochaine.date.slice(8) + '/' + prochaine.date.slice(5, 7) : '—', label: 'Prochaine réservation', sub: prochaine ? `${prochaine.client?.prenom} ${prochaine.client?.nom}` : 'Aucune à venir', color: '#B5121B' },
          { val: prochaineMois ? prochaineMois.date.slice(8) + '/' + prochaineMois.date.slice(5, 7) : '—', label: 'Proch. du mois', sub: prochaineMois ? `${prochaineMois.client?.prenom} ${prochaineMois.client?.nom}` : 'Aucune ce mois', color: '#B5121B' },
        ].map((k, i) => (
          <div key={i} className="tab-kpi-box">
            <div className="tkv" style={{ color: k.color }}>{k.val}</div>
            <div className="tkl">{k.label}</div>
            {k.sub && <div className="tks text-muted">{k.sub}</div>}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '.85rem', flexWrap: 'wrap', gap: '.5rem' }}>
        <div className="page-header-text">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '.45rem' }}><Icon.ClipboardList size={15} /> Tableau de bord</h2>
          <p>Réservations actives et actions en cours</p>
        </div>
        <div style={{ display: 'flex', gap: '.5rem' }}>
          <button className="btn btn-sm" style={{ background: '#B5121B', color: '#fff', border: 'none' }} onClick={() => { setActiveTab('calendrier'); setChoiceModal(true); }}>+ Nouvelle réservation</button>
          <button className="btn btn-primary" onClick={openPlanning} title="Mon planning" style={{ display: 'flex', alignItems: 'center' }}>
            <svg xmlns="http://www.w3.org/2000/svg" height="18px" viewBox="0 -960 960 960" width="18px" fill="currentColor"><path d="M200-80q-33 0-56.5-23.5T120-160v-560q0-33 23.5-56.5T200-800h40v-80h80v80h320v-80h80v80h40q33 0 56.5 23.5T840-720v560q0 33-23.5 56.5T760-80H200Zm0-80h560v-400H200v400Zm0-480h560v-80H200v80Zm0 0v-80 80Z" /></svg>
          </button>
        </div>
      </div>
      <div style={{ display: 'flex', gap: '.4rem', flexWrap: 'wrap', marginBottom: '.75rem', alignItems: 'center' }}>
        <span style={{ fontSize: '.74rem', color: '#6b7280', fontWeight: 600 }}>Tri :</span>
        {(['asc', 'desc'] as const).map(m => (
          <button key={m} onClick={() => setSortMode(m)} style={{ padding: '.28rem .7rem', borderRadius: 999, border: `1.5px solid ${sortMode === m ? '#B5121B' : '#e5e7eb'}`, background: sortMode === m ? '#B5121B' : 'white', color: sortMode === m ? 'white' : '#6b7280', fontWeight: 600, fontSize: '.73rem', cursor: 'pointer' }}>
            {m === 'asc' ? 'Plus proches' : 'Plus lointaines'}
          </button>
        ))}
        <div style={{ width: 1, height: 16, background: '#e5e7eb', margin: '0 .15rem' }} />
        <span style={{ fontSize: '.74rem', color: '#6b7280', fontWeight: 600 }}>Vue :</span>
        {[{ k: 'all', l: 'Toutes' }, { k: 'urgences', l: 'Urgences' }, { k: 'facturee', l: 'Facturées' }, { k: 'passees', l: 'Passées' }].map(({ k, l }) => (
          <button key={k} onClick={() => setViewFilter(k)} style={{ padding: '.28rem .7rem', borderRadius: 999, border: `1.5px solid ${viewFilter === k ? '#B5121B' : '#e5e7eb'}`, background: viewFilter === k ? '#B5121B' : 'white', color: viewFilter === k ? 'white' : '#6b7280', fontWeight: 600, fontSize: '.73rem', cursor: 'pointer' }}>{l}</button>
        ))}
      </div>
      <div style={{ display: 'flex', gap: '.65rem', marginBottom: '.9rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <select className="form-control" style={{ maxWidth: 175, fontSize: '.83rem' }} value={filterStatut} onChange={e => setFilterStatut(e.target.value)}>
          <option value="">Tous les statuts</option>
          {Object.entries(STATUT_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select className="form-control" style={{ maxWidth: 175, fontSize: '.83rem' }} value={filterType} onChange={e => setFilterType(e.target.value)}>
          <option value="">Tous les types</option>
          <option value="externe">Clients externes</option>
          <option value="interne">Clients internes</option>
        </select>
        <input type="date" className="form-control" style={{ maxWidth: 155, fontSize: '.83rem' }} value={filterDate} onChange={e => setFilterDate(e.target.value)} />
        <input type="text" className="form-control" style={{ maxWidth: 210, fontSize: '.83rem' }} placeholder="Rechercher…" value={filterSearch} onChange={e => setFilterSearch(e.target.value)} />
        <button className="btn btn-ghost btn-sm" onClick={() => { setFilterStatut(''); setFilterType(''); setFilterDate(''); setFilterSearch(''); }}>× Effacer</button>
        <span style={{ marginLeft: 'auto', fontSize: '.8rem', color: '#6b7280' }}>{filteredRes.length} réservation(s)</span>
      </div>
      {filteredRes.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#6b7280' }}>Aucune réservation correspondante.</div>
      ) : filteredRes.map(r => {
        const sc = STATUT_CONFIG[r.statut] ?? { label: r.statut, color: '#999' };
        const d = r.date ? new Date(r.date + 'T00:00') : null;
        return (
          <div key={r.id} style={{ background: '#FFFFFF', border: '1px solid #DCDCDC', borderRadius: 3, padding: '1rem 1.1rem', marginBottom: '.6rem', display: 'flex', alignItems: 'flex-start', gap: '.85rem', boxShadow: '0 1px 3px rgba(0,0,0,.07)' }}>
            {d && <div style={{ background: '#B5121B', color: 'white', borderRadius: 6, padding: '.35rem .55rem', textAlign: 'center', minWidth: 42, flexShrink: 0 }}>
              <div style={{ fontSize: '1.15rem', fontWeight: 900, lineHeight: 1 }}>{d.getDate()}</div>
              <div style={{ fontSize: '.58rem', opacity: .8 }}>{MOIS_COURT[d.getMonth()]}</div>
            </div>}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '.4rem', flexWrap: 'wrap', marginBottom: '.2rem' }}>
                <span style={{ fontWeight: 700, fontSize: '.92rem' }}>{r.client?.prenom} {r.client?.nom}</span>
                {r.client?.societe && <span style={{ fontSize: '.78rem', color: '#757575' }}>{r.client.societe}</span>}
                <span style={{ padding: '.18rem .55rem', borderRadius: 999, fontSize: '.7rem', fontWeight: 700, background: sc.color + '22', color: sc.color }}>{sc.label}</span>
                {r.type_client === 'externe' ? <span className="priority-ext">⚡ Externe</span> : <span className="priority-int">Interne</span>}
              </div>
              <div style={{ fontSize: '.76rem', color: '#6b7280', display: 'flex', flexWrap: 'wrap', gap: '.25rem .65rem' }}>
                <span>{formatDate(r.date)}</span>
                <span>{sortCreneaux(r.creneaux ?? []).map(c => SLOT_LABEL[c]).join(' + ')}</span>
                <span>{r.participants} pers.</span>
                <span>{DISP_LABEL[r.disposition]}</span>
                <span style={{ color: '#B5121B', fontWeight: 700 }}>{formatMoney(getTotal(r))}</span>
                {r.facture_num && <span style={{ color: '#16a34a' }}>{r.facture_num}</span>}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '.35rem', flexWrap: 'wrap', flexShrink: 0 }}>
              <button className="btn btn-ghost btn-sm" onClick={() => setDetailRes(r)}>Détail</button>
              {r.statut === 'en_attente' && <>
                <button className="btn btn-sm" style={{ background: '#2E7D32', color: 'white', border: 'none', fontSize: '.78rem' }} onClick={() => doAction(r.id, 'confirm')}>Confirmer</button>
                <button className="btn btn-ghost btn-sm" style={{ fontSize: '.78rem', color: '#C62828' }} onClick={() => doAction(r.id, 'refuse')}>Refuser</button>
              </>}
              {r.statut === 'confirmee' && <>
                <button className="btn btn-primary btn-sm" style={{ fontSize: '.78rem' }} onClick={() => setPreBillRes(r)}>Facturer</button>
                <button className="btn btn-ghost btn-sm" style={{ fontSize: '.78rem', color: '#C62828' }} onClick={() => doAction(r.id, 'cancel')}>Annuler</button>
              </>}
              {r.statut === 'en_cours' && <button className="btn btn-sm" style={{ background: '#8b5cf6', color: 'white', border: 'none', fontSize: '.78rem' }} onClick={() => doAction(r.id, 'terminate')}>Terminer</button>}
              {r.statut === 'a_facturer' && <>
                <button className="btn btn-primary btn-sm" style={{ fontSize: '.78rem' }} onClick={() => setPreBillRes(r)}>Facturer</button>
                <button className="btn btn-sm" style={{ background: '#2E7D32', color: 'white', border: 'none', fontSize: '.78rem' }} onClick={() => doAction(r.id, 'close')}>Clôturer</button>
              </>}
              {r.statut === 'facturee' && <>
                <button className="btn btn-sm" style={{ background: '#2E7D32', color: 'white', border: 'none', fontSize: '.78rem' }} onClick={() => doAction(r.id, 'close')}>Clôturer</button>
                <button className="btn btn-sm" style={{ background: '#f97316', color: 'white', border: 'none', fontSize: '.78rem' }} onClick={() => doAction(r.id, 'relance')}>Relance</button>
              </>}
              {r.statut === 'relance' && <>
                <button className="btn btn-sm" style={{ background: '#2E7D32', color: 'white', border: 'none', fontSize: '.78rem' }} onClick={() => doAction(r.id, 'close')}>Paiement reçu</button>
              </>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
