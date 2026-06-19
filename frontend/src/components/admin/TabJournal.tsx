'use client';
import { useState } from 'react';
import { apiFetch } from '@/lib/data';
import { useAdmin } from '../../app/admin/_context';
import { JOURNAL_CHIP, fmtDetail } from '../../app/admin/_types';
import { Icon } from '@/lib/icons';

export function TabJournal() {
  const {
    journal, setJournal, reservations, setDetailRes,
    journalFilter, setJournalFilter, journalSearch, setJournalSearch,
  } = useAdmin();
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [loadDone, setLoadDone] = useState(false);

  const filtered = journal.filter(j => {
    if (journalFilter && j.action !== journalFilter) return false;
    if (journalSearch) {
      const s = journalSearch.toLowerCase();
      return j.action?.toLowerCase().includes(s) || (j.acteur ?? '').toLowerCase().includes(s) || fmtDetail(j.detail).toLowerCase().includes(s) || (j.reservation_id ?? '').toLowerCase().includes(s);
    }
    return true;
  });

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '.9rem', flexWrap: 'wrap', gap: '.5rem' }}>
        <div>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '.45rem' }}><Icon.ClipboardList size={15} /> Journal d&apos;audit</h2>
          <p style={{ margin: '.18rem 0 0', fontSize: '.82rem', color: '#6b7280' }}>Traçabilité de toutes les actions métier</p>
        </div>
        <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <select className="form-control" style={{ maxWidth: 235, fontSize: '.8rem' }} value={journalFilter} onChange={e => setJournalFilter(e.target.value)}>
            <option value="">Toutes les actions</option>
            <option value="reservation:created">Créations réservation</option>
            <option value="reservation:updated">Modifications réservation</option>
            <option value="reservation:cancelled">Annulations</option>
            <option value="config:updated">Paramètres</option>
            <option value="prestataire:created">Prestataires ajoutés</option>
            <option value="prestataire:updated">Prestataires modifiés</option>
            <option value="prestataire:deleted">Prestataires supprimés</option>
          </select>
          <input type="text" className="form-control" style={{ maxWidth: 190, fontSize: '.8rem' }} placeholder="Rechercher…" value={journalSearch} onChange={e => setJournalSearch(e.target.value)} />
          <button className="btn btn-outline btn-sm" style={{ fontSize: '.8rem' }} onClick={() => {
            setLoadErr(null);
            apiFetch<{ entries: unknown[] }>('/journal')
              .then(d => { const arr = Array.isArray((d as unknown as { entries?: unknown[] }).entries) ? (d as unknown as { entries: typeof journal }).entries : []; setJournal(arr); setLoadDone(true); })
              .catch(e => { setLoadErr((e as Error).message); setLoadDone(true); });
          }}>Actualiser</button>
        </div>
      </div>
      <div className="card">
        {loadErr ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: '#ef4444', fontSize: '.85rem' }}>Erreur : {loadErr}</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: '#6b7280', fontSize: '.85rem' }}>{!loadDone && journal.length === 0 ? 'Chargement du journal…' : journal.length === 0 ? 'Aucune entrée dans le journal.' : 'Aucune entrée correspondante.'}</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '.8rem' }}>
              <thead>
                <tr style={{ background: '#f9fafb', borderBottom: '2px solid #e5e7eb' }}>
                  {['Date', 'Action', 'Acteur', 'Réservation', 'Détails'].map(h => (
                    <th key={h} style={{ padding: '.5rem .85rem', textAlign: 'left', fontWeight: 700, fontSize: '.72rem', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '.04em' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, 100).map(j => (
                  <tr key={j.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                    <td style={{ padding: '.45rem .85rem', color: '#6b7280', whiteSpace: 'nowrap', fontSize: '.75rem' }}>{new Date(j.cree_le).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</td>
                    <td style={{ padding: '.45rem .85rem' }}>{(() => { const c = JOURNAL_CHIP[j.action]; return c ? <span style={{ padding: '.18rem .55rem', borderRadius: 99, fontSize: '.7rem', fontWeight: 700, background: c.bg, color: c.color, whiteSpace: 'nowrap' }}>{c.label}</span> : <span style={{ fontSize: '.75rem', fontWeight: 600 }}>{j.action}</span>; })()}</td>
                    <td style={{ padding: '.45rem .85rem' }}>{j.acteur ?? '—'}</td>
                    <td style={{ padding: '.45rem .85rem' }}>{j.reservation_id
                      ? <a href="#" style={{ color: '#B5121B', fontWeight: 600 }} onClick={e => { e.preventDefault(); const r = reservations.find(x => x.id === j.reservation_id); if (r) setDetailRes(r); }}>{j.reservation_id}</a>
                      : '—'}</td>
                    <td style={{ padding: '.45rem .85rem', color: '#6b7280', fontSize: '.75rem', maxWidth: 280 }}>{fmtDetail(j.detail)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
