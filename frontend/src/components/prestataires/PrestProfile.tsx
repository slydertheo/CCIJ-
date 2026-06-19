'use client';

import { usePrestataires } from './PrestContext';

export default function PrestProfile() {
  const { selectedPrest } = usePrestataires();
  if (!selectedPrest) return null;

  const icon = selectedPrest.type === 'restauration' ? '&#127869;&#65039;'
    : selectedPrest.type === 'audiovisuel' ? '&#127909;&#65039;'
    : '&#x1F91D;';

  return (
    <div className="prest-profile-sticky">
      <div className="prest-profile-card">
        <div className="prest-profile-hero">
          <div className="prest-profile-avatar" dangerouslySetInnerHTML={{ __html: icon }} />
          <div className="prest-profile-name">{selectedPrest.nom}</div>
          <div className="prest-profile-type">{selectedPrest.type}</div>
        </div>
        <div className="prest-profile-body">
          {[
            ['Email',      selectedPrest.email     ?? '&#8212;'],
            ['Cat&#233;gorie', selectedPrest.categorie ?? selectedPrest.type ?? '&#8212;'],
          ].map(([k, v]) => (
            <div key={k} className="prest-profile-row">
              <span className="prest-profile-label" dangerouslySetInnerHTML={{ __html: k }} />
              <span dangerouslySetInnerHTML={{ __html: v }} />
            </div>
          ))}
          <div className="prest-profile-active">&#10003; Actif</div>
        </div>
      </div>
    </div>
  );
}
