'use client';

import { formatDate } from '@/lib/data';
import { useClient, MOIS_COURT, SLOT_LABEL } from './ClientContext';

export default function ClientNextBanner() {
  const { nextRes, setSelectedId } = useClient();
  if (!nextRes) return null;

  const d     = new Date(nextRes.date + 'T00:00');
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const diff  = Math.round((d.getTime() - today.getTime()) / 86400000);
  const diffLabel = diff === 0 ? "Aujourd'hui !" : diff === 1 ? 'Demain' : `Dans ${diff} jours`;

  return (
    <div className="next-res-banner" onClick={() => setSelectedId(nextRes.id)}>
      <div className="next-res-badge">
        <div className="day">{d.getDate()}</div>
        <div className="mon">{MOIS_COURT[d.getMonth()]}</div>
      </div>
      <div className="next-res-info">
        <h4>Prochaine reservation confirmee</h4>
        <p>
          {nextRes.id} &nbsp;&bull;&nbsp;
          {nextRes.creneaux.map(c => SLOT_LABEL[c]).join(' · ')} &nbsp;&bull;&nbsp;
          {nextRes.participants} participants
        </p>
      </div>
      <div className="next-res-right">
        <div className="next-res-days">{diffLabel}</div>
        <div className="next-res-days-label">{formatDate(nextRes.date)}</div>
      </div>
    </div>
  );
}
