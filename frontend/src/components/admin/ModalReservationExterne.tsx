'use client';
import { DEFAULT_CATERING_OPTIONS } from '@/lib/data';
import { useAdmin } from '../../app/admin/_context';
import { INTERNE_SUPPLEMENTS, getHoraireRange } from '../../app/admin/_types';
import { Icon } from '@/lib/icons';

export function ModalReservationExterne() {
  const {
    externeModal, externeStep, setExterneStep, externeError, setExterneError,
    externeForm, setExterneForm, closeExterneModal, externeNextStep, submitExterneReservation,
    typesEvt, config,
  } = useAdmin();

  if (!externeModal) return null;

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }} onClick={e => { if (e.target === e.currentTarget) closeExterneModal(); }}>
      <div style={{ background: 'white', borderRadius: 'var(--radius)', maxWidth: 700, width: '95vw', maxHeight: '92vh', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 8px 40px rgba(0,0,0,.25)' }}>
        <div style={{ padding: '1rem 1.4rem .75rem', borderBottom: '1px solid var(--border)', background: 'var(--bg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '.6rem' }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: '1rem' }}>Réservation externe</div>
              <div style={{ fontSize: '.77rem', color: '#757575', marginTop: '.1rem' }}>Client entreprise / association</div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={closeExterneModal}>×</button>
          </div>
          <div style={{ display: 'flex', gap: '.4rem', alignItems: 'center' }}>
            {(['Disponibilités', 'Prestations', 'Informations'] as const).map((label, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '.4rem' }}>
                {i > 0 && <div style={{ flex: 1, height: 2, width: 28, background: externeStep > i ? 'var(--primary)' : '#e5e7eb' }} />}
                <div style={{ display: 'flex', alignItems: 'center', gap: '.35rem', cursor: externeStep > i + 1 ? 'pointer' : 'default' }} onClick={() => { if (externeStep > i + 1) { setExterneStep((i + 1) as 1 | 2 | 3); setExterneError(''); } }}>
                  <div style={{ width: 22, height: 22, borderRadius: '50%', background: externeStep > i ? 'var(--primary)' : externeStep === i + 1 ? 'var(--primary)' : '#e5e7eb', color: externeStep >= i + 1 ? 'white' : '#9ca3af', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '.7rem', fontWeight: 800 }}>{externeStep > i + 1 ? '✓' : i + 1}</div>
                  <span style={{ fontSize: '.75rem', fontWeight: externeStep === i + 1 ? 700 : 400, color: externeStep === i + 1 ? '#111' : '#9ca3af' }}>{label}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '1.15rem 1.4rem' }}>
          {externeStep === 1 && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Date <span style={{ color: 'var(--primary)' }}>*</span></label>
                <input type="date" className="form-control" value={externeForm.date} onChange={e => setExterneForm(p => ({ ...p, date: e.target.value }))} />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Participants</label>
                <input type="number" className="form-control" min={1} value={externeForm.participants} onChange={e => setExterneForm(p => ({ ...p, participants: Number(e.target.value) }))} />
              </div>
              <div className="form-group" style={{ margin: 0, gridColumn: '1/-1' }}>
                <label className="form-label">Créneaux <span style={{ color: 'var(--primary)' }}>*</span></label>
                <div className="slot-selector">
                  {[{ k: 'matin', l: 'Matin', t: '07h–13h' }, { k: 'aprem', l: 'Après-midi', t: '13h–18h' }, { k: 'soiree', l: 'Soirée', t: '18h–22h' }].map(({ k, l, t }) => (
                    <div key={k} className={`slot-btn${externeForm.creneaux.includes(k) ? ' slot-selected' : ''}`}
                      onClick={() => setExterneForm(p => { const c2 = p.creneaux.includes(k) ? p.creneaux.filter(c => c !== k) : [...p.creneaux, k]; const r = getHoraireRange(c2); return { ...p, creneaux: c2, heureDebut: c2.length ? r.min : '', heureFin: c2.length ? r.max : '' }; })}>
                      {l}<span className="slot-time">{t}</span>
                    </div>
                  ))}
                  <div className={`slot-btn slot-btn-full${(externeForm.creneaux.includes('matin') && externeForm.creneaux.includes('aprem')) ? ' slot-selected' : ''}`}
                    onClick={() => {
                      const full = externeForm.creneaux.includes('matin') && externeForm.creneaux.includes('aprem');
                      setExterneForm(p => { const c2 = full ? p.creneaux.filter(c => c !== 'matin' && c !== 'aprem') : [...new Set([...p.creneaux, 'matin', 'aprem'])]; const r = getHoraireRange(c2); return { ...p, creneaux: c2, heureDebut: c2.length ? r.min : '', heureFin: c2.length ? r.max : '' }; });
                    }}>
                    Journée complète<span className="slot-time">Matin + Après-midi</span>
                  </div>
                </div>
              </div>
              <div className="form-group" style={{ margin: 0, gridColumn: '1/-1' }}>
                <label className="form-label">Plage horaire <span style={{ fontSize: '.76rem', fontWeight: 400, color: 'var(--text-muted)' }}>(optionnel)</span></label>
                <div className="horaires-range">
                  <input type="time" min={getHoraireRange(externeForm.creneaux).min} max={getHoraireRange(externeForm.creneaux).max} step={900} placeholder="Début" value={externeForm.heureDebut} onChange={e => setExterneForm(p => ({ ...p, heureDebut: e.target.value }))} />
                  <span className="horaires-sep">→</span>
                  <input type="time" min={getHoraireRange(externeForm.creneaux).min} max={getHoraireRange(externeForm.creneaux).max} step={900} placeholder="Fin" value={externeForm.heureFin} onChange={e => setExterneForm(p => ({ ...p, heureFin: e.target.value }))} />
                </div>
              </div>
              <div className="form-group" style={{ margin: 0, gridColumn: '1/-1' }}>
                <label className="form-label">Type d&apos;événement <span style={{ color: 'var(--primary)' }}>*</span></label>
                <select className="form-control" value={externeForm.typeEvt} onChange={e => setExterneForm(p => ({ ...p, typeEvt: e.target.value }))}>
                  <option value="">-- Sélectionner --</option>
                  {(typesEvt.length ? typesEvt : ["Séance d'information", 'Conférence', 'Formation', "Réunion d'équipe", 'Atelier', 'Autre']).map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group" style={{ margin: 0, gridColumn: '1/-1' }}>
                <label className="form-label">Disposition de salle</label>
                <div className="disposition-grid">
                  {[{ v: 'u', label: 'En U', sub: '≤ 21 pers.' }, { v: 'classe', label: 'Classe', sub: '≤ 21 pers.' }, { v: 'cinema', label: 'Cinéma', sub: '≤ 80 pers.' }].map(d => (
                    <div key={d.v} className={`disp-card${externeForm.disposition === d.v ? ' selected' : ''}`} onClick={() => setExterneForm(f => ({ ...f, disposition: d.v }))}>
                      <div style={{ fontSize: '.72rem', fontWeight: 700 }}>{d.label}</div>
                      <div style={{ fontSize: '.65rem', color: 'var(--text-muted)' }}>{d.sub}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {externeStep === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              <div>
                <div className="form-section-title">Restauration &amp; pauses</div>
                <div className="catering-grid">
                  {(Array.isArray(config.catering_options) && config.catering_options.length ? config.catering_options : DEFAULT_CATERING_OPTIONS).map(o => (
                    <div key={o.id} className={`cater-card${externeForm.catering.includes(o.id) ? ' selected' : ''}`}
                      onClick={() => setExterneForm(p => ({ ...p, catering: p.catering.includes(o.id) ? p.catering.filter(c => c !== o.id) : [...p.catering, o.id] }))}>
                      <span style={{ fontSize: '1.4rem' }}>{o.icon ?? '🍽️'}</span>
                      <div><div style={{ fontSize: '.83rem', fontWeight: 700 }}>{o.label}</div><div style={{ fontSize: '.72rem', color: 'var(--text-muted)' }}>{o.price} CHF/pers.</div></div>
                    </div>
                  ))}
                </div>
                <div className="form-hint" style={{ marginTop: '.4rem' }}>Plusieurs options cumulables. Les tarifs sont calculés par participant.</div>
              </div>
              <div>
                <div className="form-section-title">Équipements &amp; services</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '.4rem' }}>
                  {INTERNE_SUPPLEMENTS.map(s => (
                    <div key={s.val} className={`suppl-item${externeForm.supplements.includes(s.val) ? ' selected' : ''}`}
                      onClick={() => setExterneForm(p => ({ ...p, supplements: p.supplements.includes(s.val) ? p.supplements.filter(x => x !== s.val) : [...p.supplements, s.val] }))}>
                      <div className="suppl-check">{externeForm.supplements.includes(s.val) ? '✓' : ''}</div>
                      <span className="suppl-label">{s.label}</span>
                      <span className="suppl-price" style={s.ok ? { color: 'var(--success)' } : {}}>{s.price}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Demandes particulières</label>
                <textarea className="form-control" rows={2} value={externeForm.demandes} onChange={e => setExterneForm(p => ({ ...p, demandes: e.target.value }))} placeholder="Besoins spécifiques, accessibilité PMR, signalétique personnalisée…" />
              </div>
            </div>
          )}

          {externeStep === 3 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              <div>
                <div className="form-section-title">Entreprise</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.75rem' }}>
                  <div className="form-group" style={{ margin: 0, gridColumn: '1/-1' }}>
                    <label className="form-label">Nom de l&apos;entreprise <span style={{ color: 'var(--primary)' }}>*</span></label>
                    <input className="form-control" value={externeForm.societe} onChange={e => setExterneForm(p => ({ ...p, societe: e.target.value }))} placeholder="ACME SA" />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Email <span style={{ color: 'var(--primary)' }}>*</span></label>
                    <input type="email" className="form-control" value={externeForm.email} onChange={e => setExterneForm(p => ({ ...p, email: e.target.value }))} placeholder="contact@entreprise.ch" />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Téléphone <span style={{ color: 'var(--primary)' }}>*</span></label>
                    <input type="tel" className="form-control" value={externeForm.tel} onChange={e => setExterneForm(p => ({ ...p, tel: e.target.value }))} placeholder="+41 79 000 00 00" />
                  </div>
                  <div className="form-group" style={{ margin: 0, gridColumn: '1/-1' }}>
                    <label className="form-label">Adresse <span style={{ color: 'var(--primary)' }}>*</span></label>
                    <input className="form-control" value={externeForm.adresse} onChange={e => setExterneForm(p => ({ ...p, adresse: e.target.value }))} placeholder="12 rue des Entrepreneurs, 2800 Delémont" />
                  </div>
                </div>
              </div>
              <div>
                <div className="form-section-title">Personne de contact</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.75rem' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Prénom <span style={{ color: 'var(--primary)' }}>*</span></label>
                    <input className="form-control" value={externeForm.prenom} onChange={e => setExterneForm(p => ({ ...p, prenom: e.target.value }))} placeholder="Jean" />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Nom <span style={{ color: 'var(--primary)' }}>*</span></label>
                    <input className="form-control" value={externeForm.nom} onChange={e => setExterneForm(p => ({ ...p, nom: e.target.value }))} placeholder="Dupont" />
                  </div>
                  <div className="form-group" style={{ margin: 0, gridColumn: '1/-1' }}>
                    <label className="form-label">Email de contact <span style={{ fontSize: '.75rem', fontWeight: 400, color: 'var(--text-muted)' }}>(facultatif)</span></label>
                    <input type="email" className="form-control" value={externeForm.emailContact} onChange={e => setExterneForm(p => ({ ...p, emailContact: e.target.value }))} placeholder="jean.dupont@entreprise.ch" />
                  </div>
                </div>
              </div>
              <div>
                <div className="form-section-title">Facturation</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '.6rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '.6rem', cursor: 'pointer', fontSize: '.84rem', fontWeight: 400 }}>
                    <input type="checkbox" checked={externeForm.billingSame}
                      onChange={e => setExterneForm(p => ({
                        ...p, billingSame: e.target.checked,
                        societeFacturation: e.target.checked ? p.societe : p.societeFacturation,
                        adresseFacturation: e.target.checked ? p.adresse : p.adresseFacturation,
                      }))}
                      style={{ width: 'auto', margin: 0, cursor: 'pointer' }} />
                    Reprendre les données de l&apos;entreprise
                  </label>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Société de facturation <span style={{ fontSize: '.74rem', fontWeight: 400, color: 'var(--text-muted)' }}>(facultatif)</span></label>
                    <input className="form-control" value={externeForm.societeFacturation} onChange={e => setExterneForm(p => ({ ...p, societeFacturation: e.target.value }))} placeholder="Même entreprise ou autre" disabled={externeForm.billingSame} style={{ opacity: externeForm.billingSame ? .7 : 1 }} />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Adresse de facturation <span style={{ color: 'var(--primary)' }}>*</span></label>
                    <input className="form-control" value={externeForm.adresseFacturation} onChange={e => setExterneForm(p => ({ ...p, adresseFacturation: e.target.value }))} placeholder="12 rue des Entrepreneurs, 2800 Delémont" disabled={externeForm.billingSame} style={{ opacity: externeForm.billingSame ? .7 : 1 }} />
                  </div>
                </div>
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Notes internes</label>
                <textarea className="form-control" rows={2} value={externeForm.notes} onChange={e => setExterneForm(p => ({ ...p, notes: e.target.value }))} placeholder="Informations complémentaires pour l'équipe CJ…" />
              </div>
            </div>
          )}
          {externeError && <div style={{ marginTop: '.75rem', color: 'var(--primary)', background: '#fff5f5', border: '1px solid #fecaca', borderRadius: 'var(--radius)', padding: '.5rem .75rem', fontSize: '.82rem' }}>{externeError}</div>}
        </div>

        <div style={{ padding: '.85rem 1.4rem', borderTop: '1px solid var(--border)', display: 'flex', gap: '.5rem', justifyContent: 'flex-end', background: 'var(--bg)' }}>
          {externeStep === 1 && <>
            <button className="btn btn-outline btn-sm" onClick={closeExterneModal}>Annuler</button>
            <button className="btn btn-primary btn-sm" onClick={externeNextStep}>Suivant →</button>
          </>}
          {externeStep === 2 && <>
            <button className="btn btn-outline btn-sm" onClick={() => { setExterneStep(1); setExterneError(''); }}>← Retour</button>
            <button className="btn btn-outline btn-sm" onClick={closeExterneModal}>Annuler</button>
            <button className="btn btn-primary btn-sm" onClick={externeNextStep}>Suivant →</button>
          </>}
          {externeStep === 3 && <>
            <button className="btn btn-outline btn-sm" onClick={() => { setExterneStep(2); setExterneError(''); }}>← Retour</button>
            <button className="btn btn-outline btn-sm" onClick={closeExterneModal}>Annuler</button>
            <button className="btn btn-primary btn-sm" onClick={submitExterneReservation}>Créer la réservation</button>
          </>}
        </div>
      </div>
    </div>
  );
}
