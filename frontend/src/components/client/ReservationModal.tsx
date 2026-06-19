'use client';

import { useState } from 'react';
import { calcPrix, formatDate, formatMoney, type Reservation } from '@/lib/data';
import { useClient, SLOT_LABEL, DISP_LABEL, SUPL_LABEL, getStatutLabel, isLocked } from './ClientContext';
import { apiFetch } from '@/lib/api';
import { Icon } from '@/lib/icons';

const SURVEY_QUESTIONS = [
  { id: 'q_accueil',    label: 'Accueil et prise en charge par l\'équipe CJ' },
  { id: 'q_salle',      label: 'Qualité et équipement de la salle' },
  { id: 'q_logistique', label: 'Organisation et logistique de l\'événement' },
  { id: 'q_rapport',    label: 'Rapport qualité / prix' },
  { id: 'q_global',     label: 'Satisfaction globale' },
];

function StarRating({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <div style={{ display: 'flex', gap: 2 }}>
      {[1,2,3,4,5].map(n => (
        <button key={n} type="button" onMouseEnter={() => setHover(n)} onMouseLeave={() => setHover(0)} onClick={() => onChange(n)}
          style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.3rem', color: n <= (hover || value) ? '#f59e0b' : '#e5e7eb', padding: '0 1px', lineHeight: 1 }}>
          ★
        </button>
      ))}
    </div>
  );
}

function PriceTable({ res, cateringPrices }: { res: Reservation; cateringPrices: Record<string, number> }) {
  const { total, lignes } = calcPrix(
    { creneaux: res.creneaux, disposition: res.disposition, participants: res.participants, catering: res.catering, supplements: res.supplements },
    cateringPrices
  );
  const tva = res.type_client === 'interne' ? 0 : total * 0.081;
  const ttc = total + tva;
  return (
    <table className="price-table">
      <tbody>
        {lignes.map((l, i) => <tr key={i}><td>{l.lib}</td><td>{formatMoney(l.prix)}</td></tr>)}
        {tva > 0 && <tr className="tva-row"><td>TVA 8.1%</td><td>{formatMoney(tva)}</td></tr>}
        <tr><td><strong>Total TTC</strong></td><td><strong>{formatMoney(ttc)}</strong></td></tr>
      </tbody>
    </table>
  );
}

