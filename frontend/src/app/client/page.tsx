'use client';

import './client.css';
import { ClientProvider } from '@/components/client/ClientContext';
import ClientHeader        from '@/components/client/ClientHeader';
import ClientKpis          from '@/components/client/ClientKpis';
import ClientNextBanner    from '@/components/client/ClientNextBanner';
import ReservationList     from '@/components/client/ReservationList';
import ReservationModal    from '@/components/client/ReservationModal';
import ClientMessaging     from '@/components/client/ClientMessaging';

function ClientHeroCta() {
  return (
    <div className="hero-cta">
      <div className="hero-cta-icon">&#128197;</div>
      <div>
        <h2>Reserver la salle de conference</h2>
        <p>Disponibilites en temps reel &bull; Devis instantane &bull; Confirmation rapide</p>
      </div>
      <a href="/" className="btn-white">Reserver maintenant &rarr;</a>
    </div>
  );
}

function ClientLayout() {
  return (
    <div className="shell">
      <ClientHeader />
      <div className="content">
        <ClientKpis />
        <ClientNextBanner />
        <ClientHeroCta />
        <ReservationList />
        <ClientMessaging />
      </div>
      <ReservationModal />
    </div>
  );
}

export default function ClientPage() {
  return (
    <ClientProvider>
      <ClientLayout />
    </ClientProvider>
  );
}
