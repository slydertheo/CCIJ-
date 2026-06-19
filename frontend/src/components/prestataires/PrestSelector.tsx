'use client';

import { usePrestataires } from './PrestContext';

export default function PrestSelector() {
  const { prestataires, selectedPrestId, setSelectedPrestId } = usePrestataires();

  return (
    <>
      <div className="prest-selector-box">
        <label style={{ fontSize: '.85rem', fontWeight: 600, marginBottom: '.5rem', display: 'block' }}>
          S&#233;lectionner un prestataire pour afficher son espace&#8239;:
        </label>
        <select className="form-control" style={{ maxWidth: 300 }}
          value={selectedPrestId} onChange={e => setSelectedPrestId(e.target.value)}>
          <option value="">&#8212; Choisir un prestataire &#8212;</option>
          {prestataires.map(p => (
            <option key={p.id} value={p.id}>{p.nom} ({p.type})</option>
          ))}
        </select>
      </div>

      {!selectedPrestId && (
        <div className="prest-empty">
          <div className="prest-empty-icon">&#x1F91D;</div>
          <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--primary)', marginBottom: '.5rem' }}>
            S&#233;lectionnez un prestataire
          </div>
          <div>Utilisez le menu ci-dessus pour consulter l&apos;espace d&apos;un prestataire sp&#233;cifique.</div>
        </div>
      )}
    </>
  );
}
