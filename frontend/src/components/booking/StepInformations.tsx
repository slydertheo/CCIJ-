'use client';
import { useBooking } from './BookingContext';
import { Icon } from '@/lib/icons';
import { getClientUser } from '@/lib/auth';

export function StepInformations() {
  const {
    societe, setSociete, email, setEmail, telephone, setTelephone, adresse, setAdresse,
    prenom, setPrenom, nom, setNom, contactEmail, setContactEmail,
    societeFactu, setSocieteFactu, adresseFactu, setAdresseFactu, factuSame, setFactuSame,
    description, setDescription, goToStep, step3Next, setAuthModal, currentRole,
  } = useBooking();

  const clientUser = getClientUser();
  const isLoggedIn = (currentRole === 'client' || !!clientUser);
  // Griser uniquement si c'est un vrai compte client (avec email != login@cj.ch)
  const canLock = !!(isLoggedIn && clientUser && !clientUser.email?.endsWith('@cj.ch'));

  return (
    <div className="step-content active card">
      <div className="card-header"><span><Icon.Building size={14} /></span><h3>Informations de réservation</h3></div>
      <div className="card-body">

        {/* Bandeau connexion rapide */}
        {!isLoggedIn && (
          <div style={{ marginBottom: '1.25rem', background: '#fde8e8', border: '1px solid #f5b7b1', borderRadius: 8, padding: '.75rem 1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{ fontSize: '.85rem', color: '#7f1d1d' }}>
              <strong>Déjà un compte ?</strong> Connectez-vous pour remplir automatiquement vos informations.
            </div>
            <button className="btn btn-sm" style={{ background: 'var(--primary)', color: 'white', border: 'none', whiteSpace: 'nowrap', flexShrink: 0 }} onClick={() => setAuthModal(true)}>
              <Icon.User size={13} style={{ verticalAlign: '-2px', marginRight: '.35rem' }} />Se connecter
            </button>
          </div>
        )}

        {isLoggedIn && (
          <div style={{ marginBottom: '1.25rem', background: '#fde8e8', border: '1px solid var(--primary)', borderRadius: 8, padding: '.65rem 1rem', display: 'flex', alignItems: 'center', gap: '.6rem', fontSize: '.85rem', color: 'var(--primary)' }}>
            <span style={{ fontWeight: 800 }}>✓ Connecté</span> — {canLock ? 'Informations pré-remplies depuis votre compte. La section entreprise est verrouillée.' : 'Compte CJ détecté. Remplissez vos informations de réservation ci-dessous.'}
          </div>
        )}

        <h4 style={{ margin: '0 0 .75rem', fontSize: '.95rem', fontWeight: 700, color: 'var(--text-muted)' }}>Entreprise</h4>
        <div style={{ opacity: canLock ? .6 : 1, pointerEvents: canLock ? 'none' : 'auto' }}>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Nom de l'entreprise <span className="req">*</span></label>
            <input className="form-control" value={societe} onChange={e => setSociete(e.target.value)} placeholder="Ex: ACME SA" readOnly={canLock} />
          </div>
          <div className="form-group">
            <label className="form-label">Adresse <span className="req">*</span></label>
            <input className="form-control" value={adresse} onChange={e => { setAdresse(e.target.value); if (factuSame) setAdresseFactu(e.target.value); }} placeholder="Rue, NPA, Ville" readOnly={canLock} />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Email principal <span className="req">*</span></label>
            <input type="email" className="form-control" value={email} onChange={e => setEmail(e.target.value)} placeholder="info@entreprise.ch" readOnly={canLock} />
          </div>
          <div className="form-group">
            <label className="form-label">Téléphone <span className="req">*</span></label>
            <input className="form-control" value={telephone} onChange={e => setTelephone(e.target.value)} placeholder="+41 XX XXX XX XX" readOnly={canLock} />
          </div>
        </div>
        </div>

        <hr style={{ margin: '1.25rem 0' }} />
        <h4 style={{ margin: '0 0 .75rem', fontSize: '.95rem', fontWeight: 700, color: 'var(--text-muted)' }}>Contact principal</h4>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Prénom <span className="req">*</span></label>
            <input className="form-control" value={prenom} onChange={e => setPrenom(e.target.value)} placeholder="Prénom" />
          </div>
          <div className="form-group">
            <label className="form-label">Nom <span className="req">*</span></label>
            <input className="form-control" value={nom} onChange={e => setNom(e.target.value)} placeholder="Nom" />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Email de contact <span style={{ fontSize: '.78rem', fontWeight: 400, color: 'var(--text-muted)' }}>(si différent de l'email entreprise)</span></label>
          <input type="email" className="form-control" value={contactEmail} onChange={e => setContactEmail(e.target.value)} placeholder="contact@entreprise.ch" />
        </div>

        <hr style={{ margin: '1.25rem 0' }} />
        <h4 style={{ margin: '0 0 .75rem', fontSize: '.95rem', fontWeight: 700, color: 'var(--text-muted)' }}>Facturation</h4>
        <div className="form-group">
          <label style={{ display: 'flex', alignItems: 'center', gap: '.5rem', fontWeight: 400, cursor: 'pointer', userSelect: 'none' }}>
            <input type="checkbox" checked={factuSame} onChange={e => { setFactuSame(e.target.checked); if (e.target.checked) { setAdresseFactu(adresse); setSocieteFactu(societe); } }} />
            Identique aux informations entreprise
          </label>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Société de facturation</label>
            <input className="form-control" value={societeFactu} onChange={e => setSocieteFactu(e.target.value)} placeholder="Ex: ACME Holding SA" disabled={factuSame} />
          </div>
          <div className="form-group">
            <label className="form-label">Adresse de facturation <span className="req">*</span></label>
            <input className="form-control" value={adresseFactu} onChange={e => setAdresseFactu(e.target.value)} placeholder="Rue, NPA, Ville" disabled={factuSame} />
          </div>
        </div>

        <hr style={{ margin: '1.25rem 0' }} />
        <div className="form-group">
          <label className="form-label">Mention(s) spécifique(s)</label>
          <textarea className="form-control" rows={3} placeholder="Décrivez brièvement votre événement…" value={description} onChange={e => setDescription(e.target.value)} />
        </div>
      </div>
      <div className="card-footer" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <button className="btn btn-ghost" onClick={() => goToStep(2)}>← Retour</button>
        <button className="btn btn-primary" onClick={step3Next}>Continuer →</button>
      </div>
    </div>
  );
}
