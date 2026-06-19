'use client';
import { useState, useEffect } from 'react';
import { formatMoney, calcPrix, DEFAULT_CATERING_OPTIONS } from '@/lib/data';
import { useAdmin } from '../../app/admin/_context';
import { STATUT_CONFIG, SLOT_LABEL, DISP_LABEL, sortCreneaux } from '../../app/admin/_types';

export function ModalDetailReservation() {
  const { detailRes, setDetailRes, getTotal, doAction, sendRappelJ7, setResRabais, setPreBillRes, config } = useAdmin();

  // Calcul J-7
  const isLocked = detailRes ? (() => {
    const d = new Date(detailRes.date + 'T00:00'); const t = new Date(); t.setHours(0,0,0,0);
    return Math.floor((d.getTime() - t.getTime()) / 86400000) <= 7;
  })() : false;
  const isToday = detailRes ? detailRes.date === new Date().toISOString().slice(0,10) : false;
  const [editingRabais, setEditingRabais] = useState(false);
  const [rabaisInput, setRabaisInput]     = useState('');
  const [rabaisMsg, setRabaisMsg]         = useState<string | null>(null);

  useEffect(() => {
    if (detailRes) {
      setRabaisInput(String(detailRes.rabais_pct ?? 0));
      setEditingRabais(false);
      setRabaisMsg(null);
    }
  }, [detailRes?.id]);

  if (!detailRes) return null;

  // Price breakdown
  const catOpts = Array.isArray((config as Record<string, unknown>).catering_options)
    ? (config as Record<string, unknown>).catering_options as { id: string; price: number }[]
    : DEFAULT_CATERING_OPTIONS;
  const cateringPrices: Record<string, number> = {};
  catOpts.forEach((o) => { cateringPrices[o.id] = o.price; });
  const safe = { ...detailRes, creneaux: detailRes.creneaux ?? [], catering: detailRes.catering ?? [], supplements: detailRes.supplements ?? [] };
  const { lignes, total: brut } = calcPrix(safe, cateringPrices);
  const rabaisPct = detailRes.rabais_pct ?? 0;
  const rabaisMontant = rabaisPct > 0 ? Math.round(brut * (rabaisPct / 100) * 100) / 100 : 0;
  const totalNet = rabaisPct > 0 ? Math.round(brut * (1 - rabaisPct / 100) * 100) / 100 : brut;

  const saveRabais = async () => {
    const pct = parseFloat(rabaisInput.replace(',', '.'));
    if (isNaN(pct) || pct < 0 || pct >= 100) { setRabaisMsg('Valeur invalide (0–99.99)'); return; }
    setRabaisMsg(null);
    await setResRabais(detailRes.id, pct);
    setEditingRabais(false);
    setRabaisMsg(`Rabais de ${pct} % enregistré.`);
    setTimeout(() => setRabaisMsg(null), 3000);
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }} onClick={e => { if (e.target === e.currentTarget) setDetailRes(null); }}>
      <div style={{ background: 'white', borderRadius: 10, maxWidth: 680, width: '100%', maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 60px rgba(0,0,0,.25)' }}>
        {/* Header */}
        <div style={{ padding: '1rem 1.4rem', display: 'flex', alignItems: 'center', gap: '.7rem', borderBottom: '1px solid #e5e7eb' }}>
          <h3 style={{ flex: 1, fontSize: '1rem', fontWeight: 800 }}>Réservation {detailRes.id}</h3>
          <span style={{ padding: '.22rem .65rem', borderRadius: 999, fontSize: '.73rem', fontWeight: 700, background: (STATUT_CONFIG[detailRes.statut]?.color ?? '#999') + '22', color: STATUT_CONFIG[detailRes.statut]?.color ?? '#999' }}>{STATUT_CONFIG[detailRes.statut]?.label ?? detailRes.statut}</span>
          <button onClick={() => setDetailRes(null)} style={{ background: 'none', border: 'none', fontSize: '1rem', cursor: 'pointer', color: '#6b7280' }}>×</button>
        </div>

        <div style={{ overflowY: 'auto', padding: '1.15rem 1.4rem' }}>
          {/* Client & event info */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.45rem 1.3rem', marginBottom: '.9rem' }}>
            {[
              ['Prénom Nom', `${detailRes.client?.prenom ?? ''} ${detailRes.client?.nom ?? ''}`],
              ['Date', new Date(detailRes.date + 'T00:00').toLocaleDateString('fr-FR')],
              ['Société', detailRes.client?.societe ?? '—'],
              ['Créneaux', sortCreneaux(detailRes.creneaux ?? []).map(c => SLOT_LABEL[c]).join(' + ')],
              ['Email', detailRes.client?.email ?? '—'],
              ['Participants', `${detailRes.participants} personnes`],
              ['Téléphone', detailRes.client?.tel ?? '—'],
              ['Disposition', DISP_LABEL[detailRes.disposition] ?? detailRes.disposition],
            ].map(([k, v]) => (
              <div key={k} style={{ padding: '.38rem 0', borderBottom: '1px solid #f3f4f6' }}>
                <div style={{ fontSize: '.7rem', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: '.12rem' }}>{k}</div>
                <div style={{ fontSize: '.83rem' }}>{v}</div>
              </div>
            ))}
          </div>

          {detailRes.notes && <div style={{ background: '#f9fafb', borderRadius: 6, padding: '.6rem .85rem', fontSize: '.82rem', marginBottom: '.75rem' }}><strong>Notes :</strong> {detailRes.notes}</div>}

          {/* Price breakdown */}
          <div style={{ background: '#f9fafb', borderRadius: 8, padding: '.75rem 1rem', marginBottom: '.75rem', border: '1px solid #e5e7eb' }}>
            <div style={{ fontWeight: 700, fontSize: '.78rem', color: '#374151', marginBottom: '.5rem', textTransform: 'uppercase', letterSpacing: '.04em' }}>Détail du prix</div>
            {lignes.map((l, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.8rem', padding: '.15rem 0', color: '#374151' }}>
                <span>{l.lib}</span><span>{formatMoney(l.prix)}</span>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.82rem', padding: '.3rem 0 .15rem', borderTop: '1px solid #e5e7eb', marginTop: '.3rem', fontWeight: 600 }}>
              <span>Sous-total</span><span>{formatMoney(brut)}</span>
            </div>

            {/* Rabais row */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '.35rem 0', borderTop: '1px dashed #e5e7eb', marginTop: '.15rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', flex: 1 }}>
                <span style={{ fontSize: '.8rem', fontWeight: 600, color: '#16a34a' }}>Rabais</span>
                {editingRabais ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '.35rem' }}>
                    <input
                      type="number" min="0" max="99" step="0.5"
                      className="form-control"
                      style={{ width: 72, fontSize: '.8rem', padding: '.2rem .4rem', height: 'auto' }}
                      value={rabaisInput}
                      onChange={e => setRabaisInput(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') saveRabais(); if (e.key === 'Escape') setEditingRabais(false); }}
                      autoFocus
                    />
                    <span style={{ fontSize: '.8rem' }}>%</span>
                    <button className="btn btn-primary btn-sm" style={{ fontSize: '.72rem', padding: '.18rem .55rem' }} onClick={saveRabais}>OK</button>
                    <button className="btn btn-ghost btn-sm" style={{ fontSize: '.72rem' }} onClick={() => { setEditingRabais(false); setRabaisInput(String(detailRes.rabais_pct ?? 0)); }}>Annuler</button>
                  </div>
                ) : (
                  <button
                    onClick={() => { setEditingRabais(true); setRabaisMsg(null); }}
                    style={{ background: '#dcfce7', border: 'none', borderRadius: 6, padding: '.18rem .55rem', fontSize: '.75rem', fontWeight: 700, cursor: 'pointer', color: '#15803d' }}
                    title="Modifier le rabais"
                  >
                    {rabaisPct > 0 ? `${rabaisPct} %` : '+ Appliquer un rabais'}
                  </button>
                )}
              </div>
              {rabaisPct > 0 && <span style={{ fontSize: '.82rem', fontWeight: 600, color: '#16a34a' }}>− {formatMoney(rabaisMontant)}</span>}
            </div>
            {rabaisMsg && <div style={{ fontSize: '.75rem', color: rabaisMsg.startsWith('Valeur') ? '#ef4444' : '#16a34a', fontWeight: 600, marginTop: '.25rem' }}>{rabaisMsg}</div>}

            {/* Total net */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '.5rem 0 .1rem', borderTop: '2px solid #e5e7eb', marginTop: '.25rem' }}>
              <span style={{ fontWeight: 800 }}>Total TTC</span>
              <span style={{ fontWeight: 900, fontSize: '1.15rem', color: '#B5121B' }}>{formatMoney(totalNet)}</span>
            </div>
          </div>

          {detailRes.facture_num && <div style={{ fontSize: '.82rem', color: '#16a34a', fontWeight: 700 }}>{detailRes.facture_num}</div>}
        </div>

        {/* Badge J-7 */}
        {isLocked && detailRes.statut === 'confirmee' && (
          <div style={{ margin: '0 1.4rem .5rem', background: '#fef3c7', border: '1px solid #fde68a', borderRadius: 6, padding: '.45rem .85rem', fontSize: '.78rem', fontWeight: 700, color: '#92400e', display: 'flex', alignItems: 'center', gap: '.4rem' }}>
            ⚠ Dossier verrouillé (J-7) — plus aucune modification possible
          </div>
        )}

        {/* Actions */}
        <div style={{ padding: '.85rem 1.4rem', borderTop: '1px solid #e5e7eb', display: 'flex', gap: '.45rem', flexWrap: 'wrap' }}>
          <button className="btn btn-ghost btn-sm" onClick={() => setDetailRes(null)}>Fermer</button>

          {/* À confirmer */}
          {detailRes.statut === 'en_attente' && <>
            <button className="btn btn-sm" style={{ background: '#16a34a', color: 'white', border: 'none' }} onClick={() => doAction(detailRes.id, 'confirm')}>✓ Confirmer</button>
            <button className="btn btn-sm" style={{ background: '#ef4444', color: 'white', border: 'none' }} onClick={() => doAction(detailRes.id, 'refuse')}>✕ Refuser</button>
          </>}

          {/* Confirmée */}
          {detailRes.statut === 'confirmee' && <>
            {isToday && <button className="btn btn-sm" style={{ background: '#3b82f6', color: 'white', border: 'none' }} onClick={() => doAction(detailRes.id, 'start')}>▶ Démarrer</button>}
            {!detailRes.rappel_envoye && isLocked && (
              <button className="btn btn-sm" style={{ background: '#f59e0b', color: 'white', border: 'none' }} onClick={() => sendRappelJ7(detailRes.id)}>📧 Rappel J-7</button>
            )}
            <button className="btn btn-primary btn-sm" onClick={() => { setDetailRes(null); setPreBillRes(detailRes); }}>Facturer</button>
            <button className="btn btn-sm" style={{ background: '#ef4444', color: 'white', border: 'none' }} onClick={() => doAction(detailRes.id, 'cancel')}>Annuler</button>
          </>}

          {/* En cours */}
          {detailRes.statut === 'en_cours' && <>
            <button className="btn btn-sm" style={{ background: '#8b5cf6', color: 'white', border: 'none' }} onClick={() => doAction(detailRes.id, 'terminate')}>■ Terminer</button>
          </>}

          {/* Facturée */}
          {detailRes.statut === 'facturee' && <>
            <button className="btn btn-sm" style={{ background: '#16a34a', color: 'white', border: 'none' }} onClick={() => doAction(detailRes.id, 'close')}>✓ Clôturer (paiement reçu)</button>
            <button className="btn btn-sm" style={{ background: '#f97316', color: 'white', border: 'none' }} onClick={() => doAction(detailRes.id, 'relance')}>📧 Relance impayé</button>
          </>}

          {/* À facturer */}
          {detailRes.statut === 'a_facturer' && <>
            <button className="btn btn-sm" style={{ background: '#16a34a', color: 'white', border: 'none' }} onClick={() => doAction(detailRes.id, 'close')}>✓ Clôturer</button>
            <button className="btn btn-primary btn-sm" onClick={() => { setDetailRes(null); setPreBillRes(detailRes); }}>Facturer</button>
          </>}

          {/* Relance */}
          {detailRes.statut === 'relance' && <>
            <button className="btn btn-sm" style={{ background: '#16a34a', color: 'white', border: 'none' }} onClick={() => doAction(detailRes.id, 'close')}>✓ Paiement reçu</button>
          </>}
        </div>
      </div>
    </div>
  );
}
