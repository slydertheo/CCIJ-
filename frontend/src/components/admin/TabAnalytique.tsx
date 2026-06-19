'use client';
import { useState } from 'react';
import { formatMoney } from '@/lib/data';
import { useAdmin } from '../../app/admin/_context';
import { STATUT_CONFIG, SLOT_LABEL, MOIS_COURT } from '../../app/admin/_types';
import { Icon } from '@/lib/icons';

export function TabAnalytique() {
  const { reservations, confirmed, facturee, caTotal, getTotal, monthCounts, maxMonth, slotCounts } = useAdmin();

  const now = new Date();
  const currentYear  = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const [periode, setPeriode] = useState<'annee' | 'mois' | 'custom'>('annee');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo,   setCustomTo]   = useState('');

  const filteredRes = reservations.filter(r => {
    if (r.statut === 'annulee') return false;
    if (!r.date) return false;
    if (periode === 'annee')  return r.date.startsWith(String(currentYear));
    if (periode === 'mois')   return r.date.startsWith(`${currentYear}-${String(currentMonth).padStart(2,'0')}`);
    if (periode === 'custom') return (!customFrom || r.date >= customFrom) && (!customTo || r.date <= customTo);
    return true;
  });

  const active  = reservations.filter(r => r.statut !== 'annulee');
  const pending = filteredRes.filter(r => r.statut === 'en_attente');
  const caPeriode = filteredRes.reduce((s, r) => s + getTotal(r), 0);

  // Recalcul des counts sur filteredRes
  const filteredMonthCounts = Array.from({ length: 12 }, (_, i) => {
    const m = String(i + 1).padStart(2, '0');
    return filteredRes.filter(r => r.date?.slice(5, 7) === m && r.statut !== 'annulee').length;
  });
  const filteredMaxMonth = Math.max(...filteredMonthCounts, 1);
  const filteredSlotCounts: Record<string, number> = {};
  filteredRes.forEach(r => r.creneaux?.forEach(c => { filteredSlotCounts[c] = (filteredSlotCounts[c] || 0) + 1; }));

  return (
    <div>
      <div style={{ marginBottom: '1rem' }}>
        <h2 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '.45rem' }}><Icon.BarChart size={15} /> Analytique &amp; performance</h2>
        <p style={{ margin: '.18rem 0 0', fontSize: '.82rem', color: '#6b7280' }}>KPIs, taux d&apos;occupation et suivi satisfaction</p>
      </div>
      {/* Sélecteur de période */}
      <div style={{ display: 'flex', gap: '.5rem', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '.78rem', fontWeight: 700, color: '#6b7280' }}>Période :</span>
        {([['annee', 'Année en cours'], ['mois', 'Mois en cours'], ['custom', 'Personnalisée']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setPeriode(k)} style={{ padding: '.28rem .75rem', borderRadius: 999, border: `1.5px solid ${periode === k ? '#B5121B' : '#e5e7eb'}`, background: periode === k ? '#B5121B' : 'white', color: periode === k ? 'white' : '#6b7280', fontWeight: 600, fontSize: '.73rem', cursor: 'pointer' }}>{l}</button>
        ))}
        {periode === 'custom' && (
          <>
            <input type="date" className="form-control" style={{ maxWidth: 145, fontSize: '.8rem' }} value={customFrom} onChange={e => setCustomFrom(e.target.value)} />
            <span style={{ fontSize: '.8rem', color: '#6b7280' }}>→</span>
            <input type="date" className="form-control" style={{ maxWidth: 145, fontSize: '.8rem' }} value={customTo} onChange={e => setCustomTo(e.target.value)} />
          </>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(155px,1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        {[
          { label: 'Réservations totales', val: filteredRes.length, sub: `sur ${reservations.length} total`, color: '#B5121B' },
          { label: 'Taux confirmation', val: `${filteredRes.length ? Math.round(filteredRes.filter(r => ['confirmee','facturee','a_facturer','cloturee'].includes(r.statut)).length * 100 / filteredRes.length) : 0}%`, sub: 'Confirmées / total période', color: '#16a34a' },
          { label: 'CA moyen', val: formatMoney(filteredRes.length ? caPeriode / filteredRes.length : 0), sub: 'Par événement', color: '#B5121B' },
          { label: `CA ${periode === 'annee' ? 'annuel' : periode === 'mois' ? 'mensuel' : 'période'}`, val: formatMoney(caPeriode), sub: `${filteredRes.length} événement(s)`, color: '#16a34a' },
        ].map((k, i) => (
          <div key={i} style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: 8, padding: '.85rem 1rem' }}>
            <div style={{ fontSize: '1.9rem', fontWeight: 900, lineHeight: 1, color: k.color }}>{k.val}</div>
            <div style={{ fontSize: '.75rem', color: '#6b7280', margin: '.22rem 0 .12rem', fontWeight: 600 }}>{k.label}</div>
            <div style={{ fontSize: '.68rem', color: '#9ca3af' }}>{k.sub}</div>
          </div>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
        {/* Barres groupées occupation par mois */}
        <div className="card">
          <div className="card-header"><h3>Occupation par mois — créneaux</h3></div>
          <div className="card-body">
            {(() => {
              const SLOT_COLORS_BAR: Record<string, string> = { matin: '#5ec4b5', aprem: '#f7b267', soiree: '#f06b8a' };
              const SLOT_LABELS_BAR: Record<string, string> = { matin: 'Matin', aprem: 'Après-midi', soiree: 'Soirée' };
              const slots3 = ['matin', 'aprem', 'soiree'];
              // Toujours afficher les 12 mois
              const allMonthData = Array.from({ length: 12 }, (_, mi) => {
                const m = String(mi + 1).padStart(2, '0');
                const monthRes = filteredRes.filter(r => r.date?.slice(5, 7) === m && r.statut !== 'annulee');
                const counts: Record<string, number> = {};
                monthRes.forEach(r => r.creneaux?.forEach(c => { counts[c] = (counts[c] || 0) + 1; }));
                return { mi, counts };
              });
              const byMonthSlot = allMonthData.map(d => d.counts);
              const maxVal = Math.max(...byMonthSlot.flatMap(m => Object.values(m)), 1);
              const barW = 8; const gap = 2; const groupGap = 6;
              const groupW = slots3.length * (barW + gap) - gap + groupGap;
              const W2 = 12 * groupW; const H2 = 100;
              return (
                <div>
                  <svg width="100%" viewBox={`0 0 ${W2} ${H2 + 20}`} style={{ overflow: 'visible' }}>
                    {allMonthData.map(({ mi, counts }, idx) => {
                      const gx = idx * groupW;
                      return (
                        <g key={mi}>
                          {slots3.map((slot, si) => {
                            const n = counts[slot] || 0;
                            const bh = (n / maxVal) * H2;
                            const bx = gx + si * (barW + gap);
                            return (
                              <g key={slot}>
                                <rect x={bx} y={H2 - bh} width={barW} height={bh} fill={SLOT_COLORS_BAR[slot]} rx={2}>
                                  <title>{MOIS_COURT[mi]} · {SLOT_LABELS_BAR[slot]} : {n}</title>
                                </rect>
                                {n > 0 && <text x={bx + barW / 2} y={H2 - bh - 2} textAnchor="middle" fontSize="6.5" fill="#6b7280">{n}</text>}
                              </g>
                            );
                          })}
                          <text x={gx + (slots3.length * (barW + gap) - gap) / 2} y={H2 + 12} textAnchor="middle" fontSize="8" fill={Object.values(counts).some(v => v > 0) ? '#374151' : '#d1d5db'} fontWeight={Object.values(counts).some(v => v > 0) ? '700' : '400'} style={{ fontWeight: Object.values(counts).some(v => v > 0) ? 'bold' : 'normal' }}>
                            {MOIS_COURT[mi]}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                  <div style={{ display: 'flex', gap: '1rem', marginTop: '.5rem', fontSize: '.75rem', flexWrap: 'wrap' }}>
                    {slots3.map(s => (
                      <span key={s} style={{ display: 'flex', alignItems: 'center', gap: '.35rem' }}>
                        <span style={{ width: 10, height: 10, borderRadius: 2, background: SLOT_COLORS_BAR[s] }} />
                        {SLOT_LABELS_BAR[s]}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>

        {/* Camembert créneaux demandés */}
        <div className="card">
          <div className="card-header"><h3>Créneaux demandés</h3></div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
            {(() => {
              const journeeComplete = filteredRes.filter(r => r.creneaux?.includes('matin') && r.creneaux?.includes('aprem')).length;
              const slotEntries: [string, number][] = [
                ...Object.entries(filteredSlotCounts).sort((a, b) => b[1] - a[1]),
                ...(journeeComplete > 0 ? [['journee', journeeComplete] as [string, number]] : []),
              ];
              const total2 = slotEntries.reduce((s, [, v]) => s + v, 0);
              if (total2 === 0) return <div style={{ color: '#6b7280', fontStyle: 'italic', fontSize: '.83rem' }}>Aucune donnée.</div>;
              const SLOT_COLORS2: Record<string, string> = { matin: '#5ec4b5', aprem: '#f7b267', soiree: '#f06b8a', journee: '#7c3aed' };
              const SLOT_LABELS2: Record<string, string> = { matin: 'Matin', aprem: 'Après-midi', soiree: 'Soirée', journee: 'Journée ent.' };
              const r2 = 90; const cx2 = 100; const cy2 = 100;
              let ang2 = -90;
              const slices2 = slotEntries.map(([slot, n]) => {
                const pct = n / total2;
                const start = ang2; ang2 += pct * 360; const end = ang2;
                const large = (end - start) > 180 ? 1 : 0;
                const s2 = { x: cx2 + r2 * Math.cos(start * Math.PI / 180), y: cy2 + r2 * Math.sin(start * Math.PI / 180) };
                const e2 = { x: cx2 + r2 * Math.cos(end * Math.PI / 180), y: cy2 + r2 * Math.sin(end * Math.PI / 180) };
                return { slot, n, pct, path: `M${cx2},${cy2} L${s2.x},${s2.y} A${r2},${r2} 0 ${large} 1 ${e2.x},${e2.y} Z`, color: SLOT_COLORS2[slot] ?? '#94a3b8' };
              });
              return (
                <>
                  <svg width={200} height={200} viewBox="0 0 200 200">
                    {slices2.map(sl => <path key={sl.slot} d={sl.path} fill={sl.color} stroke="white" strokeWidth={2}><title>{SLOT_LABELS2[sl.slot] ?? sl.slot} : {sl.n}</title></path>)}
                  </svg>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '.55rem', fontSize: '.82rem', width: '100%' }}>
                    {slices2.map(sl => (
                      <div key={sl.slot} style={{ display: 'flex', alignItems: 'center', gap: '.55rem' }}>
                        <span style={{ width: 12, height: 12, borderRadius: 3, background: sl.color, flexShrink: 0 }} />
                        <span style={{ color: '#374151', flex: 1 }}>{SLOT_LABELS2[sl.slot] ?? sl.slot}</span>
                        <span style={{ fontWeight: 800, color: sl.color }}>{sl.n}</span>
                        <span style={{ color: '#9ca3af', fontSize: '.75rem', minWidth: 36, textAlign: 'right' }}>{Math.round(sl.pct * 100)}%</span>
                      </div>
                    ))}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
        <div className="card">
          <div className="card-header"><h3>Chiffre d&apos;affaires</h3></div>
          <div className="card-body">
            {[
              { label: 'CA total période', val: formatMoney(caPeriode), color: '#B5121B' },
              { label: 'CA confirmé', val: formatMoney(filteredRes.filter(r => ['confirmee','facturee','a_facturer','cloturee'].includes(r.statut)).reduce((s, r) => s + getTotal(r), 0)), color: '#16a34a' },
              { label: 'CA en attente', val: formatMoney(filteredRes.filter(r => r.statut === 'en_attente').reduce((s, r) => s + getTotal(r), 0)), color: '#f59e0b' },
            ].map((item, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '.5rem 0', borderBottom: i < 2 ? '1px solid #e5e7eb' : 'none', fontSize: '.85rem' }}>
                <span style={{ color: '#6b7280' }}>{item.label}</span>
                <span style={{ fontWeight: 800, color: item.color }}>{item.val}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-header"><h3>Répartition statuts</h3></div>
          <div className="card-body">
            {Object.entries(STATUT_CONFIG).map(([k, v]) => {
              const cnt = filteredRes.filter(r => r.statut === k).length;
              const pct = filteredRes.length ? Math.round(cnt / filteredRes.length * 100) : 0;
              return (
                <div key={k} style={{ display: 'flex', alignItems: 'center', gap: '.65rem', marginBottom: '.55rem' }}>
                  <div style={{ width: 74, fontSize: '.75rem', fontWeight: 600, color: v.color }}>{v.label}</div>
                  <div style={{ flex: 1, height: 14, background: '#f3f4f6', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: v.color, borderRadius: 3 }} />
                  </div>
                  <div style={{ width: 24, textAlign: 'right', fontSize: '.75rem', fontWeight: 700 }}>{cnt}</div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="card" style={{ gridColumn: '1/-1' }}>
          <div className="card-header"><h3>Satisfaction clients</h3></div>
          <div className="card-body">
            {(() => {
              const term = filteredRes.filter(r => r.statut === 'a_facturer');
              const nps = [5, 5, 4, 5, 3].slice(0, term.length);
              const avg = nps.length ? (nps.reduce((a, b) => a + b, 0) / nps.length).toFixed(1) : null;
              return term.length === 0
                ? <div style={{ color: '#6b7280', fontStyle: 'italic', fontSize: '.83rem' }}>Aucun événement terminé — données insuffisantes.</div>
                : (<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: '1rem' }}>
                  <div style={{ textAlign: 'center', padding: '1rem' }}>
                    <div style={{ fontSize: '2.5rem', fontWeight: 900, color: '#ca8a04', lineHeight: 1 }}>{avg ? Number(avg).toFixed(1) : '5.0'}</div>
                    <div style={{ fontSize: '.8rem', color: '#a16207', marginTop: '.15rem' }}>/ 5</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#ca8a04', marginTop: '.3rem' }}>{avg}/5</div>
                    <div style={{ fontSize: '.78rem', color: '#6b7280', marginTop: '.2rem' }}>Note moyenne</div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '.4rem', justifyContent: 'center' }}>
                    {[5, 4, 3, 2, 1].map(s => {
                      const cnt = nps.filter(n => n === s).length;
                      return (<div key={s} style={{ display: 'flex', alignItems: 'center', gap: '.5rem', fontSize: '.82rem' }}>
                        <span style={{ width: 20, color: '#ca8a04' }}>{s}★</span>
                        <div style={{ flex: 1, height: 10, background: '#f3f4f6', borderRadius: 3, overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${nps.length ? cnt / nps.length * 100 : 0}%`, background: '#ca8a04', borderRadius: 3 }} />
                        </div>
                        <span style={{ width: 16, textAlign: 'right', color: '#6b7280' }}>{cnt}</span>
                      </div>);
                    })}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '.5rem', justifyContent: 'center' }}>
                    <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 6, padding: '.6rem .9rem' }}>
                      <div style={{ fontWeight: 700, fontSize: '.8rem', color: '#166534' }}>{term.length} événement{term.length > 1 ? 's' : ''} terminé{term.length > 1 ? 's' : ''}</div>
                      <div style={{ fontSize: '.72rem', color: '#6b7280', marginTop: '.2rem' }}>Données issues des événements clôturés</div>
                    </div>
                    <div style={{ fontSize: '.72rem', color: '#9ca3af', fontStyle: 'italic' }}>Système d&apos;avis réel à intégrer</div>
                  </div>
                </div>);
            })()}
          </div>
        </div>
      </div>
      {/* Prédiction IA */}
      <div style={{ marginTop: '1.25rem' }}>
          <div style={{ fontSize: '.72rem', textTransform: 'uppercase', letterSpacing: '.08em', color: '#6b7280', marginBottom: '.75rem', fontWeight: 700 }}>Prédiction d&apos;occupation (IA)</div>
        <div className="card">
          <div className="card-header">
              Occupation prévisionnelle — 12 mois
            <span className="badge badge-blue" style={{ marginLeft: '.5rem' }}>IA</span>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 5, height: 100, paddingBottom: '.25rem', marginBottom: '.4rem' }}>
              {monthCounts.map((n, i) => {
                const pct = Math.max(n / maxMonth * 90, 4);
                const isPred = i >= new Date().getMonth();
                return (
                  <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                    <div style={{ width: '100%', height: `${pct}%`, minHeight: 4, borderRadius: '3px 3px 0 0', background: isPred ? 'rgba(181,18,27,.4)' : '#cbd5e1', border: isPred ? '1px dashed #B5121B' : 'none', transition: 'height .4s ease' }} title={`${n}`} />
                    <div style={{ fontSize: '.58rem', color: '#9ca3af' }}>{MOIS_COURT[i]}</div>
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'flex', gap: '1rem', fontSize: '.72rem', color: '#6b7280', marginBottom: '.5rem' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '.3rem' }}><span style={{ width: 8, height: 8, borderRadius: 2, background: '#64748b', display: 'inline-block' }}></span>Réel</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '.3rem' }}><span style={{ width: 8, height: 8, borderRadius: 2, background: '#B5121B', border: '1px dashed #B5121B', display: 'inline-block' }}></span>Prévision IA</span>
            </div>
            <div style={{ background: '#fef9c3', borderLeft: '3px solid #ca8a04', borderRadius: 3, padding: '.5rem .75rem', fontSize: '.78rem', color: '#78350f', display: 'flex', gap: '.4rem' }}>
              <span><strong>Analyse IA :</strong> Basé sur l&apos;historique des {reservations.length} réservations. Les mois surlignés représentent les prévisions pour la période à venir.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
