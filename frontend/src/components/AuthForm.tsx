'use client';
import { useState } from 'react';
import { apiFetch } from '@/lib/api';
import { setClientUser, type ClientUser } from '@/lib/auth';
import { Icon } from '@/lib/icons';

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/>
    </svg>
  );
}

interface AuthFormProps {
  title?: string;
  subtitle?: string;
  submitLabel?: string;
  prefill?: { email?: string; prenom?: string; nom?: string; societe?: string; tel?: string; adresse?: string };
  onSuccess: (user: ClientUser, token: string, roles: string[]) => void;
}

export function AuthForm({ title = 'Connexion requise', subtitle = 'Connectez-vous ou créez un compte.', submitLabel = '→ Se connecter', prefill, onSuccess }: AuthFormProps) {
  const [tab, setTab] = useState<'login' | 'register'>('login');

  const [loginEmail, setLoginEmail] = useState(prefill?.email || '');
  const [loginPwd,   setLoginPwd]   = useState('');
  const [showLogin,  setShowLogin]  = useState(false);

  const [regPrenom,  setRegPrenom]  = useState(prefill?.prenom || '');
  const [regNom,     setRegNom]     = useState(prefill?.nom || '');
  const [regEmail,   setRegEmail]   = useState(prefill?.email || '');
  const [regSociete, setRegSociete] = useState(prefill?.societe || '');
  const [regTel,     setRegTel]     = useState(prefill?.tel || '');
  const [regAdresse, setRegAdresse] = useState(prefill?.adresse || '');
  const [regPwd,     setRegPwd]     = useState('');
  const [regPwd2,    setRegPwd2]    = useState('');
  const [showReg1,   setShowReg1]   = useState(false);
  const [showReg2,   setShowReg2]   = useState(false);

  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const data = await apiFetch<{ ok: boolean; user: ClientUser; token: string; role: string; roles: string[] }>('/auth/login', {
        method: 'POST', body: { login: loginEmail, password: loginPwd },
      });
      if (!data.token) { setError('Identifiants incorrects.'); return; }
      // Stocker la session complète (même structure que auth.login())
      sessionStorage.setItem('cj_role',  data.role || data.roles?.[0] || 'client');
      sessionStorage.setItem('cj_login', loginEmail);
      sessionStorage.setItem('cj_jwt',   data.token);
      if (Array.isArray(data.roles)) sessionStorage.setItem('cj_roles', JSON.stringify(data.roles));
      if (data.user) setClientUser(data.user);
      onSuccess(data.user, data.token, data.roles || [data.role || 'client']);
    } catch (err) {
      setError((err as Error).message || 'Identifiants incorrects.');
    } finally { setLoading(false); }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (regPwd !== regPwd2) { setError('Les mots de passe ne correspondent pas.'); return; }
    setLoading(true); setError('');
    try {
      const data = await apiFetch<{ ok: boolean; user: ClientUser; token: string; roles: string[] }>('/auth/register', {
        method: 'POST',
        body: { email: regEmail, password: regPwd, prenom: regPrenom, nom: regNom, societe: regSociete, tel: regTel, adresse: regAdresse },
      });
      sessionStorage.setItem('cj_role',  'client');
      sessionStorage.setItem('cj_login', regEmail);
      sessionStorage.setItem('cj_jwt',   data.token);
      sessionStorage.setItem('cj_roles', JSON.stringify(['client']));
      setClientUser(data.user);
      onSuccess(data.user, data.token, ['client']);
    } catch (err) {
      setError((err as Error).message || 'Erreur de création de compte.');
    } finally { setLoading(false); }
  }

  return (
    <>
      <div className="auth-modal-icon"><Icon.Lock size={36} /></div>
      <h2 className="auth-modal-title">{title}</h2>
      <p className="auth-modal-sub">{subtitle}</p>

      <div className="auth-tabs">
        <button className={`auth-tab${tab === 'login' ? ' active' : ''}`} onClick={() => { setTab('login'); setError(''); }}>Se connecter</button>
        <button className={`auth-tab${tab === 'register' ? ' active' : ''}`} onClick={() => { setTab('register'); setError(''); }}>Créer un compte</button>
      </div>

      {error && <div className="auth-error">{error}</div>}

      {tab === 'login' && (
        <form onSubmit={handleLogin} className="auth-form">
          <div className="form-group">
            <label className="form-label">Identifiant</label>
            <input type="text" className="form-control" required autoFocus
              value={loginEmail} onChange={e => setLoginEmail(e.target.value)} placeholder="Login ou email" />
          </div>
          <div className="form-group">
            <label className="form-label">Mot de passe</label>
            <div className="pwd-wrap">
              <input type={showLogin ? 'text' : 'password'} className="form-control" required
                value={loginPwd} onChange={e => setLoginPwd(e.target.value)} />
              <button type="button" className="pwd-eye" onClick={() => setShowLogin(v => !v)} tabIndex={-1}>
                <EyeIcon open={showLogin} />
              </button>
            </div>
          </div>
          <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
            {loading ? 'Connexion…' : submitLabel}
          </button>
          <p className="auth-switch">
            Pas encore de compte ?{' '}
            <button type="button" className="auth-link" onClick={() => { setTab('register'); setError(''); }}>Créer un compte</button>
          </p>
        </form>
      )}

      {tab === 'register' && (
        <form onSubmit={handleRegister} className="auth-form">
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Prénom <span className="req">*</span></label>
              <input type="text" className="form-control" required value={regPrenom} onChange={e => setRegPrenom(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Nom <span className="req">*</span></label>
              <input type="text" className="form-control" required value={regNom} onChange={e => setRegNom(e.target.value)} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Email <span className="req">*</span></label>
            <input type="email" className="form-control" required value={regEmail} onChange={e => setRegEmail(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Société</label>
            <input type="text" className="form-control" value={regSociete} onChange={e => setRegSociete(e.target.value)} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Mot de passe <span className="req">*</span></label>
              <div className="pwd-wrap">
                <input type={showReg1 ? 'text' : 'password'} className="form-control" required minLength={6}
                  value={regPwd} onChange={e => setRegPwd(e.target.value)} placeholder="Min. 6 caractères" />
                <button type="button" className="pwd-eye" onClick={() => setShowReg1(v => !v)} tabIndex={-1}><EyeIcon open={showReg1} /></button>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Confirmer <span className="req">*</span></label>
              <div className="pwd-wrap">
                <input type={showReg2 ? 'text' : 'password'} className="form-control" required
                  value={regPwd2} onChange={e => setRegPwd2(e.target.value)} />
                <button type="button" className="pwd-eye" onClick={() => setShowReg2(v => !v)} tabIndex={-1}><EyeIcon open={showReg2} /></button>
              </div>
            </div>
          </div>
          <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
            {loading ? 'Création…' : '→ Créer mon compte'}
          </button>
          <p className="auth-switch">
            Déjà un compte ?{' '}
            <button type="button" className="auth-link" onClick={() => { setTab('login'); setError(''); }}>Se connecter</button>
          </p>
        </form>
      )}
    </>
  );
}
