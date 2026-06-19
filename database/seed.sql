-- ============================================================
--  CJ – Données de démonstration
-- ============================================================

-- ─── Utilisateurs staff ──────────────────────────────────────
INSERT INTO admin_users (login, roles, password_hash, actif) VALUES
  ('admin',       '{admin,nettoyage,prestataire}', 'pbkdf2:100000:3005febc5480c801c3eade0ac5c502a6:00a59b64ed795111f808ca9625bf79a2a52d5aa5f4335de54a39509bf2ce03a2', TRUE),
  ('nettoyage',   '{nettoyage}',                   'pbkdf2:100000:3005febc5480c801c3eade0ac5c502a6:00a59b64ed795111f808ca9625bf79a2a52d5aa5f4335de54a39509bf2ce03a2', TRUE),
  ('prestataire', '{prestataire}',                 'pbkdf2:100000:3005febc5480c801c3eade0ac5c502a6:00a59b64ed795111f808ca9625bf79a2a52d5aa5f4335de54a39509bf2ce03a2', TRUE)
ON CONFLICT (login) DO UPDATE SET password_hash = EXCLUDED.password_hash, roles = EXCLUDED.roles, actif = EXCLUDED.actif;

-- ─── Salle ───────────────────────────────────────────────────
INSERT INTO salles (nom, capacite_max) VALUES ('Salle de conférence CJ', 80)
ON CONFLICT DO NOTHING;

-- ─── Prestataires ────────────────────────────────────────────
INSERT INTO prestataires (id, nom, type, email_contact, dernier_contact, actif) VALUES
  ('p1', 'Saveurs & Co',      'traiteur',   'c.dupont@saveursetco.fr',  '2026-01-15', true),
  ('p2', 'Bonne Table Lyon',  'traiteur',   'contact@bonne-table.fr',   '2026-02-05', true),
  ('p3', 'AV Events',         'animation',  'info@avevents.ch',         '2025-12-10', true),
  ('p4', 'Chef Mobile',       'traiteur',   'chef@chefmobile.ch',       '2025-11-20', true),
  ('p5', 'Team Building Pro', 'animation',  'pro@teambuildingpro.fr',   '2026-01-08', false)
ON CONFLICT (id) DO NOTHING;

-- ─── Clients ─────────────────────────────────────────────────
INSERT INTO clients (id, nom, prenom, societe, email, tel, type_client) VALUES
  ('c97a0001-0000-0000-0000-000000000001', 'Dubois',   'Isabelle', 'FormaPro SAS',              'i.dubois@formapro.fr',      '06 12 34 56 78', 'externe'),
  ('c97a0001-0000-0000-0000-000000000002', 'Martin',   'Théo',     'InnoTech',                  't.martin@innotech.eu',      '07 98 76 54 32', 'externe'),
  ('c97a0001-0000-0000-0000-000000000003', 'Girard',   'Sophie',   'CJ – RH',                 's.girard@cj.fr',          '04 56 78 90 12', 'interne'),
  ('c97a0001-0000-0000-0000-000000000004', 'Bernard',  'Amélie',   'École Centrale Lyon',       'a.bernard@eclyon.fr',       '04 11 22 33 44', 'externe'),
  ('c97a0001-0000-0000-0000-000000000005', 'Petit',    'François', 'Cabinet Avocats Petit',     'f.petit@cabinetpetit.fr',   '06 55 44 33 22', 'externe'),
  ('c97a0001-0000-0000-0000-000000000006', 'Leroy',    'Nathalie', 'CJ – Marketing',          'n.leroy@cj.fr',           '04 56 78 90 13', 'interne'),
  ('c97a0001-0000-0000-0000-000000000007', 'Fontaine', 'Marc',     'Startup Valley',            'm.fontaine@startupvalley.io','06 77 88 99 00', 'externe'),
  ('c97a0001-0000-0000-0000-000000000008', 'Freyburger','Freyburger','—',                       'theo@cj.ch',              '',               'externe'),
  ('c97a0001-0000-0000-0000-000000000009', 'Dubois',   'Isabelle', 'FormaPro SAS',              'i.dubois2@formapro.fr',     '',               'externe'),
  ('c97a0001-0000-0000-0000-000000000010', 'Martin',   'Théo',     'InnoTech',                  't.martin2@innotech.eu',     '',               'externe'),
  ('c97a0001-0000-0000-0000-000000000011', 'Leroy',    'Nathalie', 'CJ – Marketing',          'n.leroy2@cj.fr',          '',               'interne')
ON CONFLICT (email) DO NOTHING;

