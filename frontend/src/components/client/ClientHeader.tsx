'use client';

import { useRouter } from 'next/navigation';
import { useClient } from './ClientContext';
import { useConfig } from '@/lib/useConfig';

export default function ClientHeader() {
  const router = useRouter();
  const { login } = useClient();
  const cfg = useConfig();

  const todayLabel = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  return (
    <>
      <header className="topbar">
        <div className="topbar-logo">CJ</div>
        <div className="topbar-brand">CJ</div>
        <span className="topbar-sep">|</span>
        <span className="topbar-page">Mon espace</span>
        <div className="topbar-right">
          <span className="topbar-user">{login}</span>
          <a href="/" className="btn-topbar primary-btn">+ Nouvelle reservation</a>
          <button
            className="btn-topbar"
            onClick={() => { sessionStorage.clear(); router.replace('/login'); }}
          >
            Deconnexion
          </button>
        </div>
      </header>
      <div className="sub-topbar">
        <span>{cfg.adresse1}, {cfg.adresse2} &nbsp;&bull;&nbsp; {cfg.tel} &nbsp;&bull;&nbsp; {cfg.email}</span>
        <span>{todayLabel}</span>
      </div>
    </>
  );
}
