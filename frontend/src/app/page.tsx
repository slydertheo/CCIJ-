'use client';
import Link from 'next/link';
import './booking.css';
import { useConfig } from '@/lib/useConfig';
import { BookingProvider, useBooking } from '@/components/booking/BookingContext';
import { BookingStepper } from '@/components/booking/BookingStepper';
import { BookingSidebar } from '@/components/booking/BookingSidebar';
import { StepDisponibilites } from '@/components/booking/StepDisponibilites';
import { StepPrestations } from '@/components/booking/StepPrestations';
import { StepInformations } from '@/components/booking/StepInformations';
import { StepConfirmation } from '@/components/booking/StepConfirmation';
import { StepSucces } from '@/components/booking/StepSucces';
import { LoginRegisterModal } from '@/components/booking/LoginRegisterModal';

function BookingLayout() {
  const { step, toast, currentRole, router } = useBooking();
  const cfg = useConfig();

  return (
    <div>
      {toast && (
        <div style={{ position: 'fixed', top: 20, left: '50%', transform: 'translateX(-50%)', background: toast.type === 'ok' ? 'var(--success)' : '#e53e3e', color: 'white', padding: '.75rem 2rem', borderRadius: 8, fontWeight: 700, zIndex: 9999, boxShadow: '0 4px 18px rgba(0,0,0,.18)' }}>
          {toast.msg}
        </div>
      )}

      <div className="site-topbar">
        <span>{cfg.adresse2} &nbsp;&bull;&nbsp; <a href={`tel:${cfg.tel.replace(/\s/g,'')}`}>{cfg.tel}</a></span>
        <span>Réservez la salle de conférences du {cfg.nom}. Disponibilités en temps réel.</span>
      </div>

      <header className="public-header">
        <a href="/" className="public-logo">
          <div className="public-logo-icon">{cfg.nom}</div>
          <div>
            <span className="public-logo-text">{cfg.nom}</span>
            <span className="public-logo-sub">Réserver en ligne</span>
          </div>
        </a>
        <nav className="public-nav">
          <Link href="/client">Espace client</Link>
          {currentRole === 'admin' && <Link href="/admin">Espace métier</Link>}
          {currentRole ? (
            <button type="button" className="btn" onClick={() => { sessionStorage.clear(); router.replace('/login'); }}>⎋ Déconnexion</button>
          ) : (
            <Link href="/login" className="btn">Login / Connexion</Link>
          )}
        </nav>
      </header>

      <div id="reservation" className="booking-layout">
        <div>
          {step < 5 && <BookingStepper />}
          {step === 1 && <StepDisponibilites />}
          {step === 2 && <StepPrestations />}
          {step === 3 && <StepInformations />}
          {step === 4 && <StepConfirmation />}
          {step === 5 && <StepSucces />}
        </div>
        <BookingSidebar />
      </div>
      <LoginRegisterModal />

      <footer style={{ background: 'var(--primary)', color: 'rgba(255,255,255,.6)', textAlign: 'center', padding: '1.5rem', fontSize: '.8rem', marginTop: '3rem' }}>
        © {new Date().getFullYear()} {cfg.nom} – {cfg.nom_long}
      </footer>
    </div>
  );
}

export default function HomePage() {
  return <BookingProvider><BookingLayout /></BookingProvider>;
}
