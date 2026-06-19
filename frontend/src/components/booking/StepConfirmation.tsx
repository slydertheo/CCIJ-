'use client';
import { calcPrix, formatDate, formatMoney, CRENEAUX } from '@/lib/data';
import { useBooking } from './BookingContext';
import { Icon } from '@/lib/icons';

export function StepConfirmation() {
  const {
    selectedDate, slots, heureDebut, heureFin, participants, disposition, typeEvt,
    societe, email, adresse, prenom, nom, contactEmail, telephone,
    societeFactu, adresseFactu,
    pricingData, cateringPrices, selectedProfil, remiseLigne,
    goToStep, submitReservation, isSubmitting,
  } = useBooking();

  const { total, lignes } = calcPrix(pricingData, cateringPrices, selectedProfil);

  const DISP_LABELS: Record<string, string> = { u: 'En U', classe: 'Salle de classe', cinema: 'Cinéma' };

  function renderRecap() {
    return (
      <div className="confirm-summary">
        <div className="confirm-section">
          <div className="confirm-section-title">Réservation</div>
          <div className="confirm-row"><span>Date</span><span>{formatDate(selectedDate!)}</span></div>
          <div className="confirm-row">
            <span>Créneaux</span>
            <span>{slots.map(id => CRENEAUX.find(c => c.id === id)?.label ?? id).join(', ')}</span>
          </div>
          {(heureDebut || heureFin) && (
            <div className="confirm-row"><span>Horaires</span><span>{heureDebut} – {heureFin}</span></div>
          )}
          <div className="confirm-row"><span>Participants</span><span>{participants}</span></div>
          <div className="confirm-row"><span>Disposition</span><span>{DISP_LABELS[disposition] ?? disposition}</span></div>
          <div className="confirm-row"><span>Type</span><span>{typeEvt}</span></div>
        </div>

        <div className="confirm-section">
          <div className="confirm-section-title">Entreprise</div>
          <div className="confirm-row"><span>Société</span><span>{societe}</span></div>
          <div className="confirm-row"><span>Email</span><span>{email}</span></div>
          <div className="confirm-row"><span>Adresse</span><span>{adresse}</span></div>
          <div className="confirm-row"><span>Téléphone</span><span>{telephone}</span></div>
          <div className="confirm-row"><span>Contact</span><span>{prenom} {nom}</span></div>
          {contactEmail && <div className="confirm-row"><span>Email contact</span><span>{contactEmail}</span></div>}
          {(societeFactu || adresseFactu) && <>
            <div className="confirm-row"><span>Soc. facturation</span><span>{societeFactu || societe}</span></div>
            <div className="confirm-row"><span>Adr. facturation</span><span>{adresseFactu}</span></div>
          </>}
        </div>

        <div className="confirm-section">
          <div className="confirm-section-title">Tarification estimée</div>
          {selectedProfil && (
            <div className="confirm-row" style={{ color: '#2563eb', fontWeight: 600, fontSize: '.8rem' }}>
              <span>Profil appliqué</span><span>{selectedProfil.nom}</span>
            </div>
          )}
          {lignes.map((l, i) => (
            <div key={i} className="confirm-row"><span>{l.lib}</span><span>{formatMoney(l.prix)}</span></div>
          ))}
          {remiseLigne && (
            <div className="confirm-row" style={{ color: '#16a34a', fontWeight: 600 }}>
              <span>{remiseLigne.lib}</span><span>{formatMoney(remiseLigne.prix)}</span>
            </div>
          )}
          <div className="confirm-row confirm-total"><span>Total estimé HT</span><span>{formatMoney(total)}</span></div>
        </div>
      </div>
    );
  }

  return (
    <div className="step-content active card">
      <div className="card-header"><span><Icon.CheckCircle size={15} /></span><h3>Récapitulatif de votre réservation</h3></div>
      <div className="card-body">{renderRecap()}</div>
      <div className="card-footer" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <button className="btn btn-ghost" onClick={() => goToStep(3)}>← Retour</button>
        <button className="btn btn-primary" onClick={submitReservation} disabled={isSubmitting}>
          {isSubmitting ? 'Envoi en cours…' : 'Envoyer ma demande'}
        </button>
      </div>
    </div>
  );
}
