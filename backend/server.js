'use strict';

const express = require('express');
const cors    = require('cors');
const pool    = require('./db');

const app = express();
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));
app.use(cors({ origin: '*' }));

/* ── Routes ── */
// Routes publiques (pas de JWT requis)
app.use('/api/auth',          require('./routes/auth'));
app.use('/api/reservations',  require('./routes/reservations'));  // GET public, écritures protégées dans le routeur
app.use('/api/config',        require('./routes/config'));        // GET public, PUT protégé dans le routeur
app.use('/api/profils',       require('./routes/profils'));        // GET public, mutations protégées dans le routeur

// Routes entièrement protégées
const requireAuth = require('./middleware/auth');
app.use('/api/clients',       requireAuth, require('./routes/clients'));
app.use('/api/prestataires',  requireAuth, require('./routes/prestataires'));
app.use('/api/threads',       requireAuth, require('./routes/threads'));
app.use('/api/ai',            requireAuth, require('./routes/ai'));
app.use('/api/journal',       requireAuth, require('./routes/journal'));

/* ── Health check ── */
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    const { rows } = await pool.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name
    `);
    const tables = rows.map(r => r.table_name);
    const required = ['reservations','config','journal_actions','threads','messages','notifications'];
    const missing  = required.filter(t => !tables.includes(t));
    res.json({ status: 'ok', db: 'connected', tables, missing });
  } catch (err) {
    res.status(503).json({ status: 'error', db: 'disconnected', error: err.message });
  }
});

/* ── Initialisation séquencée : schéma → migrations → seed ── */

/** Découpe un fichier SQL en statements individuels (gère les blocs $$ ) */
function splitSQL(sql) {
  const stmts = [];
  let current = '';
  let inDollar = false;
  let dollarTag = '';
  let i = 0;
  while (i < sql.length) {
    /* Début ou fin d'un bloc dollar-quote $tag$ */
    if (sql[i] === '$') {
      const rest  = sql.slice(i);
      const match = rest.match(/^\$([A-Za-z_0-9]*)\$/);
      if (match) {
        const tag = match[0];
        if (!inDollar) { inDollar = true;  dollarTag = tag; }
        else if (tag === dollarTag) { inDollar = false; dollarTag = ''; }
        current += tag;
        i += tag.length;
        continue;
      }
    }
    /* Séparateur de statement — uniquement hors bloc $$ */
    if (!inDollar && sql[i] === ';') {
      const stmt = current.trim();
      if (stmt) stmts.push(stmt);
      current = '';
      i++;
      continue;
    }
    current += sql[i++];
  }
  const last = current.trim();
  if (last) stmts.push(last);
  return stmts;
}

async function initDB() {
  const fs   = require('fs');
  const path = require('path');

  /* 1. Table config */
  await pool.query(`
    CREATE TABLE IF NOT EXISTS config (
      cle         VARCHAR(50) PRIMARY KEY,
      valeur      TEXT        NOT NULL,
      description VARCHAR(200)
    )
  `);

  /* 2. Schéma complet si reservations absente */
  const { rows } = await pool.query(`SELECT to_regclass('public.reservations') AS t`);
  if (!rows[0].t) {
    console.log('Schéma DB absent – application de schema.sql…');
    const schemaSQL = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    const stmts = splitSQL(schemaSQL);
    console.log(`Exécution de ${stmts.length} statements schema…`);
    for (const stmt of stmts) {
      await pool.query(stmt);
    }
    console.log('Schéma initialisé avec succès.');
  }

  /* 3. Migrations ALTER/CREATE IF NOT EXISTS (après que reservations existe) */
  await pool.query(`
    ALTER TABLE prestataires
    ADD COLUMN IF NOT EXISTS indisp_debut DATE,
    ADD COLUMN IF NOT EXISTS indisp_fin   DATE
  `).catch(err => console.warn('Migration indisp:', err.message));

  await pool.query(`
    CREATE TABLE IF NOT EXISTS clients_users (
      id             SERIAL PRIMARY KEY,
      email          TEXT UNIQUE NOT NULL,
      password_hash  TEXT NOT NULL,
      prenom         TEXT DEFAULT '',
      nom            TEXT DEFAULT '',
      societe        TEXT DEFAULT '',
      tel            TEXT DEFAULT '',
      adresse        TEXT DEFAULT '',
      cree_le        TIMESTAMPTZ DEFAULT now()
    )
  `).catch(err => console.warn('Migration clients_users:', err.message));

  await pool.query(`
    CREATE TABLE IF NOT EXISTS journal_actions (
      id             SERIAL        PRIMARY KEY,
      acteur         VARCHAR(50)   NOT NULL DEFAULT 'système',
      action         VARCHAR(100)  NOT NULL,
      reservation_id VARCHAR(20)   REFERENCES reservations(id) ON DELETE SET NULL,
      detail         JSONB,
      cree_le        TIMESTAMPTZ   NOT NULL DEFAULT NOW()
    )
  `).catch(err => console.warn('Migration journal_actions:', err.message));

  /* Enum types – node-postgres ne supporte pas multi-statements, un query par type */
  await pool.query(`
    DO $$ BEGIN
      CREATE TYPE role_message AS ENUM ('admin','client','agent','prestataire');
    EXCEPTION WHEN duplicate_object THEN NULL; END $$
  `).catch(err => console.warn('Migration role_message:', err.message));

  await pool.query(`
    DO $$ BEGIN
      CREATE TYPE type_message AS ENUM ('message','system');
    EXCEPTION WHEN duplicate_object THEN NULL; END $$
  `).catch(err => console.warn('Migration type_message:', err.message));

  await pool.query(`
    CREATE TABLE IF NOT EXISTS threads (
      id               UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
      reservation_id   VARCHAR(20)  REFERENCES reservations(id) ON DELETE SET NULL,
      prestataire_id   VARCHAR(10)  REFERENCES prestataires(id) ON DELETE SET NULL,
      sujet            VARCHAR(255) NOT NULL,
      est_direct_prest BOOLEAN      NOT NULL DEFAULT FALSE,
      cree_le          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
    )
  `).catch(err => console.warn('Migration threads:', err.message));

  await pool.query(`
    CREATE TABLE IF NOT EXISTS messages (
      id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
      thread_id    UUID         NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
      auteur_role  role_message NOT NULL,
      auteur_nom   VARCHAR(100) NOT NULL,
      contenu      TEXT         NOT NULL,
      type         type_message NOT NULL DEFAULT 'message',
      cree_le      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
    )
  `).catch(err => console.warn('Migration messages:', err.message));

  await pool.query(`
    CREATE TABLE IF NOT EXISTS notifications (
      id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
      message_id   UUID         NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
      thread_id    UUID         NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
      destinataire role_message NOT NULL,
      lu           BOOLEAN      NOT NULL DEFAULT FALSE,
      lu_le        TIMESTAMPTZ,
      cree_le      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
    )
  `).catch(err => console.warn('Migration notifications:', err.message));

  /* Migration admin_users (comptes staff internes) */
  await pool.query(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id            SERIAL       PRIMARY KEY,
      login         VARCHAR(50)  UNIQUE NOT NULL,
      roles         TEXT[]       NOT NULL DEFAULT '{}',
      password_hash VARCHAR(250) NOT NULL,
      actif         BOOLEAN      NOT NULL DEFAULT TRUE,
      cree_le       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
    )
  `).catch(err => console.warn('Migration admin_users:', err.message));

  /* Migration role VARCHAR→roles TEXT[] pour les tables existantes */
  await pool.query(`
    DO $$
    BEGIN
      IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='admin_users' AND column_name='role'
      ) THEN
        ALTER TABLE admin_users ALTER COLUMN role TYPE TEXT[] USING ARRAY[role];
        ALTER TABLE admin_users RENAME COLUMN role TO roles;
      END IF;
    END $$
  `).catch(err => console.warn('Migration admin_users role→roles:', err.message));

  /* Seed admin_users depuis les variables d'environnement si la table est vide */
  const crypto = require('crypto');
  const pbkdf2Hash = (password) => {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.pbkdf2Sync(password, salt, 100_000, 32, 'sha256').toString('hex');
    return `pbkdf2:100000:${salt}:${hash}`;
  };
  const { rows: adminCount } = await pool.query('SELECT COUNT(*)::int AS n FROM admin_users');
  if (adminCount[0].n === 0) {
    const staffUsers = [
      { login: 'admin',       roles: ['admin'],       envKey: 'ADMIN_PASSWORD',       defaultPwd: 'cj-admin-2026!'  },
      { login: 'nettoyage',   roles: ['nettoyage'],   envKey: 'NETTOYAGE_PASSWORD',   defaultPwd: 'cj-nettoyage-2026!' },
      { login: 'prestataire', roles: ['prestataire'], envKey: 'PRESTATAIRE_PASSWORD', defaultPwd: 'cj-presta-2026!' },
    ];
    for (const u of staffUsers) {
      const pwd = process.env[u.envKey] || u.defaultPwd;
      await pool.query(
        'INSERT INTO admin_users (login, roles, password_hash) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING',
        [u.login, u.roles, pbkdf2Hash(pwd)]
      );
      if (!process.env[u.envKey]) {
        console.warn(`⚠️  SECURITE: Mot de passe par défaut utilisé pour "${u.login}". Définir ${u.envKey} en variable d'environnement !`);
      }
    }
    console.log('Comptes staff créés dans admin_users.');
  }

  /* 4. Seed si reservations vide */
  const { rows: countRows } = await pool.query(`SELECT COUNT(*)::int AS n FROM reservations`);
  if (countRows[0].n === 0) {
    const seedPath = path.join(__dirname, 'seed.sql');
    if (fs.existsSync(seedPath)) {
      console.log('DB vide – application de seed.sql…');
        const seedStmts = splitSQL(fs.readFileSync(seedPath, 'utf8'));
        for (const stmt of seedStmts) {
          await pool.query(stmt);
        }
      console.log('Seed appliqué avec succès.');
    }
  }

  /* Migration: nouveaux statuts réservation (en_cours, cloturee, relance, litige) */
  await pool.query(`
    DO $$ BEGIN
      ALTER TYPE statut_reservation ADD VALUE IF NOT EXISTS 'en_cours';
    EXCEPTION WHEN others THEN NULL; END $$
  `).catch(() => {});
  await pool.query(`
    DO $$ BEGIN
      ALTER TYPE statut_reservation ADD VALUE IF NOT EXISTS 'cloturee';
    EXCEPTION WHEN others THEN NULL; END $$
  `).catch(() => {});
  await pool.query(`
    DO $$ BEGIN
      ALTER TYPE statut_reservation ADD VALUE IF NOT EXISTS 'relance';
    EXCEPTION WHEN others THEN NULL; END $$
  `).catch(() => {});
  await pool.query(`
    DO $$ BEGIN
      ALTER TYPE statut_reservation ADD VALUE IF NOT EXISTS 'litige';
    EXCEPTION WHEN others THEN NULL; END $$
  `).catch(() => {});
  await pool.query(`
    DO $$ BEGIN
      ALTER TYPE statut_reservation ADD VALUE IF NOT EXISTS 'a_facturer';
    EXCEPTION WHEN others THEN NULL; END $$
  `).catch(() => {});

  /* Migration: colonne societe_facturation sur reservations */
  await pool.query(`ALTER TABLE reservations ADD COLUMN IF NOT EXISTS societe_facturation VARCHAR(150)`).catch(() => {});

  /* 5. Types d'événement par défaut */
  const { rows: cfgRows } = await pool.query(`SELECT valeur FROM config WHERE cle='types_evenement'`);
  const defaultTypes = JSON.stringify(["Séance d'information","Conférence","Formation","Réunion d'équipe","Atelier","Autre"]);
  if (!cfgRows.length) {
    await pool.query(`INSERT INTO config (cle, valeur) VALUES ('types_evenement', $1) ON CONFLICT DO NOTHING`, [defaultTypes]);
  } else if (cfgRows[0].valeur && !cfgRows[0].valeur.startsWith('[')) {
    const arr = cfgRows[0].valeur.split(',').map((s) => s.trim()).filter(Boolean);
    await pool.query(`UPDATE config SET valeur=$1 WHERE cle='types_evenement'`, [JSON.stringify(arr.length ? arr : JSON.parse(defaultTypes))]);
  }

  console.log('Init DB terminée avec succès.');
}

/* Retry : postgres peut ne pas être prêt au premier démarrage */
(async () => {
  const MAX_RETRIES = 10;
  const DELAY_MS    = 3000;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      await initDB();
      return;
    } catch (err) {
      console.warn(`Init DB tentative ${attempt}/${MAX_RETRIES} échouée: ${err.message}`);
      if (attempt < MAX_RETRIES) {
        await new Promise(r => setTimeout(r, DELAY_MS));
      } else {
        console.error('Init DB abandonnée après', MAX_RETRIES, 'tentatives.');
      }
    }
  }
})();

/* ── Démarrage ── */
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`CJ API démarrée sur :${PORT}`));
