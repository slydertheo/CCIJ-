const express = require('express');
const pool    = require('../db');
const router  = express.Router();
const { log } = require('../journal');
const requireAuth = require('../middleware/auth');

function fmt(row) {
  return {
    ...row,
    dernier:      row.dernier      ? row.dernier.toISOString().slice(0,10)      : null,
    indisp_debut: row.indisp_debut ? row.indisp_debut.toISOString().slice(0,10) : null,
    indisp_fin:   row.indisp_fin   ? row.indisp_fin.toISOString().slice(0,10)   : null,
    disponibilite: row.actif ? 'disponible' : 'indisponible',
  };
}

/* GET /api/prestataires */
router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT id, nom, type, email_contact AS email, tel,
             dernier_contact AS dernier, actif, notes,
             indisp_debut, indisp_fin
      FROM prestataires ORDER BY nom
    `);
    res.json(rows.map(fmt));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

/* POST /api/prestataires */
router.post('/', requireAuth, async (req, res) => {
  try {
    const { id, nom, type, email, tel, dernier, actif, disponibilite, notes, indisp_debut, indisp_fin } = req.body;
    const isActif = disponibilite ? disponibilite === 'disponible' : actif !== false;
    const { rows } = await pool.query(`
      INSERT INTO prestataires
        (id, nom, type, email_contact, tel, dernier_contact, actif, notes, indisp_debut, indisp_fin)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
      RETURNING id, nom, type, email_contact AS email, tel,
                dernier_contact AS dernier, actif, notes, indisp_debut, indisp_fin
    `, [id, nom, type||'autre', email||null, tel||null,
        dernier||null, isActif, notes||null,
        indisp_debut||null, indisp_fin||null]);
    log(req.headers['x-cj-acteur']||'systeme', 'prestataire:created', null, { id: rows[0].id, nom: rows[0].nom });
    res.status(201).json(fmt(rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

/* PUT /api/prestataires/:id */
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const { nom, type, email, tel, dernier, actif, disponibilite, notes, indisp_debut, indisp_fin } = req.body;
    const isActif = disponibilite ? disponibilite === 'disponible' : actif !== false;
    const { rows } = await pool.query(`
      UPDATE prestataires SET
        nom=$1, type=$2, email_contact=$3, tel=$4,
        dernier_contact=$5, actif=$6, notes=$7,
        indisp_debut=$8, indisp_fin=$9
      WHERE id=$10
      RETURNING id, nom, type, email_contact AS email, tel,
                dernier_contact AS dernier, actif, notes, indisp_debut, indisp_fin
    `, [nom, type||'autre', email||null, tel||null,
        dernier||null, isActif, notes||null,
        indisp_debut||null, indisp_fin||null,
        req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Not found' });
    log(req.headers['x-cj-acteur']||'systeme', 'prestataire:updated', null, { id: req.params.id, nom: rows[0].nom });
    res.json(fmt(rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

/* DELETE /api/prestataires/:id */
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `DELETE FROM prestataires WHERE id=$1 RETURNING id, nom`, [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Not found' });
    log(req.headers['x-cj-acteur']||'systeme', 'prestataire:deleted', null, { id: rows[0].id, nom: rows[0].nom });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;