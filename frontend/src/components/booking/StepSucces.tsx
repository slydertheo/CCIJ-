'use client';
import { useBooking } from './BookingContext';
import { Icon } from '@/lib/icons';

export function StepSucces() {
  const { submittedId, submittedEmail, router } = useBooking();

  return (
    <div className="success-screen">
      <div className="success-icon"><Icon.CheckCircle size={48} /></div>
      <h2>Demande envoyée !</h2>
      <p>Votre demande de réservation <strong>#{submittedId}</strong> a bien été enregistrée.</p>
      <p>Vous recevrez une confirmation à <strong>{submittedEmail}</strong> dans les 48h ouvrables.</p>
      <div className="success-actions">
        <button className="btn btn-primary" onClick={() => { router.push('/'); }}>Retour à l'accueil</button>
      </div>
    </div>
  );
}
