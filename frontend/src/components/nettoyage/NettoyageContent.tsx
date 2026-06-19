'use client';

import { useNettoyage } from './NettoyageContext';

const STATS = [
  { icon: '&#128203;', label: 'Cette semaine', key: 'weekRes'  as const, color: '#d4f4e0', tc: '#1a5c3a' },
  { icon: '&#9203;',   label: 'En attente',    key: 'attente'  as const, color: '#fef3c7', tc: '#92400e' },
  { icon: '&#9989;',   label: 'Confirmées',    key: 'confirmee' as const, color: '#d1fae5', tc: '#065f46' },
  { icon: '&#128197;', label: "Aujourd'hui",   key: 'todayRes' as const, color: '#fde8e8', tc: '#991b1b' },
];

const DOCS = [
  { icon: '&#128203;', title: 'Procédure de nettoyage standard', sub: 'PDF · Protocole avant/après événement' },
  { icon: '&#129397;', title: 'Inventaire produits & consommables', sub: 'XLSX · Stocks à jour' },
  { icon: '&#9888;&#65039;', title: 'Fiche signalement anomalies', sub: 'DOCX · À compléter en cas de problème' },
];

export default function NettoyageContent() {
  const { active, weekRes, todayRes } = useNettoyage();
  const vals = {
    weekRes:   weekRes.length,
    attente:   active.filter(r => r.statut === 'en_attente').length,
    confirmee: active.filter(r => r.statut === 'confirmee').length,
    todayRes:  todayRes.length,
  };

  return (
    <>
      <div className="nett-stats">
        {STATS.map(s => (
          <div key={s.key} className="nett-stat-card">
            <div className="nett-stat-icon" style={{ background: s.color }}
              dangerouslySetInnerHTML={{ __html: s.icon }} />
            <div>
              <div className="nett-stat-val" style={{ color: s.tc }}>{vals[s.key]}</div>
              <div className="nett-stat-label">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-header"><span>&#128196;</span><h3>Documents &amp; proc&#233;dures</h3></div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '.65rem' }}>
          {DOCS.map((d, i) => (
            <div key={i} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <span style={{ fontSize: '1.4rem' }} dangerouslySetInnerHTML={{ __html: d.icon }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: '.88rem' }}>{d.title}</div>
                <div style={{ fontSize: '.75rem', color: 'var(--text-muted)', marginTop: '.15rem' }}>{d.sub}</div>
              </div>
              <button className="btn btn-outline btn-sm">&#11015;&#65039;</button>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
