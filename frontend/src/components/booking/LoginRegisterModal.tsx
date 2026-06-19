'use client';
import { useBooking } from './BookingContext';
import { AuthForm } from '@/components/AuthForm';
import type { ClientUser } from '@/lib/auth';

export function LoginRegisterModal() {
  const {
    authModal, setAuthModal, submitReservation, setCurrentRole, fillFromClientUser, step,
    email, prenom, nom, societe, telephone, adresse,
  } = useBooking();

  if (!authModal) return null;

  async function handleSuccess(user: ClientUser, _token: string, roles: string[]) {
    setCurrentRole(roles.includes('client') ? 'client' : roles[0] || 'client');
    fillFromClientUser();
    setAuthModal(false);
    if (step >= 4) await submitReservation();
  }

  return (
    <div className="auth-modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) setAuthModal(false); }}>
      <div className="auth-modal" onMouseDown={e => e.stopPropagation()}>
        <button className="auth-modal-close" onClick={() => setAuthModal(false)}>x</button>
        <AuthForm
          title="Connexion requise"
          subtitle="Pour valider votre reservation, connectez-vous ou creez un compte."
          submitLabel="Se connecter et valider"
          prefill={{ email, prenom, nom, societe, tel: telephone, adresse }}
          onSuccess={handleSuccess}
        />
      </div>
    </div>
  );
}