-- ─── Réservations ────────────────────────────────────────────
INSERT INTO reservations (id, salle_id, client_id, statut, date_evenement, participants, disposition, notes, facture_num, rappel_envoye, avis_envoye, cree_le) VALUES
  ('RES-2026-001', 1, 'c97a0001-0000-0000-0000-000000000001', 'confirmee',  '2026-03-05', 24, 'u',       'Séminaire annuel commercial.',           null,           false, false, '2026-02-10'),
  ('RES-2026-002', 1, 'c97a0001-0000-0000-0000-000000000002', 'en_attente', '2026-03-12', 12, 'classe',  'Réunion de projet avec partenaires.',    null,           false, false, '2026-02-18'),
  ('RES-2026-003', 1, 'c97a0001-0000-0000-0000-000000000003', 'confirmee',  '2026-03-12',  8, 'u',       'Comité direction interne.',              'FAC-2026-047', true,  false, '2026-02-05'),
  ('RES-2026-004', 1, 'c97a0001-0000-0000-0000-000000000004', 'facturee', '2026-02-20', 60, 'cinema',  'Conférence annuelle étudiants.',         null,           true,  false, '2026-01-28'),
  ('RES-2026-005', 1, 'c97a0001-0000-0000-0000-000000000005', 'terminee',   '2026-02-14', 10, 'u',       '',                                      'FAC-2026-041', true,  true,  '2026-01-20'),
  ('RES-2026-006', 1, 'c97a0001-0000-0000-0000-000000000006', 'en_attente', '2026-03-18', 15, 'classe',  'Formation outils numériques.',           null,           false, false, '2026-02-22'),
  ('RES-2026-007', 1, 'c97a0001-0000-0000-0000-000000000007', 'confirmee',  '2026-03-25', 35, 'theatre', 'Pitch day investisseurs.',               null,           false, false, '2026-02-15'),
  ('RES-2026-008', 1, 'c97a0001-0000-0000-0000-000000000008', 'confirmee',  '2026-03-10', 20, 'u',       '',                                      null,           false, false, '2026-02-20'),
  ('RES-2026-009', 1, 'c97a0001-0000-0000-0000-000000000009', 'en_attente', '2026-03-20', 10, 'u',       '',                                      null,           false, false, '2026-03-01'),
  ('RES-2026-010', 1, 'c97a0001-0000-0000-0000-000000000010', 'en_attente', '2026-03-20', 10, 'u',       '',                                      null,           false, false, '2026-03-01'),
  ('RES-2026-011', 1, 'c97a0001-0000-0000-0000-000000000011', 'confirmee',  '2026-03-26', 10, 'u',       '',                                      null,           false, false, '2026-03-05')
ON CONFLICT (id) DO NOTHING;

-- ─── Créneaux ────────────────────────────────────────────────
INSERT INTO reservation_creneaux (reservation_id, creneau) VALUES
  ('RES-2026-001','matin'),('RES-2026-001','aprem'),
  ('RES-2026-002','matin'),
  ('RES-2026-003','aprem'),
  ('RES-2026-004','matin'),('RES-2026-004','aprem'),('RES-2026-004','soiree'),
  ('RES-2026-005','matin'),
  ('RES-2026-006','aprem'),
  ('RES-2026-007','matin'),('RES-2026-007','aprem'),
  ('RES-2026-008','matin'),('RES-2026-008','aprem'),
  ('RES-2026-009','matin'),
  ('RES-2026-010','matin'),
  ('RES-2026-011','matin'),('RES-2026-011','aprem')
ON CONFLICT DO NOTHING;

-- ─── Catering ────────────────────────────────────────────────
INSERT INTO reservation_catering (reservation_id, option, prix_unitaire) VALUES
  ('RES-2026-001','cafe_accueil',5),('RES-2026-001','pause_cafe',8),('RES-2026-001','dejeuner_buffet',38),
  ('RES-2026-002','cafe_accueil',5),('RES-2026-002','pause_cafe',8),
  ('RES-2026-003','pause_cafe',8),
  ('RES-2026-004','cafe_accueil',5),('RES-2026-004','dejeuner_buffet',38),('RES-2026-004','cocktail_dinatoire',30),
  ('RES-2026-005','cafe_accueil',5),
  ('RES-2026-006','pause_cafe',8),
  ('RES-2026-007','cafe_accueil',5),('RES-2026-007','pause_cafe',8)
ON CONFLICT DO NOTHING;

-- ─── Suppléments ─────────────────────────────────────────────
INSERT INTO reservation_supplements (reservation_id, option, prix_unitaire) VALUES
  ('RES-2026-001','materiel_video',80),
  ('RES-2026-004','materiel_video',80),('RES-2026-004','visio_conference',60),
  ('RES-2026-006','paperboard',25),
  ('RES-2026-007','materiel_video',80),('RES-2026-007','wifi_dedie',40)
ON CONFLICT DO NOTHING;

-- ─── Assignation prestataires ─────────────────────────────────
INSERT INTO reservation_prestataires (reservation_id, prestataire_id) VALUES
  ('RES-2026-001','p1'),
  ('RES-2026-002','p2'),
  ('RES-2026-003','p2'),
  ('RES-2026-004','p1'),('RES-2026-004','p3'),
  ('RES-2026-005','p4'),
  ('RES-2026-006','p1'),
  ('RES-2026-007','p2'),('RES-2026-007','p3'),
  ('RES-2026-008','p1'),
  ('RES-2026-009','p2'),
  ('RES-2026-010','p2'),
  ('RES-2026-011','p1')
ON CONFLICT DO NOTHING;
