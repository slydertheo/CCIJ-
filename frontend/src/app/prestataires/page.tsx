'use client';

import './prestataires.css';
import { PrestProvider, usePrestataires } from '@/components/prestataires/PrestContext';
import PrestHeader from '@/components/prestataires/PrestHeader';
import PrestWeekPlanning from '@/components/prestataires/PrestWeekPlanning';
import PrestSelector from '@/components/prestataires/PrestSelector';
import PrestProfile from '@/components/prestataires/PrestProfile';
import PrestMissions from '@/components/prestataires/PrestMissions';
import PrestMessaging from '@/components/prestataires/PrestMessaging';

export default function PrestatairesPage() {
  return (
    <PrestProvider>
      <PrestLayout />
    </PrestProvider>
  );
}

function PrestLayout() {
  const { selectedPrestId } = usePrestataires();
  return (
    <div className="prest-shell">
      <PrestHeader />
      <PrestWeekPlanning />
      <div className="prest-content">
        <PrestSelector />
        {selectedPrestId && (
          <div className="prest-main-grid">
            <PrestProfile />
            <div>
              <PrestMissions />
              <PrestMessaging />
            </div>
          </div>
        )}
      </div>
      <footer className="prest-footer">CJ &copy; 2026 &#8212; Espace Prestataires</footer>
    </div>
  );
}


