'use client';
import { useAdmin } from '../../app/admin/_context';
import { Icon } from '@/lib/icons';

export function TabPrestataires() {
  const { prestataires, setPrestForm, setEditPrest, setShowAddPrest, deletePrest, reservations } = useAdmin();
  const currentYear = new Date().getFullYear().toString();
  // Nb réservations assignées par prestataire dans l'année en cours
  const assignCount = (prestId: string) =>
    reservations.filter(r =>
      r.date?.startsWith(currentYear) &&
      r.statut !== 'annulee' &&
      (r.prestataires as string[] | undefined)?.includes(prestId)
    ).length;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '.85rem', flexWrap: 'wrap', gap: '.5rem' }}>
        <div>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '.45rem' }}><Icon.Briefcase size={15} /> Prestataires</h2>
          <p style={{ margin: '.18rem 0 0', fontSize: '.82rem', color: '#757575' }}>Gestion des partenaires et fournisseurs de services</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => { setPrestForm({ type: 'traiteur', disponibilite: 'disponible' }); setEditPrest(null); setShowAddPrest(true); }}>+ Prestataire</button>
      </div>
      {!prestataires.length ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#6b7280' }}>Aucun prestataire. Cliquez sur &quot;+ Prestataire&quot; pour en ajouter.</div>
      ) : (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '.5rem .9rem', borderBottom: '1px solid #e5e7eb', fontSize: '.8rem', color: '#6b7280' }}>
              <span><strong style={{ color: '#374151' }}>{prestataires.length}</strong> prestataire{prestataires.length > 1 ? 's' : ''} au total</span>
            </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '.83rem' }}>
              <thead>
                <tr style={{ background: '#f9fafb', borderBottom: '2px solid #e5e7eb' }}>
                  {['Prestataire', 'Catégorie', 'Email', 'Téléphone', `Assigné ${currentYear}`, 'Disponibilité', 'Actions'].map(h => (
                    <th key={h} style={{ padding: '.55rem .9rem', textAlign: 'left', fontWeight: 700, fontSize: '.73rem', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '.04em' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {prestataires.map(p => {
                  const nb = assignCount(p.id);
                  return (
                  <tr key={p.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                    <td style={{ padding: '.6rem .9rem', fontWeight: 700 }}>{p.nom}</td>
                    <td style={{ padding: '.6rem .9rem', color: '#6b7280', fontSize: '.8rem' }}>{p.type}</td>
                    <td style={{ padding: '.6rem .9rem', fontSize: '.8rem' }}>{p.email ?? '—'}</td>
                    <td style={{ padding: '.6rem .9rem', fontSize: '.8rem' }}>{p.tel ?? '—'}</td>
                    <td style={{ padding: '.6rem .9rem', textAlign: 'center' }}>
                      <span style={{ background: nb > 0 ? '#dbeafe' : '#f3f4f6', color: nb > 0 ? '#1d4ed8' : '#9ca3af', borderRadius: 999, padding: '.12rem .6rem', fontSize: '.78rem', fontWeight: 700 }}>{nb}</span>
                    </td>
                    <td style={{ padding: '.6rem .9rem' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '.2rem' }}>
                        <span style={{ padding: '.18rem .55rem', borderRadius: 999, fontSize: '.7rem', fontWeight: 700, background: p.disponibilite === 'disponible' ? '#d4f4e0' : '#fde8e8', color: p.disponibilite === 'disponible' ? '#14532d' : '#991b1b' }}>
                          {p.disponibilite === 'disponible' ? 'Disponible' : 'Indisponible'}
                        </span>
                        {p.disponibilite !== 'disponible' && (p.indisp_debut || p.indisp_fin) && (
                          <span style={{ fontSize: '.7rem', color: '#9a3412' }}>
                            {p.indisp_debut ?? '?'}{p.indisp_fin ? ` → ${p.indisp_fin}` : ' → …'}
                          </span>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: '.6rem .9rem' }}>
                      <div style={{ display: 'flex', gap: '.35rem' }}>
                        <button className="btn btn-ghost btn-sm" style={{ fontSize: '.78rem' }} onClick={() => { setEditPrest(p); setPrestForm({ ...p, indisp_debut: p.indisp_debut ?? '', indisp_fin: p.indisp_fin ?? '' }); setShowAddPrest(true); }}>Modifier</button>
                        <button className="btn btn-sm" style={{ background: '#ef4444', color: 'white', border: 'none', fontSize: '.78rem' }} onClick={() => deletePrest(p.id)}>Supprimer</button>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
