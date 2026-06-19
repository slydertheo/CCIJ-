'use strict';

const { verify } = require('../jwt');

/**
 * Middleware qui vérifie le token JWT dans le header Authorization.
 * Routes exclues : /api/auth/* et /api/health (voir server.js)
 */
function requireAuth(req, res, next) {
  const header = req.headers['authorization'] || '';
  const token  = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Token manquant. Veuillez vous connecter.' });
  }

  const payload = verify(token);
  if (!payload) {
    return res.status(401).json({ error: 'Token invalide ou expiré. Veuillez vous reconnecter.' });
  }

  req.user = payload;
  next();
}

module.exports = requireAuth;
