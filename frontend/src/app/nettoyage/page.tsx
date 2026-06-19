'use client';

import './nettoyage.css';
import { NettoyageProvider } from '@/components/nettoyage/NettoyageContext';
import NettoyageHeader from '@/components/nettoyage/NettoyageHeader';
import NettoyageWeekGrid from '@/components/nettoyage/NettoyageWeekGrid';
import NettoyageContent from '@/components/nettoyage/NettoyageContent';

export default function NettoyagePage() {
  return (
    <NettoyageProvider>
      <div className="nett-shell">
        <NettoyageHeader />
        <NettoyageWeekGrid />
        <div className="nett-content">
          <NettoyageContent />
        </div>
        <footer className="nett-footer">CJ &copy; 2026 &#8212; Espace Nettoyage</footer>
      </div>
    </NettoyageProvider>
  );
}

// ─── legacy code removed ───────────────────────────────────────────────────
// All state, computed values, and JSX sections have been extracted to:
//   components/nettoyage/NettoyageContext.tsx   (state + computed)
//   components/nettoyage/NettoyageHeader.tsx    (header + hero + today banner)
//   components/nettoyage/NettoyageWeekGrid.tsx  (week planning + day detail)
//   components/nettoyage/NettoyageContent.tsx   (stats + documents)
//   app/nettoyage/nettoyage.css                 (all CSS classes)
// ─────────────────────────────────────────────────────────────────────────────

