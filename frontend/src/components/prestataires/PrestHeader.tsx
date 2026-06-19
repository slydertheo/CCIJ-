'use client';

import { useRouter } from 'next/navigation';
import { MOIS_FR } from '@/lib/data';
import { usePrestataires, SLOT_LABEL } from './PrestContext';

export default function PrestHeader() {
  const router = useRouter();
  const { today, todayRes } = usePrestataires();

  return (
    <>
      <header className="prest-header">
        <div className="prest-logo">&#x1F91D;</div>
        <div>
          <div style={{ fontSize: '1.1rem', fontWeight: 800 }}>Espace Prestataires</div>
          <div style={{ fontSize: '.72rem', opacity: .7 }}>CJ &#8211; Gestion des interventions</div>
        </div>
        <nav className="prest-nav">
          <a href="/" className="btn btn-sm prest-btn-ghost">Site r&#233;servation</a>
          <button className="btn btn-sm prest-btn-ghost"
            onClick={() => { sessionStorage.clear(); router.replace('/login'); }}>
            D&#233;connexion
          </button>
        </nav>
      </header>

      <section className="prest-hero">
        <h1>&#x1F91D; Espace Prestataires</h1>
        <p>Consultez vos prochaines missions, confirmez votre participation et g&#233;rez vos disponibilit&#233;s.</p>
      </section>

      {todayRes.length > 0 && (
        <div className="prest-today">
          <div className="prest-today-date">
            <div className="day">{today.getDate()}</div>
            <div className="mon">{MOIS_FR[today.getMonth()]}</div>
          </div>
          <div className="prest-today-divider" />
          <div className="prest-today-missions">
            <div className="prest-today-missions-title">Missions aujourd&apos;hui</div>
            <div className="prest-today-chips">
              {todayRes.map(r => (
                <span key={r.id} className="prest-today-chip">
                  {r.id} &#8212; {r.creneaux.map(c => SLOT_LABEL[c] ?? c).join(' + ')}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
