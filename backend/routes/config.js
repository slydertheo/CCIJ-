const express     = require('express');
const pool        = require('../db');
const router      = express.Router();
const { log }     = require('../journal');
const requireAuth = require('../middleware/auth');

/* GET /api/config */
router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query(`SELECT cle, valeur FROM config`);
    const cfg = {};
    rows.forEach(r => {
      let v = r.valeur;
      if (typeof v === 'string' && (v.startsWith('[') || v.startsWith('{'))) {
        try { v = JSON.parse(v); } catch {}
      }
      cfg[r.cle] = v;
    });
    if (cfg.delai_paiement) cfg.delai_paiement = parseInt(cfg.delai_paiement);
    res.json(cfg);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

/* PUT /api/config */
router.put('/', requireAuth, async (req, res) => {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    for (const [cle, valeur] of Object.entries(req.body)) {
      const valStr = (typeof valeur === 'object' && valeur !== null) ? JSON.stringify(valeur) : String(valeur);
      await db.query(`
        INSERT INTO config (cle, valeur) VALUES ($1,$2)
        ON CONFLICT (cle) DO UPDATE SET valeur=EXCLUDED.valeur
      `, [cle, valStr]);
    }
    await db.query('COMMIT');
    log(req.headers['x-cj-acteur'] || 'système', 'config:updated', null, req.body);
    res.json({ ok: true });
  } catch (err) {
    await db.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: err.message });
  } finally {
    db.release();
  }
});

/* GET /api/tarifs */
router.get('/tarifs', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT categorie, cle, libelle, prix_chf AS prix, par_personne FROM tarifs WHERE actif=true ORDER BY categorie, id`
    );
    // Retourner sous la même forme que TARIFS dans data.js
    const tarifs = {};
    rows.forEach(r => {
      if (!tarifs[r.categorie]) tarifs[r.categorie] = {};
      tarifs[r.categorie][r.cle] = parseFloat(r.prix);
    });
    res.json(tarifs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
