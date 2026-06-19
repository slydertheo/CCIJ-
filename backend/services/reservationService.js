'use strict';

const pool = require('../db');

const DEFAULT_CATERING_PRICES = {
  cafe_accueil: 5, pause_cafe: 8, petit_dejeuner: 15,
  dejeuner_buffet: 38, aperitif: 20, cocktail_dinatoire: 30,
};

const SUPP_PRICES = {
  materiel_video: 80, paperboard: 25, wifi_dedie: 40,
  visio_conference: 60, accueil_hotes: 140,
};

async function getCateringPriceMap(db = pool) {
  try {
    const { rows } = await db.query(`SELECT valeur FROM config WHERE cle='catering_options' LIMIT 1`);
    if (rows[0]?.valeur) {
      const options = JSON.parse(rows[0].valeur);
      if (Array.isArray(options) && options.length)
        return Object.fromEntries(options.map(o => [o.id, Number(o.price) || 0]));
    }
  } catch (_) {}
  return DEFAULT_CATERING_PRICES;
}

async function getReservationById(client, id) {
  const { rows } = await client.query(`
    SELECT
      r.id, r.statut, r.type_evenement, r.rabais_pct, r.date_evenement AS date,
      r.participants, r.disposition, r.notes, r.adresse_facturation,
      r.facture_num, r.rappel_envoye, r.avis_envoye,
      r.montant_ht, r.montant_tva, r.montant_ttc, r.cree_le,
      c.id AS client_id, c.nom AS client_nom, c.prenom AS client_prenom,
      c.societe AS client_societe, c.email AS client_email,
      c.email_contact AS client_email_contact, c.tel AS client_tel,
      c.adresse AS client_adresse, c.rabais_pct AS client_rabais_pct, c.type_client,
      COALESCE(ARRAY_AGG(DISTINCT rc.creneau::TEXT) FILTER (WHERE rc.creneau IS NOT NULL), '{}') AS creneaux,
      COALESCE(ARRAY_AGG(DISTINCT rcat.option)      FILTER (WHERE rcat.option IS NOT NULL),  '{}') AS catering,
      COALESCE(ARRAY_AGG(DISTINCT rsup.option)      FILTER (WHERE rsup.option IS NOT NULL),  '{}') AS supplements,
      COALESCE(ARRAY_AGG(DISTINCT rp.prestataire_id) FILTER (WHERE rp.prestataire_id IS NOT NULL), '{}') AS prestataires
    FROM reservations r
    JOIN clients c ON c.id = r.client_id
    LEFT JOIN reservation_creneaux rc      ON rc.reservation_id = r.id
    LEFT JOIN reservation_catering rcat    ON rcat.reservation_id = r.id
    LEFT JOIN reservation_supplements rsup ON rsup.reservation_id = r.id
    LEFT JOIN reservation_prestataires rp  ON rp.reservation_id = r.id
    WHERE r.id = $1
    GROUP BY r.id, c.id
  `, [id]);

  if (!rows[0]) return null;
  const row = rows[0];
  return {
    id: row.id, statut: row.statut, type_evenement: row.type_evenement,
    type_client: row.type_client, rabais_pct: parseFloat(row.rabais_pct) || 0,
    client_rabais_pct: parseFloat(row.client_rabais_pct) || 0,
    client_id: row.client_id,
    client: {
      id: row.client_id, nom: row.client_nom, prenom: row.client_prenom,
      societe: row.client_societe, email: row.client_email,
      email_contact: row.client_email_contact, tel: row.client_tel,
      adresse: row.client_adresse, rabais_pct: parseFloat(row.client_rabais_pct) || 0,
    },
    adresse_facturation: row.adresse_facturation,
    date:          row.date    ? row.date.toISOString().slice(0, 10)    : null,
    creee_le:      row.cree_le ? row.cree_le.toISOString().slice(0, 10) : null,
    creneaux:      row.creneaux, participants: row.participants, disposition: row.disposition,
    catering:      row.catering, supplements:  row.supplements, notes: row.notes,
    facture_num:   row.facture_num, rappel_envoye: row.rappel_envoye, avis_envoye: row.avis_envoye,
    montant_ht:    row.montant_ht  ? parseFloat(row.montant_ht)  : null,
    montant_tva:   row.montant_tva ? parseFloat(row.montant_tva) : null,
    montant_ttc:   row.montant_ttc ? parseFloat(row.montant_ttc) : null,
    prestataires:  row.prestataires,
  };
}

