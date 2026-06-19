'use strict';

const pool = require('./db');

/**
 * Enregistre une action dans le journal d'audit.
 * Non-bloquant : les erreurs sont seulement loguées en console.
 *
 * @param {string}      acteur         - Login de l'utilisateur (depuis X-CJ-Acteur header)
 * @param {string}      action         - Type d'action (ex: 'reservation:created')
 * @param {string|null} reservation_id - ID de réservation concernée (optionnel)
 * @param {object|null} detail         - Données contextuelles (optionnel)
 */
async function log(acteur, action, reservation_id = null, detail = null) {
  try {
    await pool.query(
      `INSERT INTO journal_actions (acteur, action, reservation_id, detail)
       VALUES ($1, $2, $3, $4)`,
      [
        acteur || 'système',
        action,
        reservation_id || null,
        detail ? JSON.stringify(detail) : null,
      ]
    );
  } catch (err) {
    console.warn('[journal] Erreur d\'enregistrement :', err.message);
  }
}

module.exports = { log };
