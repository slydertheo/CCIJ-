'use strict';

const express = require('express');
const pool    = require('../db');
const router  = express.Router();
const requireAuth = require('../middleware/auth');

/* GET /api/journal?limit=100&offset=0&action=&reservation_id= */
router.get('/', requireAuth, async (req, res) => {
  try {
    const limit        = Math.min(parseInt(req.query.limit  || '100', 10), 500);
    const offset       = parseInt(req.query.offset || '0', 10);
    const actionFilter = req.query.action        || null;
    const resaFilter   = req.query.reservation_id || null;

    const conditions = [];
    const params     = [];

    if (actionFilter) {
      params.push(actionFilter);
      conditions.push(`action = $${params.length}`);
    }
    if (resaFilter) {
      params.push(resaFilter);
      conditions.push(`reservation_id = $${params.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRes = await pool.query(
      `SELECT COUNT(*)::int AS total FROM journal_actions ${where}`,
      params
    );

    params.push(limit);
    params.push(offset);

    const { rows } = await pool.query(
      `SELECT id, acteur, action, reservation_id, detail, cree_le
       FROM journal_actions
       ${where}
       ORDER BY cree_le DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    res.json({ entries: rows, total: countRes.rows[0].total, limit, offset });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
