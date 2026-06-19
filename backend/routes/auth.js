'use strict';

const express     = require('express');
const router      = express.Router();
const pool        = require('../db');
const crypto      = require('crypto');
const { sign }    = require('../jwt');
const requireAuth = require('../middleware/auth');

/* ── Hachage PBKDF2 (résistant aux attaques par dictionnaire) ── */
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 100_000, 32, 'sha256').toString('hex');
  return `pbkdf2:100000:${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored) return false;
  const parts = stored.split(':');
  if (parts.length === 4 && parts[0] === 'pbkdf2') {
    const [, iterStr, salt, hash] = parts;
    const h = crypto.pbkdf2Sync(password, salt, parseInt(iterStr, 10), 32, 'sha256').toString('hex');
    // Comparaison en temps constant pour éviter les timing attacks
    return crypto.timingSafeEqual(Buffer.from(h, 'hex'), Buffer.from(hash, 'hex'));
  }
  // Fallback legacy SHA-256 (migration clients_users existants)
  const legacySalt = process.env.PWD_SALT || 'cj-ccij-salt-2026';
  const legacy = crypto.createHash('sha256').update(password + legacySalt).digest('hex');
  return legacy === stored;
}

/* ── Helper ── */
function isAdmin(req) {
  return req.user.role === 'admin' ||
    (Array.isArray(req.user.roles) && req.user.roles.includes('admin'));
}

/* POST /api/auth/login — connexion unifiée staff + clients */
router.post('/login', async (req, res) => {
  const { login: loginVal, password } = req.body;
  if (!loginVal?.trim() || !password)
    return res.status(400).json({ error: 'Identifiant et mot de passe requis.' });
  try {
    // 1. Vérifier dans admin_users (staff interne)
    const { rows: staff } = await pool.query(
      'SELECT id, login, roles, password_hash FROM admin_users WHERE login = $1 AND actif = TRUE',
      [loginVal.trim()]
    );
    if (staff.length) {
      if (!verifyPassword(password, staff[0].password_hash))
        return res.status(401).json({ error: 'Identifiants incorrects.' });
      const roles = staff[0].roles || [];
      const primaryRole = roles[0] || 'admin';
      const token = sign({ sub: staff[0].login, role: primaryRole, roles, type: 'staff' });
      // Retourner aussi un user synthétique pour permettre les réservations
      const user = { id: staff[0].id, email: `${staff[0].login}@cj.ch`, prenom: staff[0].login, nom: '', societe: 'CJ', tel: '', adresse: '' };
      return res.json({ ok: true, token, role: primaryRole, roles, user });
    }

    // 2. Vérifier dans clients_users (comptes clients email/mot de passe)
    const { rows: clients } = await pool.query(
      `SELECT id, email, prenom, nom, societe, tel, adresse, password_hash
       FROM clients_users WHERE email = $1`,
      [loginVal.toLowerCase().trim()]
    );
    if (clients.length) {
      if (!verifyPassword(password, clients[0].password_hash))
        return res.status(401).json({ error: 'Identifiants incorrects.' });
      const { password_hash: _ph, ...user } = clients[0];
      const token = sign({ sub: user.email, role: 'client', roles: ['client'], type: 'client', id: user.id });
      return res.json({ ok: true, token, role: 'client', roles: ['client'], user });
    }

    return res.status(401).json({ error: 'Identifiants incorrects.' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/* POST /api/auth/register — inscription d'un nouveau compte client */
router.post('/register', async (req, res) => {
  const { email, password, prenom, nom, societe, tel, adresse } = req.body;
  if (!email?.trim() || !password || !prenom?.trim() || !nom?.trim())
    return res.status(400).json({ error: 'Prénom, nom, email et mot de passe sont obligatoires.' });
  if (password.length < 8)
    return res.status(400).json({ error: 'Mot de passe trop court (minimum 8 caractères).' });
  try {
    const ex = await pool.query(
      'SELECT id FROM clients_users WHERE email = $1',
      [email.toLowerCase().trim()]
    );
    if (ex.rows.length)
      return res.status(409).json({ error: 'Un compte existe déjà avec cet email.' });
    const { rows } = await pool.query(
      `INSERT INTO clients_users (email, password_hash, prenom, nom, societe, tel, adresse)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING id, email, prenom, nom, societe, tel, adresse`,
      [email.toLowerCase().trim(), hashPassword(password),
       prenom.trim(), nom.trim(), societe || '', tel || '', adresse || '']
    );
    const token = sign({ sub: rows[0].email, role: 'client', type: 'client', id: rows[0].id });
    res.json({ ok: true, user: rows[0], token, role: 'client' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/* ── Admin : gestion des utilisateurs staff ── */

const VALID_STAFF_ROLES = ['admin', 'nettoyage', 'prestataire'];

/* GET /api/auth/users — liste des comptes staff (admin seulement) */
router.get('/users', requireAuth, async (req, res) => {
  if (!isAdmin(req))
    return res.status(403).json({ error: 'Accès réservé à l\'administrateur.' });
  try {
    const { rows } = await pool.query(
      'SELECT id, login, roles, actif, cree_le FROM admin_users ORDER BY login'
    );
    res.json({ ok: true, users: rows });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/* GET /api/auth/clients — liste des comptes clients (admin seulement) */
router.get('/clients', requireAuth, async (req, res) => {
  if (!isAdmin(req))
    return res.status(403).json({ error: 'Accès réservé à l\'administrateur.' });
  try {
    const { rows } = await pool.query(
      'SELECT id, email, prenom, nom, societe, tel, actif, cree_le FROM clients_users ORDER BY cree_le DESC'
    );
    res.json({ ok: true, clients: rows });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/* POST /api/auth/clients — créer un compte client (admin seulement) */
router.post('/clients', requireAuth, async (req, res) => {
  if (!isAdmin(req))
    return res.status(403).json({ error: 'Accès réservé à l\'administrateur.' });
  const { email, password, prenom, nom, societe, tel } = req.body;
  if (!email?.trim() || !password)
    return res.status(400).json({ error: 'Email et mot de passe requis.' });
  if (password.length < 8)
    return res.status(400).json({ error: 'Mot de passe trop court (minimum 8 caractères).' });
  try {
    const ex = await pool.query('SELECT id FROM clients_users WHERE email = $1', [email.toLowerCase().trim()]);
    if (ex.rows.length) return res.status(409).json({ error: 'Un compte existe déjà avec cet email.' });
    const { rows } = await pool.query(
      `INSERT INTO clients_users (email, password_hash, prenom, nom, societe, tel)
       VALUES ($1,$2,$3,$4,$5,$6)
       RETURNING id, email, prenom, nom, societe, tel, actif, cree_le`,
      [email.toLowerCase().trim(), hashPassword(password),
       (prenom || '').trim(), (nom || '').trim(), (societe || '').trim(), (tel || '').trim()]
    );
    res.json({ ok: true, client: rows[0] });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/* PATCH /api/auth/clients/:id — modifier ou activer/désactiver un client (admin seulement) */
router.patch('/clients/:id', requireAuth, async (req, res) => {
  if (!isAdmin(req))
    return res.status(403).json({ error: 'Accès réservé à l\'administrateur.' });
  const id = parseInt(req.params.id, 10);
  if (!id) return res.status(400).json({ error: 'ID invalide.' });
  const { email, prenom, nom, societe, tel, actif } = req.body;
  try {
    const updates = [];
    const values = [];
    let i = 1;
    if (email !== undefined)  { updates.push(`email = $${i++}`);  values.push(email.toLowerCase().trim()); }
    if (prenom !== undefined) { updates.push(`prenom = $${i++}`); values.push((prenom || '').trim()); }
    if (nom !== undefined)    { updates.push(`nom = $${i++}`);    values.push((nom || '').trim()); }
    if (societe !== undefined){ updates.push(`societe = $${i++}`);values.push((societe || '').trim()); }
    if (tel !== undefined)    { updates.push(`tel = $${i++}`);    values.push((tel || '').trim()); }
    if (actif !== undefined)  { updates.push(`actif = $${i++}`);  values.push(actif); }
    if (!updates.length) return res.status(400).json({ error: 'Aucun champ à modifier.' });
    values.push(id);
    const { rowCount } = await pool.query(
      `UPDATE clients_users SET ${updates.join(', ')} WHERE id = $${i}`,
      values
    );
    if (!rowCount) return res.status(404).json({ error: 'Client introuvable.' });
    res.json({ ok: true });
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'Cet email est déjà utilisé.' });
    res.status(500).json({ error: e.message });
  }
});

/* PUT /api/auth/clients/:id/password — réinitialiser le mot de passe d'un client (admin seulement) */
router.put('/clients/:id/password', requireAuth, async (req, res) => {
  if (!isAdmin(req))
    return res.status(403).json({ error: 'Accès réservé à l\'administrateur.' });
  const id = parseInt(req.params.id, 10);
  if (!id) return res.status(400).json({ error: 'ID invalide.' });
  const { new_password } = req.body;
  if (!new_password || new_password.length < 8)
    return res.status(400).json({ error: 'Mot de passe trop court (minimum 8 caractères).' });
  try {
    const { rowCount } = await pool.query(
      'UPDATE clients_users SET password_hash = $1 WHERE id = $2',
      [hashPassword(new_password), id]
    );
    if (!rowCount) return res.status(404).json({ error: 'Client introuvable.' });
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/* DELETE /api/auth/clients/:id — supprimer un compte client (admin seulement) */
router.delete('/clients/:id', requireAuth, async (req, res) => {
  if (!isAdmin(req))
    return res.status(403).json({ error: 'Accès réservé à l\'administrateur.' });
  const id = parseInt(req.params.id, 10);
  if (!id) return res.status(400).json({ error: 'ID invalide.' });
  try {
    await pool.query('DELETE FROM clients_users WHERE id = $1', [id]);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/* POST /api/auth/users — créer un nouveau compte staff (admin seulement) */
router.post('/users', requireAuth, async (req, res) => {
  if (!isAdmin(req))
    return res.status(403).json({ error: 'Accès réservé à l\'administrateur.' });
  const { login: loginVal, roles, password } = req.body;
  if (!loginVal?.trim() || !roles || !password)
    return res.status(400).json({ error: 'Login, rôle(s) et mot de passe requis.' });
  const rolesArr = (Array.isArray(roles) ? roles : [roles]).filter(r => VALID_STAFF_ROLES.includes(r));
  if (!rolesArr.length)
    return res.status(400).json({ error: 'Rôle invalide. Valeurs acceptées : admin, nettoyage, prestataire.' });
  if (password.length < 8)
    return res.status(400).json({ error: 'Mot de passe trop court (minimum 8 caractères).' });
  try {
    const { rows } = await pool.query(
      'INSERT INTO admin_users (login, roles, password_hash) VALUES ($1,$2,$3) RETURNING id, login, roles, actif, cree_le',
      [loginVal.trim(), rolesArr, hashPassword(password)]
    );
    res.json({ ok: true, user: rows[0] });
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'Ce login existe déjà.' });
    res.status(500).json({ error: e.message });
  }
});

/* PUT /api/auth/users/:login/password — réinitialiser le mot de passe (admin seulement) */
router.put('/users/:login/password', requireAuth, async (req, res) => {
  if (!isAdmin(req))
    return res.status(403).json({ error: 'Accès réservé à l\'administrateur.' });
  const { new_password } = req.body;
  if (!new_password || new_password.length < 8)
    return res.status(400).json({ error: 'Mot de passe trop court (minimum 8 caractères).' });
  try {
    const { rowCount } = await pool.query(
      'UPDATE admin_users SET password_hash = $1 WHERE login = $2',
      [hashPassword(new_password), req.params.login]
    );
    if (!rowCount) return res.status(404).json({ error: 'Utilisateur introuvable.' });
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/* PATCH /api/auth/users/:login — activer/désactiver ou modifier les rôles (admin seulement) */
router.patch('/users/:login', requireAuth, async (req, res) => {
  if (!isAdmin(req))
    return res.status(403).json({ error: 'Accès réservé à l\'administrateur.' });
  if (req.params.login === req.user.sub && req.body.actif === false)
    return res.status(400).json({ error: 'Impossible de désactiver son propre compte.' });
  try {
    const { actif, roles } = req.body;
    if (roles !== undefined) {
      const rolesArr = (Array.isArray(roles) ? roles : [roles]).filter(r => VALID_STAFF_ROLES.includes(r));
      if (!rolesArr.length) return res.status(400).json({ error: 'Au moins un rôle valide requis.' });
      await pool.query('UPDATE admin_users SET roles = $1 WHERE login = $2', [rolesArr, req.params.login]);
    }
    if (actif !== undefined) {
      await pool.query('UPDATE admin_users SET actif = $1 WHERE login = $2', [actif, req.params.login]);
    }
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/* DELETE /api/auth/users/:login — supprimer un compte (admin seulement) */
router.delete('/users/:login', requireAuth, async (req, res) => {
  if (!isAdmin(req))
    return res.status(403).json({ error: 'Accès réservé à l\'administrateur.' });
  if (req.params.login === req.user.sub)
    return res.status(400).json({ error: 'Impossible de supprimer son propre compte.' });
  try {
    await pool.query('DELETE FROM admin_users WHERE login = $1', [req.params.login]);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/* POST /api/auth/change-password — modification du mot de passe (staff uniquement) */
router.post('/change-password', requireAuth, async (req, res) => {
  const { current_password, new_password } = req.body;
  if (!current_password || !new_password)
    return res.status(400).json({ error: 'Mot de passe actuel et nouveau requis.' });
  if (new_password.length < 8)
    return res.status(400).json({ error: 'Nouveau mot de passe trop court (minimum 8 caractères).' });
  if (req.user.type !== 'staff')
    return res.status(403).json({ error: 'Réservé aux comptes staff.' });
  try {
    const { rows } = await pool.query(
      'SELECT password_hash FROM admin_users WHERE login = $1',
      [req.user.sub]
    );
    if (!rows.length || !verifyPassword(current_password, rows[0].password_hash))
      return res.status(401).json({ error: 'Mot de passe actuel incorrect.' });
    await pool.query(
      'UPDATE admin_users SET password_hash = $1 WHERE login = $2',
      [hashPassword(new_password), req.user.sub]
    );
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
module.exports.hashPassword = hashPassword;