async function createReservation(db, id, d) {
  const { rows: [{ id: clientId }] } = await db.query(`
    INSERT INTO clients (nom, prenom, societe, email, email_contact, tel, adresse, type_client)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
    ON CONFLICT (email) DO UPDATE SET
      nom=EXCLUDED.nom, prenom=EXCLUDED.prenom, societe=EXCLUDED.societe,
      email_contact=EXCLUDED.email_contact, tel=EXCLUDED.tel, adresse=EXCLUDED.adresse
    RETURNING id
  `, [d.client.nom, d.client.prenom, d.client.societe||null, d.client.email,
      d.client.email_contact||null, d.client.tel||null, d.client.adresse||null,
      d.type_client||'externe']);

  await db.query(`
    INSERT INTO reservations (id, salle_id, client_id, statut, date_evenement,
      participants, disposition, notes, adresse_facturation, type_evenement,
      rabais_pct, facture_num, rappel_envoye, avis_envoye,
      montant_ht, montant_tva, montant_ttc)
    VALUES ($1,1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
  `, [id, clientId, d.statut||'en_attente', d.date, d.participants,
      d.disposition||'u', d.notes||null, d.adresse_facturation||null,
      d.type_evenement||null, parseFloat(d.rabais_pct)||0,
      d.facture_num||null, d.rappel_envoye||false, d.avis_envoye||false,
      d.montant_ht||null, d.montant_tva||null, d.montant_ttc||null]);

  for (const c of (d.creneaux || []))
    await db.query(`INSERT INTO reservation_creneaux (reservation_id, creneau) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [id, c]);

  if (d.catering?.length) {
    const prix = await getCateringPriceMap(db);
    for (const opt of [...new Set(d.catering)])
      await db.query(`INSERT INTO reservation_catering (reservation_id, option, prix_unitaire) VALUES ($1,$2,$3)`, [id, opt, prix[opt]||0]);
  }
  if (d.supplements?.length) {
    for (const opt of [...new Set(d.supplements)])
      await db.query(`INSERT INTO reservation_supplements (reservation_id, option, prix_unitaire) VALUES ($1,$2,$3)`, [id, opt, SUPP_PRICES[opt]||0]);
  }
  for (const pid of (d.prestataires || []))
    await db.query(`INSERT INTO reservation_prestataires (reservation_id, prestataire_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [id, pid]);
}

async function updateReservation(db, id, d) {
  await db.query(`
    UPDATE reservations SET
      statut=$1, participants=$2, disposition=$3, notes=$4,
      facture_num=$5, rappel_envoye=$6, avis_envoye=$7,
      montant_ht=$8, montant_tva=$9, montant_ttc=$10, rabais_pct=$11
    WHERE id=$12
  `, [d.statut, d.participants, d.disposition, d.notes||null,
      d.facture_num||null, d.rappel_envoye||false, d.avis_envoye||false,
      d.montant_ht||null, d.montant_tva||null, d.montant_ttc||null,
      parseFloat(d.rabais_pct)||0, id]);

  if (d.creneaux) {
    await db.query(`DELETE FROM reservation_creneaux WHERE reservation_id=$1`, [id]);
    for (const c of d.creneaux)
      await db.query(`INSERT INTO reservation_creneaux (reservation_id, creneau) VALUES ($1,$2)`, [id, c]);
  }
  if (d.catering) {
    const prix = await getCateringPriceMap(db);
    await db.query(`DELETE FROM reservation_catering WHERE reservation_id=$1`, [id]);
    for (const opt of [...new Set(d.catering)])
      await db.query(`INSERT INTO reservation_catering (reservation_id, option, prix_unitaire) VALUES ($1,$2,$3)`, [id, opt, prix[opt]||0]);
  }
  if (d.supplements) {
    await db.query(`DELETE FROM reservation_supplements WHERE reservation_id=$1`, [id]);
    for (const opt of [...new Set(d.supplements)])
      await db.query(`INSERT INTO reservation_supplements (reservation_id, option, prix_unitaire) VALUES ($1,$2,$3)`, [id, opt, SUPP_PRICES[opt]||0]);
  }
  if (d.prestataires) {
    await db.query(`DELETE FROM reservation_prestataires WHERE reservation_id=$1`, [id]);
    for (const pid of d.prestataires)
      await db.query(`INSERT INTO reservation_prestataires (reservation_id, prestataire_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [id, pid]);
  }
}

module.exports = { getCateringPriceMap, getReservationById, createReservation, updateReservation, SUPP_PRICES };
