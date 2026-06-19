const express = require('express');
const db = require('../db');
const router = express.Router();
const { log } = require('../journal');
const requireAuth = require('../middleware/auth');

/* GET /api/clients — Liste tous les clients avec leur rabais */
router.get('/', requireAuth, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT id, nom, prenom, societe, email, tel, type_client, rabais_pct
       FROM clients ORDER BY societe, nom`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

/* PATCH /api/clients/:id — Mettre à jour le rabais adhérent */
router.patch('/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const { rabais_pct } = req.body;

  if (rabais_pct == null) return res.status(400).json({ error: 'rabais_pct requis' });
  const pct = parseFloat(String(rabais_pct).replace(',', '.'));
  if (isNaN(pct) || pct < 0 || pct >= 100) {
    return res.status(400).json({ error: 'Valeur invalide (0–99)' });
  }

  try {
    const result = await db.query(
      `UPDATE clients SET rabais_pct=$1, mis_a_jour_le=NOW() WHERE id=$2 RETURNING id, nom, societe, rabais_pct`,
      [pct, id]
    );
    if (result.rowCount === 0) return res.status(404).json({ error: 'Client introuvable' });
    log(req.headers['x-cj-acteur'] || 'admin', 'client:rabais_updated', id, { rabais_pct: pct });
    res.json({ ok: true, ...result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
