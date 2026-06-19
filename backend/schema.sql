  -- ============================================================
--  CJ – Schéma base de données
--  PostgreSQL 15+
--  Encodage : UTF-8
-- ============================================================

-- ─────────────────────────────────────────────────────────────
--  EXTENSIONS
-- ─────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pgcrypto";   -- gen_random_uuid()

-- ─────────────────────────────────────────────────────────────
--  TYPES ENUM
-- ─────────────────────────────────────────────────────────────
CREATE TYPE statut_reservation AS ENUM (
  'en_attente',
  'confirmee',
  'facturee',
  'terminee',
  'annulee'
);

CREATE TYPE type_client AS ENUM (
  'interne',
  'externe'
);

CREATE TYPE disposition_salle AS ENUM (
  'u',
  'classe',
  'cinema',
  'cocktail',
  'theatre'
);

CREATE TYPE type_creneau AS ENUM (
  'matin',
  'aprem',
  'soiree'
);

CREATE TYPE type_prestataire AS ENUM (
  'traiteur',
  'animation',
  'technique',
  'securite',
  'autre'
);

CREATE TYPE role_message AS ENUM (
  'admin',
  'client',
  'agent',
  'prestataire'
);

CREATE TYPE type_message AS ENUM (
  'message',
  'system'
);

