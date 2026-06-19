const express = require('express');
const pool    = require('../db');
const router  = express.Router();
const requireAuth = require('../middleware/auth');

/* GET /api/threads?reservationId=&prestId=&prestEventId= */
router.get('/', requireAuth, async (req, res) => {
  try {
    const { reservationId, prestId } = req.query;
    let q = `SELECT t.id, t.sujet, t.reservation_id, t.prestataire_id, t.est_direct_prest, t.cree_le FROM threads t WHERE 1=1`;
    const params = [];
    if (reservationId) { params.push(reservationId); q += ` AND t.reservation_id=$${params.length}`; }
    if (prestId)       { params.push(prestId);       q += ` AND t.prestataire_id=$${params.length}`; }
    q += ` ORDER BY t.cree_le DESC`;
    const { rows } = await pool.query(q, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

/* GET /api/threads/:id/messages */
router.get('/:id/messages', requireAuth, async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT id, auteur_role AS "authorRole", auteur_nom AS "authorName",
             contenu AS text, type, cree_le AS "createdAt"
      FROM messages WHERE thread_id=$1 ORDER BY cree_le
    `, [req.params.id]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

/* POST /api/threads  (créer ou récupérer) */
router.post('/', requireAuth, async (req, res) => {
  const db = await pool.connect();
  try {
    const { reservationId, prestId, sujet, estDirectPrest } = req.body;
    // Chercher un thread existant
    let q = `SELECT id FROM threads WHERE 1=1`;
    const params = [];
    if (reservationId) { params.push(reservationId); q += ` AND reservation_id=$${params.length}`; }
    if (prestId)       { params.push(prestId);       q += ` AND prestataire_id=$${params.length}`; }
    const { rows: existing } = await db.query(q, params);
    if (existing[0]) return res.json({ id: existing[0].id, created: false });

    const { rows } = await db.query(`
      INSERT INTO threads (reservation_id, prestataire_id, sujet, est_direct_prest)
      VALUES ($1,$2,$3,$4) RETURNING id
    `, [reservationId||null, prestId||null, sujet||'', estDirectPrest||false]);
    res.status(201).json({ id: rows[0].id, created: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  } finally {
    db.release();
  }
});

/* POST /api/threads/:id/messages */
router.post('/:id/messages', requireAuth, async (req, res) => {
  const db = await pool.connect();
  try {
    const { authorRole, authorName, text, type } = req.body;
    if (!text?.trim()) return res.status(400).json({ error: 'Texte obligatoire' });

    const { rows } = await db.query(`
      INSERT INTO messages (thread_id, auteur_role, auteur_nom, contenu, type)
      VALUES ($1,$2,$3,$4,$5)
      RETURNING id, auteur_role AS "authorRole", auteur_nom AS "authorName",
                contenu AS text, type, cree_le AS "createdAt"
    `, [req.params.id, authorRole, authorName||authorRole,
        text.trim(), type||'message']);

    const msg = rows[0];

    // Créer la notification pour le destinataire
    const dest = authorRole === 'admin' ? 'client' : 'admin';
    await db.query(`
      INSERT INTO notifications (message_id, thread_id, destinataire)
      VALUES ($1,$2,$3)
    `, [msg.id, req.params.id, dest]);

    res.status(201).json(msg);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  } finally {
    db.release();
  }
});

/* GET /api/threads/unread?role= */
router.get('/unread/count', requireAuth, async (req, res) => {
  try {
    const role = req.query.role || 'admin';
    const { rows } = await pool.query(
      `SELECT COUNT(*)::int AS count FROM notifications WHERE destinataire=$1 AND lu=false`,
      [role]
    );
    res.json({ count: rows[0].count });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

/* PUT /api/threads/:id/read?role= */
router.put('/:id/read', requireAuth, async (req, res) => {
  try {
    const role = req.query.role || 'admin';
    await pool.query(
      `UPDATE notifications SET lu=true, lu_le=NOW() WHERE thread_id=$1 AND destinataire=$2`,
      [req.params.id, role]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
