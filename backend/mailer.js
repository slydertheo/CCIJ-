'use strict';
/**
 * Mailer CJ — enregistre les emails dans email_logs et les envoie via SMTP si configuré.
 * Si SMTP_HOST n'est pas défini, mode simulation (statut = 'simule').
 */
const pool   = require('./db');
const crypto = require('crypto');

const SMTP = process.env.SMTP_HOST ? {
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587', 10),
  user: process.env.SMTP_USER,
  pass: process.env.SMTP_PASS,
  from: process.env.SMTP_FROM || 'noreply@cj.ch',
} : null;

async function sendMail({ to, subject, html, reservationId = null, type = 'autre' }) {
  let statut = 'simule';
  let erreur = null;

  if (SMTP) {
    try {
      const nodemailer = require('nodemailer');
      const transporter = nodemailer.createTransport({
        host: SMTP.host, port: SMTP.port, secure: SMTP.port === 465,
        auth: { user: SMTP.user, pass: SMTP.pass },
      });
      await transporter.sendMail({ from: SMTP.from, to, subject, html });
      statut = 'envoye';
    } catch (e) {
      statut = 'echec';
      erreur = e.message;
      console.warn(`[mailer] Échec envoi à ${to}: ${e.message}`);
    }
  }

  await pool.query(
    `INSERT INTO email_logs (reservation_id, destinataire, sujet, corps, type, statut, erreur)
     VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [reservationId, to, subject, html, type, statut, erreur]
  ).catch(e => console.warn('[mailer] Log failed:', e.message));

  return statut;
}

/* ── Templates ── */
function tpl(content) {
  return `<div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#1a1a1a">
    <div style="background:#B5121B;padding:12px 20px;border-radius:6px 6px 0 0">
      <span style="color:white;font-weight:800;font-size:1.1rem">CJ – Chambre de commerce et d'industrie du Jura</span>
    </div>
    <div style="border:1px solid #e5e7eb;border-top:none;padding:24px;border-radius:0 0 6px 6px">
      ${content}
    </div>
    <p style="font-size:.75rem;color:#9ca3af;margin-top:12px;text-align:center">
      Chambre de commerce et d'industrie du Jura · www.cj.ch
    </p>
  </div>`;
}

async function sendConfirmationDemande(r) {
  const to = r.client?.email; if (!to) return;
  await sendMail({
    to, reservationId: r.id, type: 'confirmation_demande',
    subject: `CJ – Votre demande de réservation a bien été reçue (${r.id})`,
    html: tpl(`
      <h2 style="color:#B5121B;margin-top:0">Demande reçue ✓</h2>
      <p>Bonjour ${r.client?.prenom} ${r.client?.nom},</p>
      <p>Nous avons bien reçu votre demande de réservation pour le <strong>${new Date(r.date + 'T00:00').toLocaleDateString('fr-CH')}</strong>.</p>
      <p>Votre dossier est en cours d'examen par notre équipe. Vous recevrez une confirmation dès que possible.</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0">
        <tr><td style="padding:6px;color:#6b7280;width:40%">Référence</td><td style="padding:6px;font-weight:700">${r.id}</td></tr>
        <tr style="background:#f9fafb"><td style="padding:6px;color:#6b7280">Date</td><td style="padding:6px">${new Date(r.date + 'T00:00').toLocaleDateString('fr-CH')}</td></tr>
        <tr><td style="padding:6px;color:#6b7280">Participants</td><td style="padding:6px">${r.participants} personnes</td></tr>
      </table>
      <p>Pour toute question, contactez-nous à <a href="mailto:ccjura@cj.ch">ccjura@cj.ch</a>.</p>
    `),
  });
}

async function sendConfirmationReservation(r) {
  const to = r.client?.email; if (!to) return;
  await sendMail({
    to, reservationId: r.id, type: 'confirmation',
    subject: `CJ – Votre réservation est confirmée (${r.id})`,
    html: tpl(`
      <h2 style="color:#22c55e;margin-top:0">Réservation confirmée ✓</h2>
      <p>Bonjour ${r.client?.prenom} ${r.client?.nom},</p>
      <p>Nous avons le plaisir de vous confirmer votre réservation pour le <strong>${new Date(r.date + 'T00:00').toLocaleDateString('fr-CH')}</strong>.</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0">
        <tr><td style="padding:6px;color:#6b7280;width:40%">Référence</td><td style="padding:6px;font-weight:700">${r.id}</td></tr>
        <tr style="background:#f9fafb"><td style="padding:6px;color:#6b7280">Date</td><td style="padding:6px">${new Date(r.date + 'T00:00').toLocaleDateString('fr-CH')}</td></tr>
        <tr><td style="padding:6px;color:#6b7280">Participants</td><td style="padding:6px">${r.participants} personnes</td></tr>
        <tr style="background:#f9fafb"><td style="padding:6px;color:#6b7280">Créneaux</td><td style="padding:6px">${(r.creneaux||[]).join(', ')}</td></tr>
      </table>
      <p><strong>Important :</strong> Des modifications (participants, disposition) sont possibles jusqu'à J-7 avant l'événement.</p>
      <p>Pour toute question, contactez-nous à <a href="mailto:ccjura@cj.ch">ccjura@cj.ch</a>.</p>
    `),
  });
}

async function sendRappelJ7(r) {
  const to = r.client?.email; if (!to) return;
  await sendMail({
    to, reservationId: r.id, type: 'rappel_j7',
    subject: `CJ – Rappel : votre événement dans 7 jours (${r.id})`,
    html: tpl(`
      <h2 style="color:#f59e0b;margin-top:0">Rappel J-7 ⏰</h2>
      <p>Bonjour ${r.client?.prenom} ${r.client?.nom},</p>
      <p>Votre événement chez CJ approche ! Il aura lieu le <strong>${new Date(r.date + 'T00:00').toLocaleDateString('fr-CH')}</strong>.</p>
      <p style="background:#fef3c7;padding:12px;border-radius:6px;border-left:4px solid #f59e0b">
        <strong>Attention :</strong> À partir de maintenant, aucune modification ne peut être apportée à votre dossier.
      </p>
      <p>Pour toute urgence, contactez-nous au <strong>+41 32 421 45 45</strong> ou à <a href="mailto:ccjura@cj.ch">ccjura@cj.ch</a>.</p>
    `),
  });
}

async function sendAnnulation(r, motif = '') {
  const to = r.client?.email; if (!to) return;
  await sendMail({
    to, reservationId: r.id, type: 'annulation',
    subject: `CJ – Annulation de votre réservation (${r.id})`,
    html: tpl(`
      <h2 style="color:#ef4444;margin-top:0">Réservation annulée</h2>
      <p>Bonjour ${r.client?.prenom} ${r.client?.nom},</p>
      <p>Votre réservation du <strong>${new Date(r.date + 'T00:00').toLocaleDateString('fr-CH')}</strong> a été annulée.</p>
      ${motif ? `<p><strong>Motif :</strong> ${motif}</p>` : ''}
      <p>Pour toute question, contactez-nous à <a href="mailto:ccjura@cj.ch">ccjura@cj.ch</a>.</p>
    `),
  });
}

async function sendFacture(r, montantTTC) {
  const to = r.client?.email; if (!to) return;
  await sendMail({
    to, reservationId: r.id, type: 'facture',
    subject: `CJ – Facture ${r.facture_num} (${r.id})`,
    html: tpl(`
      <h2 style="color:#B5121B;margin-top:0">Facture ${r.facture_num}</h2>
      <p>Bonjour ${r.client?.prenom} ${r.client?.nom},</p>
      <p>Veuillez trouver ci-joint le récapitulatif de votre événement du <strong>${new Date(r.date + 'T00:00').toLocaleDateString('fr-CH')}</strong>.</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0">
        <tr><td style="padding:6px;color:#6b7280;width:60%">Référence</td><td style="padding:6px;font-weight:700">${r.facture_num}</td></tr>
        <tr style="background:#f9fafb"><td style="padding:6px;color:#6b7280">Montant TTC</td><td style="padding:6px;font-weight:800;color:#B5121B;font-size:1.1rem">CHF ${montantTTC?.toFixed(2) ?? '—'}</td></tr>
        <tr><td style="padding:6px;color:#6b7280">Délai de paiement</td><td style="padding:6px">30 jours</td></tr>
      </table>
      <p>Pour toute question, contactez-nous à <a href="mailto:ccjura@cj.ch">ccjura@cj.ch</a>.</p>
    `),
  });
}

async function sendRelance(r, montantTTC) {
  const to = r.client?.email; if (!to) return;
  await sendMail({
    to, reservationId: r.id, type: 'relance',
    subject: `CJ – Rappel de paiement (${r.facture_num || r.id})`,
    html: tpl(`
      <h2 style="color:#f59e0b;margin-top:0">Rappel de paiement</h2>
      <p>Bonjour ${r.client?.prenom} ${r.client?.nom},</p>
      <p>Sauf erreur de notre part, le règlement de votre facture <strong>${r.facture_num || r.id}</strong> est toujours en attente.</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0">
        <tr style="background:#fef3c7"><td style="padding:6px;font-weight:700">Montant dû</td><td style="padding:6px;font-weight:800;color:#B5121B">CHF ${montantTTC?.toFixed(2) ?? '—'}</td></tr>
      </table>
      <p>Merci de régulariser votre situation dans les meilleurs délais.</p>
      <p>Pour toute question, contactez-nous à <a href="mailto:ccjura@cj.ch">ccjura@cj.ch</a>.</p>
    `),
  });
}

module.exports = { sendMail, sendConfirmationDemande, sendConfirmationReservation, sendRappelJ7, sendAnnulation, sendFacture, sendRelance };
