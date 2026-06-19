'use strict';

const crypto = require('crypto');

const SECRET   = process.env.JWT_SECRET || 'cj-jwt-secret-2026-change-in-prod';
const EXPIRES  = 1 * 24 * 60 * 60; // 1 jour en secondes

function b64(s) {
  return Buffer.from(s).toString('base64url');
}

function sign(payload) {
  const header  = b64(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now     = Math.floor(Date.now() / 1000);
  const body    = b64(JSON.stringify({ ...payload, iat: now, exp: now + EXPIRES }));
  const sig     = crypto.createHmac('sha256', SECRET).update(header + '.' + body).digest('base64url');
  return `${header}.${body}.${sig}`;
}

function verify(token) {
  try {
    const parts = (token || '').split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const expected = crypto.createHmac('sha256', SECRET).update(header + '.' + body).digest('base64url');
    if (sig !== expected) return null;
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

module.exports = { sign, verify };
