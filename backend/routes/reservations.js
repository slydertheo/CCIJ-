'use strict';

const express      = require('express');
const router       = express.Router();
const pool         = require('../db');
const requireAuth  = require('../middleware/auth');
const { log } = require('../journal');
const { getReservationById, createReservation, updateReservation } = require('../services/reservationService');
const mailer = require('../mailer');

/* Vérifie si une réservation est verrouillée (J-7 ou moins) */
function isLocked(dateStr) {
  if (!dateStr) return false;
  const eventDate = new Date(dateStr + 'T00:00:00');
  const today     = new Date(); today.setHours(0,0,0,0);
  const diffDays  = Math.floor((eventDate - today) / 86400000);
  return diffDays <= 7;
}

/* Champs autorisés selon verrouillage */
const FIELDS_AVANT_J7  = ['participants', 'disposition', 'notes', 'catering', 'supplements', 'prestataires', 'demandes', 'rabais_pct'];
const FIELDS_ADMIN_ONLY = ['statut', 'facture_num', 'rappel_envoye', 'avis_envoye', 'adresse_facturation', 'societe_facturation', 'type_evenement'];

/* GET /api/reservations */
router.get('/', async (req, res) => {
  const client = await pool.connect();
  try {
    const { rows: ids } = await client.query(`SELECT id FROM reservations ORDER BY date_evenement DESC`);
    const reservations  = await Promise.all(ids.map(r => getReservationById(client, r.id)));
    res.json(reservations);
  } catch (err) {
    console.error(err); res.status(500).json({ error: err.message });
  } finally { client.release(); }
});

/* GET /api/reservations/:id */
router.get('/:id', async (req, res) => {
  const client = await pool.connect();
  try {
    const r = await getReservationById(client, req.params.id);
    if (!r) return res.status(404).json({ error: 'Not found' });
    res.json(r);
  } catch (err) {
    console.error(err); res.status(500).json({ error: err.message });
  } finally { client.release(); }
});

/* POST /api/reservations */
router.post('/', requireAuth, async (req, res) => {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    const d = req.body;
    const { rows: [{ nextid }] } = await db.query(`
      SELECT 'RES-' || EXTRACT(YEAR FROM NOW())::TEXT || '-' ||
             LPAD((COALESCE(MAX(CAST(SPLIT_PART(id, '-', 3) AS INT)), 0)+1)::TEXT, 3, '0') AS nextid
      FROM reservations WHERE id LIKE 'RES-' || EXTRACT(YEAR FROM NOW())::TEXT || '-%'
    `);
    const id = d.id || nextid;
    await createReservation(db, id, d);
    await db.query('COMMIT');
    const created = await getReservationById(db, id);
    res.status(201).json(created);
    const acteur = req.headers['x-cj-acteur'] || 'système';
    log(acteur, 'reservation:created', id, {
      client: `${d.client?.prenom||''} ${d.client?.nom||''}`.trim(),
      date: d.date, statut: created.statut,
    });
    mailer.sendConfirmationDemande(created).catch(()=>{});
  } catch (err) {
    await db.query('ROLLBACK');
    console.error(err); res.status(500).json({ error: err.message });
  } finally { db.release(); }
});

/* PUT /api/reservations/:id */
router.put('/:id', requireAuth, async (req, res) => {
  const db = await pool.connect();
  try {
    // Récupérer l'état avant modification
    const before = await getReservationById(db, req.params.id);
    if (!before) return res.status(404).json({ error: 'Réservation introuvable.' });

    const newStatut = req.body.statut;
    const isAdmin   = req.user?.roles?.includes('admin') || req.user?.role === 'admin';

    // Verrouillage J-7 pour les modifications non-statut
    if (!newStatut && isLocked(before.date) && !isAdmin) {
      return res.status(403).json({ error: 'Dossier verrouillé (J-7) : aucune modification possible.' });
    }

    await db.query('BEGIN');
    await updateReservation(db, req.params.id, req.body);
    await db.query('COMMIT');
    const updated = await getReservationById(db, req.params.id);
    res.json(updated);

    // Journal
    const acteur = req.headers['x-cj-acteur'] || 'système';
    log(acteur, 'reservation:updated', req.params.id, {
      statut: newStatut,
      client: `${updated.client?.prenom||''} ${updated.client?.nom||''}`.trim(),
      date: updated.date,
    });

    // Emails selon transition de statut
    if (newStatut && newStatut !== before.statut) {
      if (newStatut === 'confirmee') {
        mailer.sendConfirmationReservation(updated).catch(()=>{});
        log(acteur, 'email:confirmation_envoyee', req.params.id, { to: updated.client?.email });
      } else if (newStatut === 'annulee') {
        mailer.sendAnnulation(updated).catch(()=>{});
        log(acteur, 'email:annulation_envoyee', req.params.id, { to: updated.client?.email });
      } else if (newStatut === 'facturee') {
        mailer.sendFacture(updated, null).catch(()=>{});
        log(acteur, 'email:facture_envoyee', req.params.id, { to: updated.client?.email });
      } else if (newStatut === 'relance') {
        mailer.sendRelance(updated, null).catch(()=>{});
        log(acteur, 'email:relance_envoyee', req.params.id, { to: updated.client?.email });
      }
    }
  } catch (err) {
    await db.query('ROLLBACK');
    console.error(err); res.status(500).json({ error: err.message });
  } finally { db.release(); }
});

/* POST /api/reservations/:id/rappel — envoie le rappel J-7 manuellement */
router.post('/:id/rappel', requireAuth, async (req, res) => {
  const db = await pool.connect();
  try {
    const r = await getReservationById(db, req.params.id);
    if (!r) return res.status(404).json({ error: 'Introuvable' });
    await mailer.sendRappelJ7(r);
    await pool.query(`UPDATE reservations SET rappel_envoye=TRUE WHERE id=$1`, [req.params.id]);
    log(req.headers['x-cj-acteur']||'système', 'email:rappel_j7_envoye', req.params.id, { to: r.client?.email });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally { db.release(); }
});

/* PATCH /api/reservations/:id/rabais */
router.patch('/:id/rabais', requireAuth, async (req, res) => {
  const { id } = req.params;
  const pct = parseFloat(req.body.rabais_pct);
  if (isNaN(pct) || pct < 0 || pct >= 100)
    return res.status(400).json({ error: 'Valeur invalide (0-99.5)' });
  try {
    const result = await pool.query(`UPDATE reservations SET rabais_pct=$1 WHERE id=$2 RETURNING id`, [pct, id]);
    if (!result.rowCount) return res.status(404).json({ error: 'Reservation introuvable' });
    log(req.headers['x-cj-acteur'], 'reservation:updated', id, { rabais_pct: pct });
    res.json({ ok: true, rabais_pct: pct });
  } catch (err) {
    console.error(err); res.status(500).json({ error: err.message });
  }
});

/* DELETE /api/reservations/:id */
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    await pool.query(`UPDATE reservations SET statut='annulee' WHERE id=$1`, [req.params.id]);
    res.json({ ok: true });
    log(req.headers['x-cj-acteur'], 'reservation:cancelled', req.params.id, {});
  } catch (err) {
    console.error(err); res.status(500).json({ error: err.message });
  }
});

module.exports = router;

