'use client';
import { useState, useEffect } from 'react';
import { formatMoney, calcPrix, DEFAULT_CATERING_OPTIONS } from '@/lib/data';
import { useAdmin } from '../../app/admin/_context';
import { SLOT_LABEL, DISP_LABEL, sortCreneaux } from '../../app/admin/_types';

export function ModalPreFacturation() {
  const { preBillRes, setPreBillRes, doAction, setResRabais, config } = useAdmin();

  const [rabaisInput, setRabaisInput] = useState('');
  const [saving, setSaving]           = useState(false);
  const [err, setErr]                 = useState<string | null>(null);

  useEffect(() => {
    if (preBillRes) {
      setRabaisInput(String(preBillRes.rabais_pct ?? 0));
      setErr(null);
    }
  }, [preBillRes?.id]);

  if (!preBillRes) return null;

  /* Price calculation */
  const catOpts = Array.isArray((config as Record<string, unknown>).catering_options)
    ? (config as Record<string, unknown>).catering_options as { id: string; price: number }[]
    : DEFAULT_CATERING_OPTIONS;
  const cateringPrices: Record<string, number> = {};
  catOpts.forEach(o => { cateringPrices[o.id] = o.price; });
  const safe = { ...preBillRes, creneaux: preBillRes.creneaux ?? [], catering: preBillRes.catering ?? [], supplements: preBillRes.supplements ?? [] };
  const { lignes, total: brut } = calcPrix(safe, cateringPrices);

  const pctSaved   = preBillRes.rabais_pct ?? 0;
  const pctDisplay = parseFloat(rabaisInput.replace(',', '.'));
  const pctValid   = !isNaN(pctDisplay) && pctDisplay >= 0 && pctDisplay < 100;
  const pctToUse   = pctValid ? pctDisplay : pctSaved;
  const rabaisMontant = pctToUse > 0 ? Math.round(brut * pctToUse / 100 * 100) / 100 : 0;
  const totalNet      = pctToUse > 0 ? Math.round(brut * (1 - pctToUse / 100) * 100) / 100 : brut;

  const rabaisChanged = pctValid && pctDisplay !== pctSaved;

  const handleConfirm = async () => {
    if (!pctValid) { setErr('Rabais invalide (0–99.99)'); return; }
    setSaving(true);
    setErr(null);
    try {
      if (rabaisChanged) {
        await setResRabais(preBillRes.id, pctDisplay);
      }
      setPreBillRes(null);
      await doAction(preBillRes.id, 'bill');
    } catch (e) {
      setErr((e as Error).message ?? 'Erreur');
      setSaving(false);
    }
  };

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.55)', zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
      onClick={e => { if (e.target === e.currentTarget && !saving) setPreBillRes(null); }}
    >
      <div style={{ background: 'white', borderRadius: 12, maxWidth: 520, width: '100%', maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 24px 64px rgba(0,0,0,.28)' }}>

        {/* Header */}
        <div style={{ padding: '1rem 1.4rem', display: 'flex', alignItems: 'center', gap: '.7rem', borderBottom: '1px solid #e5e7eb', background: '#fafafa' }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '1rem', fontWeight: 800 }}>Confirmation avant facturation</div>
            <div style={{ fontSize: '.75rem', color: '#6b7280', marginTop: '.1rem' }}>
              {preBillRes.client?.societe ?? `${preBillRes.client?.prenom} ${preBillRes.client?.nom}`} · {new Date(preBillRes.date + 'T00:00').toLocaleDateString('fr-FR')}
            </div>
          </div>
          <button onClick={() => setPreBillRes(null)} disabled={saving}
            style={{ background: 'none', border: 'none', fontSize: '1.15rem', cursor: 'pointer', color: '#9ca3af', lineHeight: 1 }}>×</button>
        </div>

        <div style={{ overflowY: 'auto', padding: '1.1rem 1.4rem', display: 'flex', flexDirection: 'column', gap: '.85rem' }}>

          {/* Résumé réservation */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.35rem .9rem' }}>
            {([
              ['Créneaux', sortCreneaux(preBillRes.creneaux ?? []).map(c => SLOT_LABEL[c]).join(' + ')],
              ['Participants', `${preBillRes.participants} personnes`],
              ['Disposition', DISP_LABEL[preBillRes.disposition] ?? preBillRes.disposition],
              ['Type', preBillRes.type_evenement ?? '—'],
            ] as [string, string][]).map(([k, v]) => (
              <div key={k} style={{ fontSize: '.8rem' }}>
                <span style={{ color: '#6b7280', fontWeight: 600, textTransform: 'uppercase', fontSize: '.68rem', letterSpacing: '.04em' }}>{k} </span>
                <span style={{ fontWeight: 600 }}>{v}</span>
              </div>
            ))}
          </div>

          {/* Détail prix */}
          <div style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 8, padding: '.75rem 1rem' }}>
            <div style={{ fontWeight: 700, fontSize: '.74rem', color: '#374151', textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: '.5rem' }}>Détail du prix</div>
            {lignes.map((l, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.8rem', padding: '.12rem 0', color: '#374151' }}>
                <span>{l.lib}</span><span>{formatMoney(l.prix)}</span>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.82rem', fontWeight: 600, padding: '.3rem 0 0', borderTop: '1px solid #e5e7eb', marginTop: '.3rem' }}>
              <span>Sous-total brut</span><span>{formatMoney(brut)}</span>
            </div>
          </div>

          {/* Rabais éditable */}
          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '.85rem 1rem' }}>
            <div style={{ fontWeight: 700, fontSize: '.78rem', color: '#15803d', marginBottom: '.5rem' }}>Rabais à appliquer</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '.6rem' }}>
              <input
                type="number" min="0" max="99" step="0.5"
                className="form-control"
                style={{ width: 90, fontSize: '.9rem', fontWeight: 700, padding: '.35rem .55rem', height: 'auto' }}
                value={rabaisInput}
                onChange={e => { setRabaisInput(e.target.value); setErr(null); }}
                disabled={saving}
              />
              <span style={{ fontSize: '.88rem', fontWeight: 600, color: '#374151' }}>%</span>
              {pctToUse > 0 && (
                <span style={{ fontSize: '.82rem', color: '#16a34a', fontWeight: 700, marginLeft: '.25rem' }}>
                  → − {formatMoney(rabaisMontant)}
                </span>
              )}
              {rabaisChanged && (
                <span style={{ fontSize: '.73rem', color: '#f59e0b', fontWeight: 700, marginLeft: 'auto' }}>
                  ⚠ sera enregistré
                </span>
              )}
            </div>
            <div style={{ fontSize: '.72rem', color: '#6b7280', marginTop: '.35rem' }}>
              Laisser à 0 pour ne pas appliquer de rabais. La valeur sera sauvegardée sur la réservation.
            </div>
          </div>

          {/* Total final */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '.65rem .9rem', background: pctToUse > 0 ? '#fef2f2' : '#f9fafb', border: `1px solid ${pctToUse > 0 ? '#fecaca' : '#e5e7eb'}`, borderRadius: 8 }}>
            <span style={{ fontWeight: 800, fontSize: '.95rem' }}>Total TTC facturé</span>
            <span style={{ fontWeight: 900, fontSize: '1.25rem', color: '#B5121B' }}>{formatMoney(totalNet)}</span>
          </div>

          {err && <div style={{ background: '#fee2e2', color: '#b91c1c', borderRadius: 6, padding: '.45rem .85rem', fontSize: '.82rem', fontWeight: 600 }}>{err}</div>}
        </div>

        {/* Footer actions */}
        <div style={{ padding: '.9rem 1.4rem', borderTop: '1px solid #e5e7eb', display: 'flex', gap: '.55rem', justifyContent: 'flex-end', background: '#fafafa' }}>
          <button className="btn btn-ghost btn-sm" onClick={() => setPreBillRes(null)} disabled={saving}>
            Annuler
          </button>
          <button
            className="btn btn-primary"
            onClick={handleConfirm}
            disabled={saving || !pctValid}
            style={{ fontWeight: 700, minWidth: 160 }}
          >
            {saving ? 'En cours…' : `✓ Confirmer et facturer — ${formatMoney(totalNet)}`}
          </button>
        </div>

      </div>
    </div>
  );
}
