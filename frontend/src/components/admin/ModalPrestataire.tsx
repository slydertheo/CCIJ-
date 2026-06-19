'use client';
import { useAdmin } from '../../app/admin/_context';
import { Icon } from '@/lib/icons';

export function ModalPrestataire() {
  const { showAddPrest, setShowAddPrest, editPrest, setEditPrest, prestForm, setPrestForm, prestFormError, setPrestFormError, savePrest } = useAdmin();

  if (!showAddPrest) return null;

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
      onClick={e => { if (e.target === e.currentTarget) { setShowAddPrest(false); setEditPrest(null); } }}>
      <div style={{ background: 'white', borderRadius: 10, maxWidth: 480, width: '100%', maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 60px rgba(0,0,0,.25)' }}>
        <div style={{ padding: '1rem 1.4rem', display: 'flex', alignItems: 'center', gap: '.7rem', borderBottom: '1px solid #e5e7eb' }}>
          <span><Icon.Briefcase size={16} /></span>
          <h3 style={{ flex: 1, fontSize: .95 + 'rem', fontWeight: 800 }}>{editPrest ? 'Modifier' : 'Ajouter'} un prestataire</h3>
          <button onClick={() => { setShowAddPrest(false); setEditPrest(null); }} style={{ background: 'none', border: 'none', fontSize: '1rem', cursor: 'pointer', color: '#6b7280' }}>×</button>
        </div>
        <div style={{ overflowY: 'auto', padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '.7rem' }}>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Nom <span style={{ color: '#ef4444' }}>*</span></label>
            <input className="form-control" value={prestForm.nom ?? ''} onChange={e => setPrestForm(p => ({ ...p, nom: e.target.value }))} />
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Catégorie</label>
            <select className="form-control" value={prestForm.type ?? 'traiteur'} onChange={e => setPrestForm(p => ({ ...p, type: e.target.value }))}>
              {['traiteur', 'animation', 'technique', 'securite', 'restauration', 'audiovisuel', 'autre'].map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Email</label>
            <input className="form-control" type="email" value={prestForm.email ?? ''} onChange={e => setPrestForm(p => ({ ...p, email: e.target.value }))} />
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Téléphone</label>
            <input className="form-control" value={prestForm.tel ?? ''} onChange={e => setPrestForm(p => ({ ...p, tel: e.target.value }))} />
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Notes</label>
            <textarea className="form-control" rows={2} value={prestForm.notes ?? ''} onChange={e => setPrestForm(p => ({ ...p, notes: e.target.value }))} />
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Disponibilité</label>
            <select className="form-control" value={prestForm.disponibilite ?? 'disponible'} onChange={e => setPrestForm(p => ({ ...p, disponibilite: e.target.value, indisp_debut: e.target.value === 'disponible' ? '' : p.indisp_debut, indisp_fin: e.target.value === 'disponible' ? '' : p.indisp_fin }))}>
              <option value="disponible">Disponible</option>
              <option value="indisponible">Indisponible</option>
            </select>
          </div>
          {prestForm.disponibilite === 'indisponible' && (
            <div style={{ background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: 6, padding: '.75rem', display: 'flex', flexDirection: 'column', gap: '.6rem' }}>
              <div style={{ fontSize: '.78rem', fontWeight: 700, color: '#c2410c' }}>Période d&apos;indisponibilité</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.6rem' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Du</label>
                  <input type="date" className="form-control" value={prestForm.indisp_debut ?? ''} onChange={e => setPrestForm(p => ({ ...p, indisp_debut: e.target.value }))} />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Au <span style={{ fontSize: '.75rem', fontWeight: 400, color: 'var(--text-muted)' }}>(facultatif)</span></label>
                  <input type="date" className="form-control" value={prestForm.indisp_fin ?? ''} onChange={e => setPrestForm(p => ({ ...p, indisp_fin: e.target.value }))} />
                </div>
              </div>
            </div>
          )}
          {prestFormError && <div style={{ color: '#ef4444', fontSize: '.8rem' }}>{prestFormError}</div>}
        </div>
        <div style={{ padding: '.85rem 1.15rem', borderTop: '1px solid #e5e7eb', display: 'flex', gap: '.45rem', justifyContent: 'flex-end' }}>
          <button className="btn btn-outline btn-sm" onClick={() => { setShowAddPrest(false); setEditPrest(null); setPrestFormError(''); }}>Annuler</button>
          <button className="btn btn-primary btn-sm" onClick={savePrest}>Enregistrer</button>
        </div>
      </div>
    </div>
  );
}
