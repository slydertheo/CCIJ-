'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useConfig } from '@/lib/useConfig';
import { AuthForm } from '@/components/AuthForm';
import type { ClientUser } from '@/lib/auth';
import '../booking.css';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';

const SPACE_CONFIG: Record<string, { label: string; desc: string; color: string; page: string }> = {
  admin:       { label: 'Espace métier',      desc: 'Gestion des réservations, facturation, paramètres', color: '#1a1a1a', page: `${BASE}/admin` },
  nettoyage:   { label: 'Espace nettoyage',   desc: 'Planning des interventions et checklist',           color: '#0369a1', page: `${BASE}/nettoyage` },
  prestataire: { label: 'Espace prestataire', desc: 'Mes missions et communications',                    color: '#166534', page: `${BASE}/prestataires` },
  client:      { label: 'Espace client',      desc: 'Mes réservations et informations',                  color: '#7c2d12', page: `${BASE}/client` },
};

export default function LoginPage() {
  const cfg = useConfig();
  const [roles, setRoles]           = useState<string[] | null>(null);
  const [displayName, setDisplayName] = useState('');

  function handleSuccess(_user: ClientUser, _token: string, userRoles: string[]) {
    const displayRoles = userRoles?.length ? userRoles : ['client'];
    setDisplayName(_user.email || _user.prenom || '');
    const spaces = displayRoles.filter(r => SPACE_CONFIG[r]);
    if (spaces.length === 1) {
      window.location.href = SPACE_CONFIG[spaces[0]].page;
      return;
    }
    setRoles(displayRoles);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: 'var(--bg)' }}>

      {/* Topbar */}
      <div className="login-topbar">
        <span>{cfg.adresse1}, {cfg.adresse2} &nbsp;&bull;&nbsp; <a href={`tel:${cfg.tel.replace(/\s/g,'')}`}>{cfg.tel}</a></span>
        <span>{cfg.nom}</span>
      </div>

      {/* Header */}
      <header className="login-header">
        <div className="login-logo-icon">{cfg.nom}</div>
        <div>
          <div className="login-logo-text">{cfg.nom}</div>
          <div className="login-logo-sub">Location de salle</div>
        </div>
      </header>

      {/* Main */}
      <main className="login-main">
        <div className="login-box">
          <div className="login-box-body">

            {/* ── Formulaire de connexion (même composant que la réservation) ── */}
            {!roles && (
              <AuthForm
                title="Connexion"
                subtitle="Saisissez vos identifiants pour accéder à votre espace."
                submitLabel="→ Se connecter"
                onSuccess={handleSuccess}
              />
            )}

            {/* ── Sélection de l'espace après connexion ── */}
            {roles && (
              <>
                <div className="auth-modal-icon" style={{ color: '#16a34a' }}>✓</div>
                <h2 className="auth-modal-title">Choisissez votre espace</h2>
                <p className="auth-modal-sub">Connecté en tant que <strong>{displayName}</strong></p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '.55rem', marginTop: '.5rem' }}>
                  {roles.filter(r => SPACE_CONFIG[r]).map(r => {
                    const s = SPACE_CONFIG[r];
                    return (
                      <a key={r} href={s.page} style={{ display: 'flex', alignItems: 'center', gap: '.85rem', padding: '.85rem 1rem', border: `2px solid ${s.color}33`, borderRadius: 8, background: `${s.color}08`, textDecoration: 'none', transition: 'all .15s' }}
                        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = `${s.color}18`; (e.currentTarget as HTMLElement).style.borderColor = s.color; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = `${s.color}08`; (e.currentTarget as HTMLElement).style.borderColor = `${s.color}33`; }}>
                        <span style={{ flex: 1 }}>
                          <span style={{ display: 'block', fontWeight: 700, fontSize: '.92rem', color: s.color }}>{s.label}</span>
                          <span style={{ display: 'block', fontSize: '.73rem', color: '#6b7280', marginTop: '.08rem' }}>{s.desc}</span>
                        </span>
                        <span style={{ color: s.color, fontSize: '1.1rem' }}>→</span>
                      </a>
                    );
                  })}
                </div>
                <p className="auth-switch" style={{ marginTop: '1rem' }}>
                  <button type="button" className="auth-link" onClick={() => setRoles(null)}>
                    ← Autre compte
                  </button>
                </p>
              </>
            )}

          </div>
        </div>
      </main>

      <style>{`
        .login-topbar {
          background: #1A1A1A; color: rgba(255,255,255,.7);
          font-size: .75rem; padding: .45rem 2rem;
          display: flex; justify-content: space-between;
        }
        .login-topbar a { color: rgba(255,255,255,.7); }
        .login-header {
          background: var(--primary); color: white;
          padding: .9rem 2rem; display: flex; align-items: center; gap: .9rem;
          box-shadow: 0 3px 16px rgba(0,0,0,.25);
        }
        .login-logo-icon {
          width: 42px; height: 42px; background: white; border-radius: 2px;
          display: flex; align-items: center; justify-content: center;
          font-size: .85rem; font-weight: 900; color: var(--primary); line-height: 1.1; text-align: center;
        }
        .login-logo-text { font-size: 1rem; font-weight: 800; letter-spacing: .01em; }
        .login-logo-sub  { font-size: .68rem; opacity: .75; text-transform: uppercase; letter-spacing: .08em; }
        .login-main {
          flex: 1; display: flex; flex-direction: column;
          align-items: center; justify-content: center; padding: 2.5rem 1rem;
        }
        .login-box {
          background: var(--surface); border: 1px solid var(--border);
          border-radius: var(--radius); width: 100%; max-width: 420px;
          box-shadow: var(--shadow-lg); overflow: hidden;
        }
        .login-box-header {
          background: var(--primary); color: white;
          padding: 1.5rem 2rem 1.25rem; text-align: center;
        }
        .login-box-header h1 { font-size: 1.25rem; font-weight: 800; margin-bottom: .25rem; }
        .login-box-header p  { font-size: .82rem; opacity: .8; }
        .login-box-body { padding: 1.75rem 2rem; }
        .login-error {
          background: #FAE9EA; color: var(--primary);
          border: 1px solid var(--primary); border-radius: var(--radius-sm);
          padding: .65rem 1rem; font-size: .83rem; margin-bottom: 1rem; font-weight: 600;
        }
        .demo-label {
          font-size: .72rem; font-weight: 700; text-transform: uppercase;
          letter-spacing: .08em; color: var(--text-muted); margin-bottom: .6rem;
        }
      `}</style>
    </div>
  );
}
