'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { MOIS_FR } from '@/lib/data';
import { useNettoyage, SLOT_META } from './NettoyageContext';

export default function NettoyageHeader() {
  const router = useRouter();
  const { today, todayRes } = useNettoyage();

  return (
    <>
      <header className="nett-header">
        <div className="nett-logo">&#x1F9F9;</div>
        <div>
          <div style={{ fontSize: '1.1rem', fontWeight: 800 }}>Planning Nettoyage</div>
          <div style={{ fontSize: '.72rem', opacity: .7 }}>CJ &#8211; Coordination op&#233;rationnelle</div>
        </div>
        <nav className="nett-nav">
          <a href="/" className="btn btn-sm nett-btn-ghost">Site r&#233;servation</a>
          <Link href="/admin" className="btn btn-sm nett-btn-ghost">Espace métier</Link>
          <button className="btn btn-sm nett-btn-ghost"
            onClick={() => { sessionStorage.clear(); router.replace('/login'); }}>
            D&#233;connexion
          </button>
        </nav>
      </header>

      <section className="nett-hero">
        <h1>&#x1F9F9; Espace Nettoyage</h1>
        <p>Consultez les interventions de la semaine, les t&#226;ches associ&#233;es et les alertes op&#233;rationnelles.</p>
      </section>

      {todayRes.length > 0 && (
        <div className="nett-today">
          <div className="nett-today-date">
            <div className="day">{today.getDate()}</div>
            <div className="mon">{MOIS_FR[today.getMonth()]}</div>
          </div>
          <div className="nett-today-divider" />
          <div className="nett-today-body">
            <div className="nett-today-title">Interventions aujourd&apos;hui</div>
            <div className="nett-today-chips">
              {todayRes.map(r => (
                <span key={r.id} className="nett-today-chip">
                  {r.id} &#8212; {r.creneaux.map(c => SLOT_META[c]?.label ?? c).join(' + ')}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
