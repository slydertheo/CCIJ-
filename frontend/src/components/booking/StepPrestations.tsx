'use client';
import { useState } from 'react';
import { useBooking } from './BookingContext';
import { Icon } from '@/lib/icons';

const SUPPL_LIST = [
  { val: 'materiel_video', label: 'Matériel vidéo / Projecteur + écran', price: 'Inclus' },
  { val: 'paperboard', label: 'Paperboard', price: 'Inclus' },
  { val: 'wifi_dedie', label: 'Wi-Fi dédié', price: 'Inclus' },
  { val: 'visio_conference', label: 'Salle de visio-conférence', price: 'Inclus' },
  { val: 'accueil_hotes', label: 'Service (70 CHF/h/pers.)', price: '140 CHF /2h' },
];

export function StepPrestations() {
  const { cateringOptions, catering, toggleCatering, supplements, toggleSupplement, demandes, setDemandes, goToStep, step2Next } = useBooking();
  const [brochureModal, setBrochureModal] = useState<{ name: string; data: string } | null>(null);

  return (
    <>
    {/* Modal brochure PDF */}
    {brochureModal && (
      <div onClick={() => setBrochureModal(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.65)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
        <div onClick={e => e.stopPropagation()} style={{ background: 'white', borderRadius: 10, width: '90vw', maxWidth: 900, height: '85vh', display: 'flex', flexDirection: 'column', boxShadow: '0 24px 64px rgba(0,0,0,.3)' }}>
          <div style={{ padding: '.75rem 1.1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #e5e7eb' }}>
            <span style={{ fontWeight: 700, fontSize: '.95rem' }}>{brochureModal.name}</span>
            <div style={{ display: 'flex', gap: '.5rem' }}>
              <a href={brochureModal.data} download={brochureModal.name} style={{ fontSize: '.8rem', color: '#B5121B', textDecoration: 'none', fontWeight: 600 }}>⬇ Télécharger</a>
              <button onClick={() => setBrochureModal(null)} style={{ background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: '#6b7280', lineHeight: 1 }}>×</button>
            </div>
          </div>
          <iframe src={brochureModal.data} style={{ flex: 1, border: 'none', borderRadius: '0 0 10px 10px' }} title={brochureModal.name} />
        </div>
      </div>
    )}

    <div className="step-content active card">
      <div className="card-header"><span><Icon.ClipboardList size={14} /></span><h3>Choisissez vos prestations</h3></div>
      <div className="card-body">
        <label className="form-label">Options de restauration</label>
        <div className="catering-grid">
          {cateringOptions.map(opt => (
            <div key={opt.id} style={{ position: 'relative' }}>
              <div className={`cater-card${catering.includes(opt.id) ? ' selected' : ''}`} onClick={() => toggleCatering(opt.id)}>
                <div className="cater-name">{opt.icon} {opt.label}</div>
                <div className="cater-price">{opt.price > 0 ? `${opt.price} CHF /pers.` : 'Offert'}</div>
              </div>
              {opt.brochure_data && (
                <button
                  onClick={e => { e.stopPropagation(); setBrochureModal({ name: opt.brochure_name ?? `Brochure ${opt.label}`, data: opt.brochure_data! }); }}
                  title="Voir la brochure"
                  style={{ position: 'absolute', top: '50%', right: 8, transform: 'translateY(-50%)', width: 20, height: 20, borderRadius: '50%', background: '#B5121B', color: 'white', border: 'none', cursor: 'pointer', fontSize: '.72rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', lineHeight: 1, zIndex: 1 }}
                >i</button>
              )}
            </div>
          ))}
        </div>

        <label className="form-label mt-3">Suppléments</label>
        <div className="suppl-list">
          {SUPPL_LIST.map(s => (
            <div key={s.val} className="suppl-item">
              <input type="checkbox" id={`s_${s.val}`} checked={supplements.includes(s.val)} onChange={() => toggleSupplement(s.val)} />
              <label htmlFor={`s_${s.val}`}>
                {s.label}
                <span className="suppl-price">{s.price}</span>
              </label>
            </div>
          ))}
        </div>

        <div className="form-group mt-3">
          <label className="form-label">Demandes particulières</label>
          <textarea className="form-control" rows={3} placeholder="Précisez vos besoins spécifiques…" value={demandes} onChange={e => setDemandes(e.target.value)} />
        </div>
      </div>
      <div className="card-footer" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <button className="btn btn-ghost" onClick={() => goToStep(1)}>← Retour</button>
        <button className="btn btn-primary" onClick={step2Next}>Continuer →</button>
      </div>
    </div>
    </>
  );
}
