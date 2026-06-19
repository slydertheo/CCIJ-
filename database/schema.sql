-- ============================================================
--  CJ – Schema base de donnees
--  PostgreSQL 15+  |  Entierement idempotent (IF NOT EXISTS)
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- TYPES ENUM
DO $$ BEGIN CREATE TYPE statut_reservation AS ENUM ('en_attente','confirmee','facturee','terminee','annulee'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE type_client AS ENUM ('interne','externe'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE disposition_salle AS ENUM ('u','classe','cinema','cocktail','theatre'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE type_creneau AS ENUM ('matin','aprem','soiree'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE type_prestataire AS ENUM ('traiteur','animation','technique','securite','autre'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE role_message AS ENUM ('admin','client','agent','prestataire'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE type_message AS ENUM ('message','system'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE role_utilisateur AS ENUM ('admin','gestionnaire','lecteur'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE statut_email AS ENUM ('simule','envoye','echec'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- TABLE : clients
CREATE TABLE IF NOT EXISTS clients (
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

-- TABLE : salles
CREATE TABLE IF NOT EXISTS salles (
  id           SERIAL    PRIMARY KEY,
  nom          VARCHAR(100) NOT NULL,
  capacite_max SMALLINT  NOT NULL,
  actif        BOOLEAN   NOT NULL DEFAULT TRUE
);
INSERT INTO salles (nom, capacite_max) VALUES ('Salle de conference CJ', 80) ON CONFLICT DO NOTHING;

-- TABLE : reservations
CREATE TABLE IF NOT EXISTS reservations (
  id                  VARCHAR(20)        PRIMARY KEY,
  salle_id            INTEGER            NOT NULL REFERENCES salles(id),
  client_id           UUID               NOT NULL REFERENCES clients(id),
  statut              statut_reservation NOT NULL DEFAULT 'en_attente',
  date_evenement      DATE               NOT NULL,
  participants        SMALLINT           NOT NULL CHECK (participants > 0),
  disposition         disposition_salle  NOT NULL DEFAULT 'u',
  notes               TEXT,
  adresse_facturation TEXT,
  type_evenement      VARCHAR(100),
  rabais_pct          NUMERIC(5,2)       NOT NULL DEFAULT 0 CHECK (rabais_pct >= 0 AND rabais_pct < 100),
  facture_num         VARCHAR(20),
  rappel_envoye       BOOLEAN            NOT NULL DEFAULT FALSE,
  avis_envoye         BOOLEAN            NOT NULL DEFAULT FALSE,
  montant_ht          NUMERIC(10,2),
  montant_tva         NUMERIC(10,2),
  montant_ttc         NUMERIC(10,2),
  cree_le             TIMESTAMPTZ        NOT NULL DEFAULT NOW(),
  mis_a_jour_le       TIMESTAMPTZ        NOT NULL DEFAULT NOW()
);

-- TABLE : reservation_creneaux
CREATE TABLE IF NOT EXISTS reservation_creneaux (
  reservation_id VARCHAR(20)  NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
  creneau        type_creneau NOT NULL,
  PRIMARY KEY (reservation_id, creneau)
);

-- TABLE : reservation_catering
CREATE TABLE IF NOT EXISTS reservation_catering (
  id             SERIAL       PRIMARY KEY,
  reservation_id VARCHAR(20)  NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
  option         VARCHAR(50)  NOT NULL,
  quantite       SMALLINT     NOT NULL DEFAULT 1,
  prix_unitaire  NUMERIC(8,2) NOT NULL,
  CHECK (quantite > 0)
);

-- TABLE : reservation_supplements
CREATE TABLE IF NOT EXISTS reservation_supplements (
  id             SERIAL       PRIMARY KEY,
  reservation_id VARCHAR(20)  NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
  option         VARCHAR(50)  NOT NULL,
  prix_unitaire  NUMERIC(8,2) NOT NULL,
  CHECK (prix_unitaire >= 0)
);

-- TABLE : prestataires
CREATE TABLE IF NOT EXISTS prestataires (
  id              VARCHAR(10)      PRIMARY KEY,
  nom             VARCHAR(150)     NOT NULL,
  type            type_prestataire NOT NULL DEFAULT 'autre',
  email_contact   VARCHAR(254),
  tel             VARCHAR(30),
  dernier_contact DATE,
  actif           BOOLEAN          NOT NULL DEFAULT TRUE,
  notes           TEXT,
  cree_le         TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

-- TABLE : reservation_prestataires
CREATE TABLE IF NOT EXISTS reservation_prestataires (
  reservation_id VARCHAR(20) NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
  prestataire_id VARCHAR(10) NOT NULL REFERENCES prestataires(id) ON DELETE CASCADE,
  ajoute_le      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (reservation_id, prestataire_id)
);

-- TABLE : threads
CREATE TABLE IF NOT EXISTS threads (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_id   VARCHAR(20) REFERENCES reservations(id) ON DELETE SET NULL,
  prestataire_id   VARCHAR(10) REFERENCES prestataires(id) ON DELETE SET NULL,
  sujet            VARCHAR(255) NOT NULL,
  est_direct_prest BOOLEAN     NOT NULL DEFAULT FALSE,
  cree_le          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- TABLE : messages
CREATE TABLE IF NOT EXISTS messages (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id   UUID        NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
  auteur_role role_message NOT NULL,
  auteur_nom  VARCHAR(100) NOT NULL,
  contenu     TEXT        NOT NULL CHECK (LENGTH(TRIM(contenu)) > 0),
  type        type_message NOT NULL DEFAULT 'message',
  cree_le     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- TABLE : notifications
CREATE TABLE IF NOT EXISTS notifications (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id   UUID        NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  thread_id    UUID        NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
  destinataire role_message NOT NULL,
  lu           BOOLEAN     NOT NULL DEFAULT FALSE,
  lu_le        TIMESTAMPTZ,
  cree_le      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- TABLE : factures
CREATE TABLE IF NOT EXISTS factures (
  numero         VARCHAR(20)   PRIMARY KEY,
  reservation_id VARCHAR(20)   NOT NULL UNIQUE REFERENCES reservations(id),
  montant_ht     NUMERIC(10,2) NOT NULL,
  taux_tva       NUMERIC(5,4)  NOT NULL DEFAULT 0.081,
  montant_tva    NUMERIC(10,2) NOT NULL,
  montant_ttc    NUMERIC(10,2) NOT NULL,
  emise_le       DATE          NOT NULL DEFAULT CURRENT_DATE,
  echeance_le    DATE          NOT NULL,
  payee_le       DATE,
  statut         VARCHAR(20)   NOT NULL DEFAULT 'emise' CHECK (statut IN ('emise','payee','annulee')),
  notes          TEXT
);

-- TABLE : tarifs
CREATE TABLE IF NOT EXISTS tarifs (
  id           SERIAL       PRIMARY KEY,
  categorie    VARCHAR(30)  NOT NULL,
  cle          VARCHAR(50)  NOT NULL,
  libelle      VARCHAR(150) NOT NULL,
  prix_chf     NUMERIC(8,2) NOT NULL,
  par_personne BOOLEAN      NOT NULL DEFAULT FALSE,
  actif        BOOLEAN      NOT NULL DEFAULT TRUE,
  UNIQUE (categorie, cle)
);
INSERT INTO tarifs (categorie, cle, libelle, prix_chf, par_personne) VALUES
  ('location','demi_journee','Location salle Demi-journee',250.00,FALSE),
  ('location','journee','Location salle Journee complete',350.00,FALSE),
  ('location','soiree','Location salle Soiree',200.00,FALSE),
  ('disposition','u','Disposition U (inclus)',0.00,FALSE),
  ('disposition','classe','Disposition Classe (inclus)',0.00,FALSE),
  ('disposition','cinema','Supplement Cinema',40.00,FALSE),
  ('disposition','cocktail','Supplement Cocktail',60.00,FALSE),
  ('disposition','theatre','Supplement Theatre',40.00,FALSE),
  ('catering','cafe_accueil','Cafe accueil',5.00,TRUE),
  ('catering','pause_cafe','Pause cafe',8.00,TRUE),
  ('catering','petit_dejeuner','Petit-dejeuner',15.00,TRUE),
  ('catering','dejeuner_buffet','Dejeuner buffet',38.00,TRUE),
  ('catering','cocktail_dinatoire','Cocktail dinatoire',30.00,TRUE),
  ('catering','aperitif','Aperitif',20.00,TRUE),
  ('supplement','materiel_video','Materiel video / Projecteur',80.00,FALSE),
  ('supplement','paperboard','Paperboard / Tableau blanc',25.00,FALSE),
  ('supplement','wifi_dedie','Wi-Fi dedie',40.00,FALSE),
  ('supplement','visio_conference','Visioconference',60.00,FALSE),
  ('supplement','accueil_hotes','Service (70 CHF/h/pers.)',140.00,FALSE)
ON CONFLICT (categorie, cle) DO NOTHING;

-- TABLE : config
CREATE TABLE IF NOT EXISTS config (
  cle         VARCHAR(50) PRIMARY KEY,
  valeur      TEXT        NOT NULL,
  description VARCHAR(200)
);
INSERT INTO config (cle, valeur, description) VALUES
  ('nom','CJ','Nom court'),
  ('nom_long','Chambre de commerce et d''industrie du Jura','Nom complet'),
  ('adresse1','Rue de l''Avenir 23','Adresse ligne 1'),
  ('adresse2','2800 Delemont, Suisse','Adresse ligne 2'),
  ('tel','+41 32 421 45 45','Telephone'),
  ('email','ccjura@cj.ch','Email'),
  ('site','www.cj.ch','Site web'),
  ('tva_num','CHE-XXX.XXX.XXX TVA','N TVA'),
  ('banque','Banque Cantonale du Jura','Banque'),
  ('iban','CH__ ____ ____ ____ ____ _','IBAN'),
  ('bic','BCJUCH22','BIC/SWIFT'),
  ('delai_paiement','30','Delai paiement (jours)'),
  ('catering_options','[{"id":"cafe_accueil","icon":"coffee","label":"Cafe accueil","price":5},{"id":"pause_cafe","icon":"tea","label":"Pause cafe","price":8},{"id":"petit_dejeuner","icon":"bread","label":"Petit-dejeuner","price":15},{"id":"dejeuner_buffet","icon":"food","label":"Dejeuner buffet","price":38},{"id":"aperitif","icon":"wine","label":"Aperitif","price":20},{"id":"cocktail_dinatoire","icon":"salad","label":"Cocktail dinatoire","price":30}]','Options restauration'),
  ('types_evenement','["Seance d''information","Conference","Formation","Reunion d''equipe","Atelier","Autre"]','Types evenement')
ON CONFLICT (cle) DO NOTHING;

-- TABLE : journal_actions
CREATE TABLE IF NOT EXISTS journal_actions (
  id             SERIAL      PRIMARY KEY,
  acteur         VARCHAR(50) NOT NULL DEFAULT 'systeme',
  action         VARCHAR(100) NOT NULL,
  reservation_id VARCHAR(20) REFERENCES reservations(id) ON DELETE SET NULL,
  detail         JSONB,
  cree_le        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- TABLE : utilisateurs (legacy)
CREATE TABLE IF NOT EXISTS utilisateurs (
  id             UUID             PRIMARY KEY DEFAULT gen_random_uuid(),
  nom            VARCHAR(100)     NOT NULL,
  prenom         VARCHAR(100)     NOT NULL,
  email          VARCHAR(254)     NOT NULL UNIQUE,
  mot_de_passe   VARCHAR(255)     NOT NULL,
  role           role_utilisateur NOT NULL DEFAULT 'gestionnaire',
  actif          BOOLEAN          NOT NULL DEFAULT TRUE,
  derniere_co_le TIMESTAMPTZ,
  cree_le        TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  mis_a_jour_le  TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

-- TABLE : sessions
CREATE TABLE IF NOT EXISTS sessions (
  token          VARCHAR(128) PRIMARY KEY,
  utilisateur_id UUID         NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
  expire_le      TIMESTAMPTZ  NOT NULL,
  cree_le        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  ip             INET,
  user_agent     TEXT
);

-- TABLE : email_logs
CREATE TABLE IF NOT EXISTS email_logs (
  id             UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_id VARCHAR(20)  REFERENCES reservations(id) ON DELETE SET NULL,
  destinataire   VARCHAR(254) NOT NULL,
  sujet          VARCHAR(255) NOT NULL,
  corps          TEXT         NOT NULL,
  type           VARCHAR(50)  NOT NULL,
  statut         statut_email NOT NULL DEFAULT 'simule',
  erreur         TEXT,
  envoye_le      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- TABLE : avis
CREATE TABLE IF NOT EXISTS avis (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_id VARCHAR(20) NOT NULL UNIQUE REFERENCES reservations(id) ON DELETE CASCADE,
  note_globale   SMALLINT    NOT NULL CHECK (note_globale BETWEEN 1 AND 5),
  note_salle     SMALLINT    CHECK (note_salle BETWEEN 1 AND 5),
  note_catering  SMALLINT    CHECK (note_catering BETWEEN 1 AND 5),
  note_accueil   SMALLINT    CHECK (note_accueil BETWEEN 1 AND 5),
  commentaire    TEXT,
  recommande     BOOLEAN,
  recu_le        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- TABLE : admin_users (comptes staff backoffice)
CREATE TABLE IF NOT EXISTS admin_users (
  id            SERIAL       PRIMARY KEY,
  login         VARCHAR(50)  NOT NULL UNIQUE,
  roles         TEXT[]       NOT NULL,
  password_hash VARCHAR(250) NOT NULL,
  actif         BOOLEAN      NOT NULL DEFAULT TRUE,
  cree_le       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- TABLE : clients_users (comptes portail clients)
CREATE TABLE IF NOT EXISTS clients_users (
  id            SERIAL      PRIMARY KEY,
  email         TEXT        NOT NULL UNIQUE,
  password_hash TEXT        NOT NULL,
  prenom        TEXT        DEFAULT '',
  nom           TEXT        DEFAULT '',
  societe       TEXT        DEFAULT '',
  tel           TEXT        DEFAULT '',
  adresse       TEXT        DEFAULT '',
  actif         BOOLEAN     NOT NULL DEFAULT TRUE,
  cree_le       TIMESTAMPTZ DEFAULT NOW()
);

-- PROFILS CLIENTS (tarifs préférentiels)
CREATE TABLE IF NOT EXISTS profils_client (
  id                    SERIAL      PRIMARY KEY,
  nom                   VARCHAR(100) NOT NULL UNIQUE,
  description           TEXT,
  remise_pct            NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (remise_pct >= 0 AND remise_pct <= 100),
  tarif_location_demi   NUMERIC(8,2),
  tarif_location_journee NUMERIC(8,2),
  tarif_location_soiree NUMERIC(8,2),
  actif                 BOOLEAN     NOT NULL DEFAULT TRUE,
  cree_le               TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- INDEX
CREATE INDEX IF NOT EXISTS idx_reservations_date       ON reservations (date_evenement);
CREATE INDEX IF NOT EXISTS idx_reservations_client     ON reservations (client_id);
CREATE INDEX IF NOT EXISTS idx_reservations_statut     ON reservations (statut);
CREATE INDEX IF NOT EXISTS idx_messages_thread         ON messages (thread_id, cree_le);
CREATE INDEX IF NOT EXISTS idx_notifications_dest_lu   ON notifications (destinataire, lu);
CREATE INDEX IF NOT EXISTS idx_threads_reservation     ON threads (reservation_id);
CREATE INDEX IF NOT EXISTS idx_threads_prestataire     ON threads (prestataire_id);
CREATE INDEX IF NOT EXISTS idx_journal_cree_le         ON journal_actions (cree_le DESC);
CREATE INDEX IF NOT EXISTS idx_journal_reservation     ON journal_actions (reservation_id);
CREATE INDEX IF NOT EXISTS idx_email_logs_reservation  ON email_logs (reservation_id);
CREATE INDEX IF NOT EXISTS idx_email_logs_type         ON email_logs (type, envoye_le);
CREATE INDEX IF NOT EXISTS idx_sessions_utilisateur    ON sessions (utilisateur_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expire         ON sessions (expire_le);
CREATE INDEX IF NOT EXISTS idx_avis_note               ON avis (note_globale);

-- TRIGGER mis_a_jour_le
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.mis_a_jour_le = NOW(); RETURN NEW; END;
$$;
DO $$ BEGIN CREATE TRIGGER trg_reservations_updated BEFORE UPDATE ON reservations FOR EACH ROW EXECUTE FUNCTION set_updated_at(); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TRIGGER trg_clients_updated BEFORE UPDATE ON clients FOR EACH ROW EXECUTE FUNCTION set_updated_at(); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TRIGGER trg_utilisateurs_updated BEFORE UPDATE ON utilisateurs FOR EACH ROW EXECUTE FUNCTION set_updated_at(); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- VUE reservations_full
CREATE OR REPLACE VIEW reservations_full AS
SELECT r.id, r.statut, r.date_evenement, r.participants, r.disposition, r.notes,
  r.facture_num, r.rappel_envoye, r.avis_envoye, r.montant_ht, r.montant_tva, r.montant_ttc, r.cree_le,
  c.id AS client_id, c.nom AS client_nom, c.prenom AS client_prenom,
  c.societe AS client_societe, c.email AS client_email, c.tel AS client_tel, c.type_client,
  ARRAY(SELECT rc.creneau::TEXT FROM reservation_creneaux rc WHERE rc.reservation_id = r.id ORDER BY rc.creneau) AS creneaux,
  ARRAY(SELECT rp.prestataire_id FROM reservation_prestataires rp WHERE rp.reservation_id = r.id) AS groupe_prestataires
FROM reservations r JOIN clients c ON c.id = r.client_id;

-- MIGRATIONS (colonnes ajoutees apres la version initiale)
ALTER TABLE clients       ADD COLUMN IF NOT EXISTS email_contact VARCHAR(254);
ALTER TABLE clients       ADD COLUMN IF NOT EXISTS adresse       TEXT;
ALTER TABLE clients       ADD COLUMN IF NOT EXISTS rabais_pct    NUMERIC(5,2) NOT NULL DEFAULT 0;
ALTER TABLE reservations  ADD COLUMN IF NOT EXISTS adresse_facturation TEXT;
ALTER TABLE reservations  ADD COLUMN IF NOT EXISTS type_evenement      VARCHAR(100);
ALTER TABLE reservations  ADD COLUMN IF NOT EXISTS rabais_pct          NUMERIC(5,2) NOT NULL DEFAULT 0;
ALTER TABLE clients_users ADD COLUMN IF NOT EXISTS actif BOOLEAN NOT NULL DEFAULT TRUE;
