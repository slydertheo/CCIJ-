'use client';
import { DEFAULT_CATERING_OPTIONS } from '@/lib/data';
import { useAdmin } from '../../app/admin/_context';
import { INTERNE_SUPPLEMENTS, getHoraireRange } from '../../app/admin/_types';

export function ModalCreneauInterne() {
  const {
    creneauModal, creneauStep, setCreneauStep, creneauError,
    creneauForm, setCreneauForm, closeCreneauModal, creneauNextStep, submitCreneauInterne,
    typesEvt, config,
  } = useAdmin();

  if (!creneauModal) return null;

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }} onClick={e => { if (e.target === e.currentTarget) closeCreneauModal(); }}>
      <div style={{ background: 'white', borderRadius: 'var(--radius)', maxWidth: 680, width: '95vw', maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 8px 40px rgba(0,0,0,.25)' }}>
        <div style={{ padding: '1rem 1.4rem .75rem', borderBottom: '1px solid var(--border)', background: 'var(--bg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '.6rem' }}>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Nouvelle réservation interne</h3>
            <button className="btn btn-ghost btn-sm" onClick={closeCreneauModal}>×</button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem' }}>
            {([1, 2] as const).map((n, idx) => (
              <div key={n} style={{ display: 'contents' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '.4rem', cursor: 'pointer' }} onClick={() => { if (n === 2 && creneauStep === 1) return; setCreneauStep(n); }}>
                  <div style={{ width: 26, height: 26, borderRadius: '50%', background: creneauStep >= n ? '#B5121B' : '#DCDCDC', color: creneauStep >= n ? 'white' : '#757575', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '.78rem', flexShrink: 0 }}>{n}</div>
                  <span style={{ fontSize: '.78rem', fontWeight: creneauStep === n ? 700 : 400, color: creneauStep === n ? '#B5121B' : '#757575' }}>{n === 1 ? 'Date & créneaux' : 'Prestations'}</span>
                </div>
                {idx === 0 && <div style={{ flex: 1, height: 2, background: '#DCDCDC', borderRadius: 2, margin: '0 .25rem' }} />}
              </div>
            ))}
          </div>
        </div>

        <div style={{ overflowY: 'auto', maxHeight: 'calc(90vh - 180px)', padding: '1.1rem 1.4rem' }}>
          {creneauStep === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '.85rem' }}>
              <div className="form-group">
                <label className="form-label">Titre de l&apos;événement <span className="req">*</span></label>
                <input className="form-control" placeholder="Réunion équipe, Formation interne…" value={creneauForm.titre} onChange={e => setCreneauForm(f => ({ ...f, titre: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Responsable</label>
                <input className="form-control" placeholder="Prénom Nom" value={creneauForm.responsable} onChange={e => setCreneauForm(f => ({ ...f, responsable: e.target.value }))} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.75rem' }}>
                <div className="form-group">
                  <label className="form-label">Date <span className="req">*</span></label>
                  <input type="date" className="form-control" value={creneauForm.date} onChange={e => setCreneauForm(f => ({ ...f, date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Participants</label>
                  <input type="number" className="form-control" min={1} max={80} placeholder="10" value={creneauForm.participants || ''} onChange={e => setCreneauForm(f => ({ ...f, participants: parseInt(e.target.value) || 1 }))} />
                  <div className="form-hint">Capacité max : 21 pers. (En U / Classe) ou 80 pers. (Cinéma)</div>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Créneaux <span className="req">*</span></label>
                <div className="slot-selector">
                  {[{ k: 'matin', l: 'Matin', t: '07h–13h' }, { k: 'aprem', l: 'Après-midi', t: '13h–18h' }, { k: 'soiree', l: 'Soirée', t: '18h–22h' }].map(({ k, l, t }) => (
                    <div key={k} className={`slot-btn${creneauForm.creneaux.includes(k) ? ' slot-selected' : ''}`}
                      onClick={() => setCreneauForm(f => { const c2 = f.creneaux.includes(k) ? f.creneaux.filter(c => c !== k) : [...f.creneaux, k]; const r = getHoraireRange(c2); return { ...f, creneaux: c2, heureDebut: c2.length ? r.min : '', heureFin: c2.length ? r.max : '' }; })}>
                      {l}<span className="slot-time">{t}</span>
                    </div>
                  ))}
                  <div className={`slot-btn slot-btn-full${(creneauForm.creneaux.includes('matin') && creneauForm.creneaux.includes('aprem')) ? ' slot-selected' : ''}`}
                    onClick={() => {
                      const full = creneauForm.creneaux.includes('matin') && creneauForm.creneaux.includes('aprem');
                      setCreneauForm(f => { const c2 = full ? f.creneaux.filter(c => c !== 'matin' && c !== 'aprem') : [...new Set([...f.creneaux, 'matin', 'aprem'])]; const r = getHoraireRange(c2); return { ...f, creneaux: c2, heureDebut: c2.length ? r.min : '', heureFin: c2.length ? r.max : '' }; });
                    }}>
                    Journée complète<span className="slot-time">Matin + Après-midi</span>
                  </div>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Plage horaire précise <span style={{ fontSize: '.76rem', fontWeight: 400, color: 'var(--text-muted)' }}>(optionnel)</span></label>
                <div className="horaires-range">
                  <input type="time" min={getHoraireRange(creneauForm.creneaux).min} max={getHoraireRange(creneauForm.creneaux).max} step={900} placeholder="Début" value={creneauForm.heureDebut} onChange={e => setCreneauForm(f => ({ ...f, heureDebut: e.target.value }))} />
                  <span className="horaires-sep">→</span>
                  <input type="time" min={getHoraireRange(creneauForm.creneaux).min} max={getHoraireRange(creneauForm.creneaux).max} step={900} placeholder="Fin" value={creneauForm.heureFin} onChange={e => setCreneauForm(f => ({ ...f, heureFin: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Type d&apos;événement</label>
                <select className="form-control" value={creneauForm.typeEvt} onChange={e => setCreneauForm(f => ({ ...f, typeEvt: e.target.value }))}>
                  <option value="">— Choisir —</option>
                  {(typesEvt.length ? typesEvt : ["Séance d'information", 'Conférence', 'Formation', "Réunion d'équipe", 'Atelier', 'Autre']).map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Disposition</label>
                <div className="disposition-grid">
                  {[{ v: 'u', label: 'En U', sub: '≤ 21 pers.' }, { v: 'classe', label: 'Classe', sub: '≤ 21 pers.' }, { v: 'cinema', label: 'Cinéma', sub: '≤ 80 pers.' }].map(d => (
                    <div key={d.v} className={`disp-card${creneauForm.disposition === d.v ? ' selected' : ''}`} onClick={() => setCreneauForm(f => ({ ...f, disposition: d.v }))}>
                      <div style={{ fontSize: '.72rem', fontWeight: 700 }}>{d.label}</div>
                      <div style={{ fontSize: '.65rem', color: 'var(--text-muted)' }}>{d.sub}</div>
                    </div>
                  ))}
                </div>
              </div>
              {creneauError && <div style={{ color: 'var(--danger)', fontSize: '.82rem', fontWeight: 600 }}>{creneauError}</div>}
            </div>
          )}

          {creneauStep === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <div className="form-section-title">Restauration &amp; pauses</div>
                <div className="catering-grid">
                  {(Array.isArray(config.catering_options) && config.catering_options.length ? config.catering_options : DEFAULT_CATERING_OPTIONS).map(o => (
                    <div key={o.id} className={`cater-card${creneauForm.catering.includes(o.id) ? ' selected' : ''}`}
                      onClick={() => setCreneauForm(f => ({ ...f, catering: f.catering.includes(o.id) ? f.catering.filter(c => c !== o.id) : [...f.catering, o.id] }))}>
                      <span style={{ fontSize: '1.4rem' }}>{o.icon ?? '🍽️'}</span>
                      <div><div style={{ fontSize: '.83rem', fontWeight: 700 }}>{o.label}</div><div style={{ fontSize: '.72rem', color: 'var(--text-muted)' }}>{o.price} CHF/pers.</div></div>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <div className="form-section-title">Équipements &amp; services</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '.4rem' }}>
                  {INTERNE_SUPPLEMENTS.map(s => (
                    <div key={s.val} className={`suppl-item${creneauForm.supplements.includes(s.val) ? ' selected' : ''}`}
                      onClick={() => setCreneauForm(f => ({ ...f, supplements: f.supplements.includes(s.val) ? f.supplements.filter(x => x !== s.val) : [...f.supplements, s.val] }))}>
                      <div className="suppl-check">{creneauForm.supplements.includes(s.val) ? '✓' : ''}</div>
                      <span className="suppl-label">{s.label}</span>
                      <span className="suppl-price" style={s.ok ? { color: 'var(--success)' } : {}}>{s.price}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Demandes particulières</label>
                <textarea className="form-control" rows={2} placeholder="Besoins spécifiques, accessibilité PMR, signalétique personnalisée…" value={creneauForm.notes} onChange={e => setCreneauForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
          )}
        </div>

        {creneauStep === 1 && (
          <div style={{ padding: '.9rem 1.4rem', borderTop: '1px solid var(--border)', background: 'var(--bg)', display: 'flex', gap: '.5rem', justifyContent: 'flex-end' }}>
            <button className="btn btn-outline btn-sm" onClick={closeCreneauModal}>Annuler</button>
            <button className="btn btn-primary btn-sm" onClick={creneauNextStep}>Continuer →</button>
          </div>
        )}
        {creneauStep === 2 && (
          <div style={{ padding: '.9rem 1.4rem', borderTop: '1px solid var(--border)', background: 'var(--bg)', display: 'flex', gap: '.5rem', justifyContent: 'flex-end' }}>
            <button className="btn btn-outline btn-sm" onClick={() => setCreneauStep(1)}>← Retour</button>
            <button className="btn btn-primary btn-sm" onClick={submitCreneauInterne}>Enregistrer</button>
          </div>
        )}
      </div>
    </div>
  );
}