-- ─────────────────────────────────────────────────────────────
--  TABLE : clients
-- ─────────────────────────────────────────────────────────────
CREATE TABLE clients (
  id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  nom           VARCHAR(100)  NOT NULL,
  prenom        VARCHAR(100)  NOT NULL,
  societe       VARCHAR(150),
  email         VARCHAR(254)  NOT NULL UNIQUE,
  email_contact VARCHAR(254),
  tel           VARCHAR(30),
  adresse       TEXT,
  rabais_pct    NUMERIC(5,2)  NOT NULL DEFAULT 0 CHECK (rabais_pct >= 0 AND rabais_pct < 100),
  type_client   type_client   NOT NULL DEFAULT 'externe',
  notes         TEXT,
  cree_le       TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  mis_a_jour_le TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE clients IS 'Clients internes (CJ) et externes ayant effectué ou pouvant effectuer une réservation.';

-- ─────────────────────────────────────────────────────────────
--  TABLE : salles
-- ─────────────────────────────────────────────────────────────
CREATE TABLE salles (
  id            SERIAL        PRIMARY KEY,
  nom           VARCHAR(100)  NOT NULL,
  capacite_max  SMALLINT      NOT NULL,
  actif         BOOLEAN       NOT NULL DEFAULT TRUE
);

INSERT INTO salles (nom, capacite_max) VALUES ('Salle de conférence CJ', 80);

-- ─────────────────────────────────────────────────────────────
--  TABLE : reservations
-- ─────────────────────────────────────────────────────────────
CREATE TABLE reservations (
  id                VARCHAR(20)         PRIMARY KEY,  -- ex: RES-2026-001
  salle_id          INTEGER             NOT NULL REFERENCES salles(id),
  client_id         UUID                NOT NULL REFERENCES clients(id),
  statut            statut_reservation  NOT NULL DEFAULT 'en_attente',
  date_evenement    DATE                NOT NULL,
  participants      SMALLINT            NOT NULL CHECK (participants > 0),
  disposition       disposition_salle   NOT NULL DEFAULT 'u',
  notes             TEXT,
  adresse_facturation TEXT,
  type_evenement    VARCHAR(100),
  rabais_pct        NUMERIC(5,2)  NOT NULL DEFAULT 0 CHECK (rabais_pct >= 0 AND rabais_pct < 100),
  facture_num       VARCHAR(20),        -- ex: FAC-2026-047, NULL si non facturé
  rappel_envoye     BOOLEAN             NOT NULL DEFAULT FALSE,
  avis_envoye       BOOLEAN             NOT NULL DEFAULT FALSE,
  montant_ht        NUMERIC(10, 2),     -- calculé et stocké à la confirmation
  montant_tva       NUMERIC(10, 2),
  montant_ttc       NUMERIC(10, 2),
  cree_le           TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
  mis_a_jour_le     TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE reservations IS 'Réservations de la salle de conférence CJ.';
COMMENT ON COLUMN reservations.id IS 'Identifiant lisible généré côté applicatif (format RES-YYYY-NNN).';
COMMENT ON COLUMN reservations.facture_num IS 'Numéro de facture émise. NULL = pas encore facturé. Présence = réservation verrouillée.';
-- ─────────────────────────────────────────────────────────────
--  TABLE : reservation_creneaux  (relation N-N)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE reservation_creneaux (
  reservation_id  VARCHAR(20)   NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
  creneau         type_creneau  NOT NULL,
  PRIMARY KEY (reservation_id, creneau)
);

COMMENT ON TABLE reservation_creneaux IS 'Créneaux horaires choisis pour chaque réservation (matin, après-midi, soirée).';

-- ─────────────────────────────────────────────────────────────
--  TABLE : reservation_catering  (options de restauration)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE reservation_catering (
  id              SERIAL        PRIMARY KEY,
  reservation_id  VARCHAR(20)   NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
  option          VARCHAR(50)   NOT NULL,  -- clé issue de TARIFS.catering
  quantite        SMALLINT      NOT NULL DEFAULT 1,
  prix_unitaire   NUMERIC(8, 2) NOT NULL,  -- snapshot du tarif au moment de la résa
  CHECK (quantite > 0)
);

COMMENT ON TABLE reservation_catering IS 'Options de restauration sélectionnées par réservation avec snapshot du tarif.';

-- ─────────────────────────────────────────────────────────────
--  TABLE : reservation_supplements
-- ─────────────────────────────────────────────────────────────
CREATE TABLE reservation_supplements (
  id              SERIAL        PRIMARY KEY,
  reservation_id  VARCHAR(20)   NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
  option          VARCHAR(50)   NOT NULL,  -- clé issue de TARIFS.supplements
  prix_unitaire   NUMERIC(8, 2) NOT NULL,  -- snapshot du tarif
  CHECK (prix_unitaire >= 0)
);

COMMENT ON TABLE reservation_supplements IS 'Suppléments matériels sélectionnés par réservation (vidéo, paperboard, Wi-Fi…).';

-- ─────────────────────────────────────────────────────────────
--  TABLE : prestataires
-- ─────────────────────────────────────────────────────────────
CREATE TABLE prestataires (
  id              VARCHAR(10)       PRIMARY KEY,  -- ex: p1, p2
  nom             VARCHAR(150)      NOT NULL,
  type            type_prestataire  NOT NULL DEFAULT 'autre',
  email_contact   VARCHAR(254),
  tel             VARCHAR(30),
  dernier_contact DATE,
  actif           BOOLEAN           NOT NULL DEFAULT TRUE,
  notes           TEXT,
  cree_le         TIMESTAMPTZ       NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE prestataires IS 'Prestataires locaux (traiteurs, animateurs, techniciens…) pouvant être associés à des événements.';

-- ─────────────────────────────────────────────────────────────
--  TABLE : reservation_prestataires  (groupe d'un événement)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE reservation_prestataires (
  reservation_id  VARCHAR(20)   NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
  prestataire_id  VARCHAR(10)   NOT NULL REFERENCES prestataires(id) ON DELETE CASCADE,
  ajoute_le       TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  PRIMARY KEY (reservation_id, prestataire_id)
);

COMMENT ON TABLE reservation_prestataires IS 'Prestataires inclus dans le groupe de communication d''un événement.';

-- ─────────────────────────────────────────────────────────────
--  TABLE : threads  (conversations)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE threads (
  id              UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_id  VARCHAR(20)   REFERENCES reservations(id) ON DELETE SET NULL,
  prestataire_id  VARCHAR(10)   REFERENCES prestataires(id) ON DELETE SET NULL,
  sujet           VARCHAR(255)  NOT NULL,
  est_direct_prest BOOLEAN      NOT NULL DEFAULT FALSE,  -- TRUE = canal CJ ↔ Prestataire
  cree_le         TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  CONSTRAINT thread_contexte CHECK (
    (reservation_id IS NOT NULL AND prestataire_id IS NULL) OR
    (prestataire_id IS NOT NULL AND est_direct_prest = TRUE) OR
    (reservation_id IS NOT NULL AND prestataire_id IS NOT NULL)
  )
);

COMMENT ON TABLE threads IS 'Fils de conversation : soit lié à une réservation (client+CJ), soit canal direct CJ↔prestataire.';
COMMENT ON COLUMN threads.est_direct_prest IS 'TRUE = canal direct entre CJ et un prestataire (sans réservation associée).';

-- ─────────────────────────────────────────────────────────────
--  TABLE : messages
-- ─────────────────────────────────────────────────────────────
CREATE TABLE messages (
  id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id     UUID          NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
  auteur_role   role_message  NOT NULL,
  auteur_nom    VARCHAR(100)  NOT NULL,
  contenu       TEXT          NOT NULL CHECK (LENGTH(TRIM(contenu)) > 0),
  type          type_message  NOT NULL DEFAULT 'message',
  cree_le       TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE messages IS 'Messages échangés dans un fil de conversation.';

-- ─────────────────────────────────────────────────────────────
--  TABLE : notifications
-- ─────────────────────────────────────────────────────────────
CREATE TABLE notifications (
  id              UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id      UUID          NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  thread_id       UUID          NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
  destinataire    role_message  NOT NULL,  -- rôle qui doit voir la notif
  lu              BOOLEAN       NOT NULL DEFAULT FALSE,
  lu_le           TIMESTAMPTZ,
  cree_le         TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE notifications IS 'Notifications de nouveaux messages, par rôle destinataire.';

-- ─────────────────────────────────────────────────────────────
--  TABLE : factures
-- ─────────────────────────────────────────────────────────────
CREATE TABLE factures (
  numero          VARCHAR(20)   PRIMARY KEY,  -- ex: FAC-2026-047
  reservation_id  VARCHAR(20)   NOT NULL UNIQUE REFERENCES reservations(id),
  montant_ht      NUMERIC(10,2) NOT NULL,
  taux_tva        NUMERIC(5,4)  NOT NULL DEFAULT 0.081,  -- 8.1% TVA Suisse
  montant_tva     NUMERIC(10,2) NOT NULL,
  montant_ttc     NUMERIC(10,2) NOT NULL,
  emise_le        DATE          NOT NULL DEFAULT CURRENT_DATE,
  echeance_le     DATE          NOT NULL,                -- emise_le + delai_paiement jours
  payee_le        DATE,
  statut          VARCHAR(20)   NOT NULL DEFAULT 'emise' CHECK (statut IN ('emise','payee','annulee')),
  notes           TEXT
);

COMMENT ON TABLE factures IS 'Factures émises pour les réservations. Une réservation → au plus une facture.';

-- ─────────────────────────────────────────────────────────────
--  TABLE : tarifs  (référentiel des prix, modifiable en admin)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE tarifs (
  id            SERIAL        PRIMARY KEY,
  categorie     VARCHAR(30)   NOT NULL,  -- 'location', 'disposition', 'catering', 'supplement'
  cle           VARCHAR(50)   NOT NULL,  -- ex: 'demi_journee', 'cafe_accueil', 'materiel_video'
  libelle       VARCHAR(150)  NOT NULL,
  prix_chf      NUMERIC(8,2)  NOT NULL,
  par_personne  BOOLEAN       NOT NULL DEFAULT FALSE,  -- TRUE si multiplié par nb participants
  actif         BOOLEAN       NOT NULL DEFAULT TRUE,
  UNIQUE (categorie, cle)
);

COMMENT ON TABLE tarifs IS 'Grille tarifaire centralisée. Correspond à TARIFS dans data.js.';

-- Données initiales : grille tarifaire
INSERT INTO tarifs (categorie, cle, libelle, prix_chf, par_personne) VALUES
  -- Location salle
  ('location',    'demi_journee',       'Location salle – Demi-journée',          250.00, FALSE),
  ('location',    'journee',            'Location salle – Journée complète',       350.00, FALSE),
  ('location',    'soiree',             'Location salle – Soirée',                 200.00, FALSE),
  -- Disposition
  ('disposition', 'u',                  'Disposition U (inclus)',                    0.00, FALSE),
  ('disposition', 'classe',             'Disposition Classe (inclus)',               0.00, FALSE),
  ('disposition', 'cinema',             'Supplément Cinéma',                        40.00, FALSE),
  ('disposition', 'cocktail',           'Supplément Cocktail',                      60.00, FALSE),
  ('disposition', 'theatre',            'Supplément Théâtre',                       40.00, FALSE),
  -- Catering (par personne)
  ('catering',    'cafe_accueil',       'Café d''accueil',                            5.00, TRUE),
  ('catering',    'pause_cafe',         'Pause café',                                8.00, TRUE),
  ('catering',    'petit_dejeuner',     'Petit-déjeuner',                           15.00, TRUE),
  ('catering',    'dejeuner_buffet',    'Déjeuner buffet',                          38.00, TRUE),
  ('catering',    'cocktail_dinatoire', 'Cocktail dînatoire',                       30.00, TRUE),
  ('catering',    'aperitif',           'Apéritif',                                 20.00, TRUE),
  -- Suppléments (forfait)
  ('supplement',  'materiel_video',     'Matériel vidéo / Projecteur',             80.00, FALSE),
  ('supplement',  'paperboard',         'Paperboard / Tableau blanc',              25.00, FALSE),
  ('supplement',  'wifi_dedie',         'Wi-Fi dédié',                             40.00, FALSE),
  ('supplement',  'visio_conference',   'Visioconférence',                         60.00, FALSE),
  ('supplement',  'accueil_hotes',      'Service (70 CHF/h/pers.)',      140.00, FALSE);

-- ─────────────────────────────────────────────────────────────
--  TABLE : config  (paramètres applicatifs CJ_CONFIG)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE config (
  cle           VARCHAR(50)   PRIMARY KEY,
  valeur        TEXT          NOT NULL,
  description   VARCHAR(200)
);

INSERT INTO config (cle, valeur, description) VALUES
  ('nom',             'CJ',                              'Nom court de l''organisation'),
  ('nom_long',        'Chambre de commerce et d''industrie du Jura', 'Nom complet'),
  ('adresse1',        'Rue de l''Avenir 23',               'Ligne adresse 1'),
  ('adresse2',        '2800 Delémont, Suisse',             'Ligne adresse 2'),
  ('tel',             '+41 32 421 45 45',                  'Numéro de téléphone principal'),
  ('email',           'ccjura@cj.ch',                    'Email de contact principal'),
  ('site',            'www.cj.ch',                       'Site web'),
  ('tva_num',         'CHE-XXX.XXX.XXX TVA',               'Numéro TVA'),
  ('banque',          'Banque Cantonale du Jura',           'Nom de la banque'),
  ('iban',            'CH__ ____ ____ ____ ____ _',        'IBAN'),
  ('bic',             'BCJUCH22',                          'Code BIC / SWIFT'),
  ('delai_paiement',  '30',                                'Délai de paiement en jours'),
  ('catering_options', '[{"id":"cafe_accueil","icon":"☕","label":"Café d''accueil","price":5},{"id":"pause_cafe","icon":"🫖","label":"Pause café","price":8},{"id":"petit_dejeuner","icon":"🥐","label":"Petit-déjeuner","price":15},{"id":"dejeuner_buffet","icon":"🍽️","label":"Déjeuner buffet","price":38},{"id":"aperitif","icon":"🍷","label":"Apéritif","price":20},{"id":"cocktail_dinatoire","icon":"🥗","label":"Cocktail dînatoire","price":30}]', 'Options de restauration et pauses');

-- ─────────────────────────────────────────────────────────────
--  INDEX
-- ─────────────────────────────────────────────────────────────
CREATE INDEX idx_reservations_date       ON reservations (date_evenement);
CREATE INDEX idx_reservations_client     ON reservations (client_id);
CREATE INDEX idx_reservations_statut     ON reservations (statut);
CREATE INDEX idx_messages_thread         ON messages (thread_id, cree_le);
CREATE INDEX idx_notifications_dest_lu   ON notifications (destinataire, lu);
CREATE INDEX idx_threads_reservation     ON threads (reservation_id);
CREATE INDEX idx_threads_prestataire     ON threads (prestataire_id);

-- ─────────────────────────────────────────────────────────────
--  TABLE : journal_actions  (traçabilité des opérations métier)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE journal_actions (
  id             SERIAL        PRIMARY KEY,
  acteur         VARCHAR(50)   NOT NULL DEFAULT 'système',
  action         VARCHAR(100)  NOT NULL,
  reservation_id VARCHAR(20)   REFERENCES reservations(id) ON DELETE SET NULL,
  detail         JSONB,
  cree_le        TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE journal_actions IS 'Journal d''audit des actions métier (qui a fait quoi quand).';
CREATE INDEX idx_journal_cree_le    ON journal_actions (cree_le DESC);
CREATE INDEX idx_journal_reservation ON journal_actions (reservation_id);

-- ─────────────────────────────────────────────────────────────
--  TRIGGER : mise à jour automatique de mis_a_jour_le
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.mis_a_jour_le = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_reservations_updated
  BEFORE UPDATE ON reservations
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_clients_updated
  BEFORE UPDATE ON clients
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ─────────────────────────────────────────────────────────────
--  VUE : reservations_full  (vue dénormalisée utile pour l'API)
-- ─────────────────────────────────────────────────────────────
CREATE VIEW reservations_full AS
SELECT
  r.id,
  r.statut,
  r.date_evenement,
  r.participants,
  r.disposition,
  r.notes,
  r.facture_num,
  r.rappel_envoye,
  r.avis_envoye,
  r.montant_ht,
  r.montant_tva,
  r.montant_ttc,
  r.cree_le,
  -- Client
  c.id             AS client_id,
  c.nom            AS client_nom,
  c.prenom         AS client_prenom,
  c.societe        AS client_societe,
  c.email          AS client_email,
  c.tel            AS client_tel,
  c.type_client,
  -- Créneaux (agrégés)
  ARRAY(
    SELECT rc.creneau::TEXT
    FROM reservation_creneaux rc
    WHERE rc.reservation_id = r.id
    ORDER BY rc.creneau
  ) AS creneaux,
  -- Prestataires du groupe
  ARRAY(
    SELECT rp.prestataire_id
    FROM reservation_prestataires rp
    WHERE rp.reservation_id = r.id
  ) AS groupe_prestataires
FROM reservations r
JOIN clients c ON c.id = r.client_id;

COMMENT ON VIEW reservations_full IS 'Vue dénormalisée combinant réservation, client, créneaux et groupe prestataires.';

-- ─────────────────────────────────────────────────────────────
--  TABLE : utilisateurs  (comptes backoffice CJ)
-- ─────────────────────────────────────────────────────────────
CREATE TYPE role_utilisateur AS ENUM (
  'admin',      -- accès complet
  'gestionnaire', -- accès réservations + communication, pas config
  'lecteur'     -- lecture seule
);

CREATE TABLE utilisateurs (
  id              UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
  nom             VARCHAR(100)    NOT NULL,
  prenom          VARCHAR(100)    NOT NULL,
  email           VARCHAR(254)    NOT NULL UNIQUE,
  mot_de_passe    VARCHAR(255)    NOT NULL,  -- hash bcrypt
  role            role_utilisateur NOT NULL DEFAULT 'gestionnaire',
  actif           BOOLEAN         NOT NULL DEFAULT TRUE,
  derniere_co_le  TIMESTAMPTZ,
  cree_le         TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  mis_a_jour_le   TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE utilisateurs IS 'Comptes internes CJ pour accéder au back-office admin.';
COMMENT ON COLUMN utilisateurs.mot_de_passe IS 'Hash bcrypt — ne jamais stocker en clair.';

CREATE TRIGGER trg_utilisateurs_updated
  BEFORE UPDATE ON utilisateurs
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ─────────────────────────────────────────────────────────────
--  TABLE : sessions  (tokens d'authentification)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE sessions (
  token           VARCHAR(128)    PRIMARY KEY,  -- token opaque (random 64 bytes hex)
  utilisateur_id  UUID            NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
  expire_le       TIMESTAMPTZ     NOT NULL,
  cree_le         TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  ip              INET,
  user_agent      TEXT  
);

COMMENT ON TABLE sessions IS 'Sessions actives des utilisateurs backoffice. Supprimer la ligne = déconnexion.';

CREATE INDEX idx_sessions_utilisateur ON sessions (utilisateur_id);
CREATE INDEX idx_sessions_expire      ON sessions (expire_le);

-- ─────────────────────────────────────────────────────────────
--  TABLE : email_logs  (historique des emails simulés / envoyés)
-- ─────────────────────────────────────────────────────────────
CREATE TYPE statut_email AS ENUM (
  'simule',   -- généré par EmailAutomation, pas réellement envoyé
  'envoye',   -- envoyé via fournisseur SMTP / API
  'echec'     -- tentative échouée
);

CREATE TABLE email_logs (
  id              UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_id  VARCHAR(20)     REFERENCES reservations(id) ON DELETE SET NULL,
  destinataire    VARCHAR(254)    NOT NULL,
  sujet           VARCHAR(255)    NOT NULL,
  corps           TEXT            NOT NULL,
  type            VARCHAR(50)     NOT NULL,  -- ex: 'confirmation', 'rappel', 'facture', 'avis'
  statut          statut_email    NOT NULL DEFAULT 'simule',
  erreur          TEXT,           -- message d'erreur si statut = 'echec'
  envoye_le       TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE email_logs IS 'Journal de tous les emails envoyés ou simulés par EmailAutomation.';
COMMENT ON COLUMN email_logs.type IS 'Type fonctionnel : confirmation, rappel, facture, avis, relance, etc.';

CREATE INDEX idx_email_logs_reservation ON email_logs (reservation_id);
CREATE INDEX idx_email_logs_type        ON email_logs (type, envoye_le);

-- ─────────────────────────────────────────────────────────────
--  TABLE : avis  (retours clients post-événement)
-- ─────────────────────────────────────────────────────────────

CREATE TABLE avis (
  id              UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_id  VARCHAR(20)     NOT NULL UNIQUE REFERENCES reservations(id) ON DELETE CASCADE,
  note_globale    SMALLINT        NOT NULL CHECK (note_globale BETWEEN 1 AND 5),
  note_salle      SMALLINT        CHECK (note_salle BETWEEN 1 AND 5),
  note_catering   SMALLINT        CHECK (note_catering BETWEEN 1 AND 5),
  note_accueil    SMALLINT        CHECK (note_accueil BETWEEN 1 AND 5),
  commentaire     TEXT,
  recommande      BOOLEAN,        -- "Recommanderiez-vous la CJ ?"
  recu_le         TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE avis IS 'Avis clients collectés après chaque événement (envoi déclenché par avis_envoye dans reservations).';
COMMENT ON COLUMN avis.reservation_id IS 'Un avis par réservation maximum (UNIQUE).';

CREATE INDEX idx_avis_note ON avis (note_globale);

-- ─────────────────────────────────────────────────────────────
--  MIGRATION : ajout colonnes (base existante)
--  À exécuter manuellement si la base a été créée avant cette version.
-- ─────────────────────────────────────────────────────────────
ALTER TABLE clients     ADD COLUMN IF NOT EXISTS email_contact VARCHAR(254);
ALTER TABLE clients     ADD COLUMN IF NOT EXISTS adresse       TEXT;
ALTER TABLE reservations ADD COLUMN IF NOT EXISTS adresse_facturation TEXT;
ALTER TABLE reservations ADD COLUMN IF NOT EXISTS type_evenement VARCHAR(100);
ALTER TABLE clients      ADD COLUMN IF NOT EXISTS rabais_pct NUMERIC(5,2) NOT NULL DEFAULT 0;
ALTER TABLE reservations ADD COLUMN IF NOT EXISTS rabais_pct NUMERIC(5,2) NOT NULL DEFAULT 0;

-- Types d'événement par défaut (si la config n'existe pas encore)
INSERT INTO config (cle, valeur)
  VALUES ('types_evenement', '["S\u00e9ance d''information","Conf\u00e9rence","Formation","R\u00e9union d''\u00e9quipe","Atelier","Autre"]')
  ON CONFLICT (cle) DO NOTHING;




             
