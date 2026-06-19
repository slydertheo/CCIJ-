const express = require('express');
const router = express.Router();
const db = require('../db');
const { verify } = require('../jwt');

function requireAdmin(req, res, next) {
  const auth = req.headers['authorization'] || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Non autorisé' });
  const payload = verify(token);
  if (!payload) return res.status(401).json({ error: 'Token invalide' });
  if (!['admin', 'staff'].includes(payload.role)) return res.status(403).json({ error: 'Accès refusé' });
  req.user = payload;
  next();
}

// GET /profils — public (pour booking)
router.get('/', async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT id, nom, description, remise_pct, tarif_location_demi, tarif_location_journee, tarif_location_soiree FROM profils_client WHERE actif = TRUE ORDER BY nom'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /profils/all — admin only (inclut inactifs)
router.get('/all', requireAdmin, async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM profils_client ORDER BY nom'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /profils — créer
router.post('/', requireAdmin, async (req, res) => {
  const { nom, description, remise_pct, tarif_location_demi, tarif_location_journee, tarif_location_soiree } = req.body;
  if (!nom) return res.status(400).json({ error: 'nom requis' });
  try {
    const { rows } = await db.query(
      `INSERT INTO profils_client (nom, description, remise_pct, tarif_location_demi, tarif_location_journee, tarif_location_soiree)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [nom, description || null, remise_pct || 0, tarif_location_demi || null, tarif_location_journee || null, tarif_location_soiree || null]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Ce nom de profil existe déjà' });
    res.status(500).json({ error: err.message });
  }
});

// PUT /profils/:id — modifier
router.put('/:id', requireAdmin, async (req, res) => {
  const { nom, description, remise_pct, tarif_location_demi, tarif_location_journee, tarif_location_soiree, actif } = req.body;
  try {
    const { rows } = await db.query(
      `UPDATE profils_client SET
        nom = COALESCE($1, nom),
        description = COALESCE($2, description),
        remise_pct = COALESCE($3, remise_pct),
        tarif_location_demi = $4,
        tarif_location_journee = $5,
        tarif_location_soiree = $6,
        actif = COALESCE($7, actif)
       WHERE id = $8 RETURNING *`,
      [nom, description, remise_pct, tarif_location_demi || null, tarif_location_journee || null, tarif_location_soiree || null, actif, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Profil non trouvé' });
    res.json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Ce nom de profil existe déjà' });
    res.status(500).json({ error: err.message });
  }
});

// DELETE /profils/:id — supprimer
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    await db.query('DELETE FROM profils_client WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