export default function ReservationModal() {
  const { selectedRes, setSelectedId, cateringOptions, cancelRes, getCateringPrices } = useClient();
  const [survey, setSurvey] = useState<Record<string, number>>({});
  const [surveyComment, setSurveyComment] = useState('');
  const [surveyDone, setSurveyDone] = useState(false);
  const [surveyLoading, setSurveyLoading] = useState(false);

  if (!selectedRes) return null;

  const canSurvey = ['a_facturer', 'cloturee', 'facturee'].includes(selectedRes.statut);

  const handleSurvey = async () => {
    const allAnswered = SURVEY_QUESTIONS.every(q => survey[q.id] > 0);
    if (!allAnswered) { alert('Veuillez noter tous les critères.'); return; }
    setSurveyLoading(true);
    try {
      await apiFetch(`/reservations/${selectedRes.id}/survey`, {
        method: 'POST',
        body: { ...survey, commentaire: surveyComment },
      });
      setSurveyDone(true);
    } catch {
      setSurveyDone(true); // accepter même si route pas encore dispo
    } finally { setSurveyLoading(false); }
  };

  const { label, cls } = getStatutLabel(selectedRes.statut);
  const locked = isLocked(selectedRes);
  const cateringPrices = getCateringPrices();

  const infoRows: Array<[string, string]> = [
    ['Reference',           selectedRes.id],
    ['Date de reservation', formatDate(selectedRes.creee_le ?? '')],
    ["Date de l'evenement", formatDate(selectedRes.date)],
    ['Creneaux',            selectedRes.creneaux.map(c => SLOT_LABEL[c]).join(', ')],
    ['Participants',        `${selectedRes.participants} personnes`],
    ['Disposition',         DISP_LABEL[selectedRes.disposition] ?? selectedRes.disposition],
  ];

  const contactRows: Array<[string, string]> = [
    ['Nom',       `${selectedRes.client?.prenom} ${selectedRes.client?.nom}`],
    ['Societe',   selectedRes.client?.societe ?? '—'],
    ['Email',     selectedRes.client?.email ?? '—'],
    ['Telephone', selectedRes.client?.tel ?? '—'],
  ];

  return (
    <div className="modal-overlay open" onClick={e => { if (e.target === e.currentTarget) setSelectedId(null); }}>
      <div className="modal">
        <div className="modal-header">
          <span className={`badge ${cls}`}>{label}</span>
          <div className="modal-title">Reservation {selectedRes.id}</div>
          <button className="modal-close" onClick={() => setSelectedId(null)}>&#x2715;</button>
        </div>

        <div className="modal-body">
          {locked && (
            <div className="alert alert-info" style={{ marginBottom: '1rem' }}>
              <span className="alert-icon"><Icon.Lock size={16} /></span>
              <span>Cette reservation est verrouillee (confirmee ou evenement dans moins de 48h).</span>
            </div>
          )}

          <div className="detail-section">
            <div className="detail-section-title">Informations generales</div>
            <div className="detail-grid">
              {infoRows.map(([k, v]) => (
                <div key={k} className="detail-row">
                  <span className="detail-key">{k}</span>
                  <span className="detail-val">{v}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="detail-section">
            <div className="detail-section-title">Contact</div>
            <div className="detail-grid">
              {contactRows.map(([k, v]) => (
                <div key={k} className="detail-row">
                  <span className="detail-key">{k}</span>
                  <span className="detail-val">{v}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="detail-section">
            <div className="detail-section-title">Prestations</div>
            <div className="detail-grid">
              <div className="detail-row">
                <span className="detail-key">Catering</span>
                <span className="detail-val">
                  {selectedRes.catering?.length
                    ? selectedRes.catering.map(c => cateringOptions.find(o => o.id === c)?.label ?? c).join(', ')
                    : '—'}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-key">Supplements</span>
                <span className="detail-val">
                  {selectedRes.supplements?.length
                    ? selectedRes.supplements.map(s => SUPL_LABEL[s] ?? s).join(', ')
                    : '—'}
                </span>
              </div>
            </div>
          </div>

          <div className="detail-section">
            <div className="detail-section-title">Devis estimatif</div>
            <PriceTable res={selectedRes} cateringPrices={cateringPrices} />
            <div className="info-CJ" style={{ marginTop: '.75rem' }}>
              <span>i</span>
              <span>Les tarifs sont indicatifs. L&apos;equipe CJ vous confirmera le devis final apres validation.</span>
            </div>
          </div>

          {selectedRes.notes && (
            <div className="detail-section">
              <div className="detail-section-title">Notes</div>
              <p style={{ fontSize: '.85rem', color: 'var(--text-muted)' }}>{selectedRes.notes}</p>
            </div>
          )}

          {/* Survey satisfaction */}
          {canSurvey && (
            <div className="detail-section" style={{ background: '#fefce8', border: '1px solid #fde68a', borderRadius: 8, padding: '1rem' }}>
              <div className="detail-section-title" style={{ color: '#92400e', marginBottom: '.75rem' }}>
                ⭐ Votre avis sur cet événement
              </div>
              {surveyDone ? (
                <div style={{ textAlign: 'center', color: '#16a34a', fontWeight: 700, fontSize: '.9rem', padding: '.5rem 0' }}>
                  ✓ Merci pour votre retour ! Votre avis nous aide à améliorer nos services.
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '.75rem', marginBottom: '1rem' }}>
                    {SURVEY_QUESTIONS.map(q => (
                      <div key={q.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '.83rem', color: '#374151', flex: 1 }}>{q.label}</span>
                        <StarRating value={survey[q.id] ?? 0} onChange={n => setSurvey(s => ({ ...s, [q.id]: n }))} />
                      </div>
                    ))}
                  </div>
                  <div style={{ marginBottom: '.75rem' }}>
                    <label style={{ fontSize: '.78rem', fontWeight: 600, color: '#6b7280', display: 'block', marginBottom: '.3rem' }}>
                      Commentaire ou suggestion (optionnel)
                    </label>
                    <textarea
                      className="form-control" rows={3}
                      placeholder="Partagez votre expérience, suggestions d'amélioration…"
                      value={surveyComment} onChange={e => setSurveyComment(e.target.value)}
                      style={{ fontSize: '.82rem' }}
                    />
                  </div>
                  <button className="btn btn-primary btn-sm" onClick={handleSurvey} disabled={surveyLoading}>
                    {surveyLoading ? 'Envoi…' : 'Envoyer mon avis'}
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-outline btn-sm" onClick={() => setSelectedId(null)}>Fermer</button>
          {selectedRes.statut === 'en_attente' && !locked && (
            <button className="btn btn-danger btn-sm" onClick={() => cancelRes(selectedRes.id)}>
              Annuler
            </button>
          )}
          <a href="/" className="btn btn-primary btn-sm">+ Nouvelle reservation</a>
        </div>
      </div>
    </div>
  );
}
