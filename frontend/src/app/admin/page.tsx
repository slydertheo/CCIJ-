'use client';
import { AdminProvider, useAdmin } from './_context';
import { Sidebar } from '@/components/admin/Sidebar';
import { TabReservations } from '@/components/admin/TabReservations';
import { TabFacturation } from '@/components/admin/TabFacturation';
import { TabCalendrier } from '@/components/admin/TabCalendrier';
import { TabCommunication } from '@/components/admin/TabCommunication';
import { TabPrestataires } from '@/components/admin/TabPrestataires';
import { TabAnalytique } from '@/components/admin/TabAnalytique';
import { TabParametres } from '@/components/admin/TabParametres';
import { TabJournal } from '@/components/admin/TabJournal';
import { IaPanel } from '@/components/admin/IaPanel';
import { ModalCreneauInterne } from '@/components/admin/ModalCreneauInterne';
import { ModalReservationExterne } from '@/components/admin/ModalReservationExterne';
import { ModalDetailReservation } from '@/components/admin/ModalDetailReservation';
import { ModalPrestataire } from '@/components/admin/ModalPrestataire';
import { ModalChoix } from '@/components/admin/ModalChoix';
import { ModalPreFacturation } from '@/components/admin/ModalPreFacturation';
 

function AdminLayout() {
  const { login, loading, activeTab } = useAdmin();
  if (!login) return null;
  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}><span>Chargement...</span></div>;
  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: 'var(--bg)' }}>
      <Sidebar />
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
        <div style={{ flex: 1, padding: '1.25rem 1.5rem', background: '#F7F7F7' }}>
          {activeTab === 'reservations'  && <TabReservations />}
          {activeTab === 'facturation'   && <TabFacturation />}
          {activeTab === 'calendrier'    && <TabCalendrier />}
          {activeTab === 'communication' && <TabCommunication />}
          {activeTab === 'prestataires'  && <TabPrestataires />}
          {activeTab === 'analytique'    && <TabAnalytique />}
          {activeTab === 'parametres'    && <TabParametres />}
          {activeTab === 'journal'       && <TabJournal />} 
        </div>
      </div>
      <IaPanel />
      <ModalCreneauInterne />
      <ModalReservationExterne />
      <ModalDetailReservation />
      <ModalPrestataire />
      <ModalChoix />
      <ModalPreFacturation />
    </div>
  );
}

export default function AdminPage() {
  return <AdminProvider><AdminLayout /></AdminProvider>;
}
