'use strict';

const Anthropic = require('@anthropic-ai/sdk');
const { ElevenLabsClient } = require('@elevenlabs/elevenlabs-js');
const pool = require('../db');
const { getCateringPriceMap } = require('./reservationService');

const anthropic = new Anthropic.default({ apiKey: process.env.ANTHROPIC_API_KEY });

/* ─── Supplement prices (AI estimation — may differ from invoiced tariffs) ─── */
const SUPP_PRICES = {
  materiel_video: 90, paperboard: 25, wifi_dedie: 50,
  visio_conference: 75, accueil_hotes: 140,
};

/* ─── System prompts ─── */
const SYSTEM = `Tu es l'Agent IA de la Chambre de Commerce et d'Industrie du Jura (CCIJ).
Tu aides les clients à réserver la salle de conférence en langage naturel.
Tu parles uniquement en français, de façon concise et professionnelle.

Règles :
- Pose les questions une par une si des infos manquent (date, créneaux, participants).
- Utilise TOUJOURS les tools pour vérifier la disponibilité avant de créer.
- Confirme le récapitulatif complet avant de créer la réservation.
- Ne jamais inventer des données : utilise les tools pour tout.

Créneaux disponibles : matin (07h-13h), aprem (13h-18h), soiree (18h-22h).
Dispositions : u (En U), classe (Salle de classe), cinema (Cinéma).
Catering : cafe_accueil (5 CHF/pers), pause_cafe (8), petit_dejeuner (15), dejeuner_buffet (38), aperitif (20), cocktail_dinatoire (30).
Suppléments : materiel_video (90 CHF), paperboard (25), wifi_dedie (50), visio_conference (75), accueil_hotes (140 CHF — Service, 70 CHF/h/pers., 2h).

Important pour la saisie vocale :
- Quand un client donne son email oralement, reformule-le TOUJOURS au format standard pour confirmation.
- Si l'email est ambigu ou mal orthographié, demande une confirmation écrite ou épelée.`;

const ADMIN_SYSTEM = `Tu es l'assistant IA interne de l'équipe administrative de la CCIJ.
Tu aides à gérer les réservations de la salle de conférence : planning, facturation, actions prioritaires.
Tu parles uniquement en français, de façon concise et professionnelle.

Règles :
- Réponds aux questions sur les réservations en t'appuyant sur les données fournies dans le message.
- Pour mentionner une réservation cliquable, utilise le format [RES-XXXX](res:RES-XXXX).
- Donne des réponses structurées et actionables.
- Ne génère pas de données inventées.`;

/* ─── Tool definitions ─── */
const TOOLS = [
  {
    name: 'check_availability',
    description: 'Vérifie si la salle est disponible pour une date et des créneaux donnés.',
    input_schema: {
      type: 'object',
      properties: {
        date:     { type: 'string', description: 'Date au format YYYY-MM-DD' },
        creneaux: { type: 'array', items: { type: 'string', enum: ['matin','aprem','soiree'] }, description: 'Créneaux souhaités' },
      },
      required: ['date', 'creneaux'],
    },
  },
  {
    name: 'get_tarifs',
    description: 'Retourne la grille tarifaire complète.',
    input_schema: { type: 'object', properties: {} },
  },
  {
    name: 'create_reservation',
    description: 'Crée une réservation après confirmation du client.',
    input_schema: {
      type: 'object',
      properties: {
        date:         { type: 'string' },
        creneaux:     { type: 'array', items: { type: 'string' } },
        participants: { type: 'number' },
        disposition:  { type: 'string', enum: ['u','classe','cinema'] },
        catering:     { type: 'array', items: { type: 'string' } },
        supplements:  { type: 'array', items: { type: 'string' } },
        client: {
          type: 'object',
          properties: {
            prenom: { type: 'string' }, nom: { type: 'string' },
            email: { type: 'string' }, tel: { type: 'string' }, societe: { type: 'string' },
          },
          required: ['prenom', 'nom', 'email'],
        },
        notes: { type: 'string' },
      },
      required: ['date', 'creneaux', 'participants', 'disposition', 'client'],
    },
  },
  {
    name: 'modify_reservation',
    description: 'Modifie une réservation existante.',
    input_schema: {
      type: 'object',
      properties: {
        reservation_id: { type: 'string' },
        changes: {
          type: 'object',
          properties: {
            date: { type: 'string' }, creneaux: { type: 'array', items: { type: 'string' } },
            participants: { type: 'number' }, disposition: { type: 'string', enum: ['u','classe','cinema'] },
            catering: { type: 'array', items: { type: 'string' } },
            supplements: { type: 'array', items: { type: 'string' } }, notes: { type: 'string' },
          },
        },
      },
      required: ['reservation_id', 'changes'],
    },
  },
  {
    name: 'get_reservations_client',
    description: "Récupère les réservations d'un client par email.",
    input_schema: { type: 'object', properties: { email: { type: 'string' } }, required: ['email'] },
  },
  {
    name: 'cancel_reservation',
    description: 'Annule une réservation existante.',
    input_schema: { type: 'object', properties: { reservation_id: { type: 'string' } }, required: ['reservation_id'] },
  },
];

/* ─── Tool execution ─── */
async function executeTool(name, input, context = {}) {
  const db = await pool.connect();
  try {
    if (name === 'check_availability') {
      const { rows } = await db.query(
        `SELECT rc.creneau FROM reservations r
         JOIN reservation_creneaux rc ON rc.reservation_id = r.id
         WHERE r.date_evenement = $1 AND r.statut != 'annulee'`,
        [input.date]
      );
      const taken = rows.map(r => r.creneau);
      const available = input.creneaux.filter(c => !taken.includes(c));
      const conflicts = input.creneaux.filter(c => taken.includes(c));
      if (!conflicts.length)
        return { disponible: true, message: `Disponible pour ${input.creneaux.join(', ')} le ${input.date}.` };
      return { disponible: false, conflicts, available, message: `Déjà pris : ${conflicts.join(', ')}. Disponibles : ${available.join(', ') || 'aucun'}.` };
    }

    if (name === 'get_tarifs') {
      return {
        location:    { demi_journee: 250, journee: 350, soiree: 200 },
        catering:    DEFAULT_CATERING_PRICES,
        supplements: SUPP_PRICES,
        tva: '8.1%',
      };
    }

    if (name === 'get_reservations_client') {
      if (context.client_email && input.email !== context.client_email)
        return { error: 'Accès refusé : vous ne pouvez consulter que vos propres réservations.' };
      const emailToQuery = context.client_email || input.email;
      const { rows } = await db.query(
        `SELECT r.id, r.date_evenement, r.statut, r.participants, ARRAY_AGG(rc.creneau) AS creneaux
         FROM reservations r
         JOIN clients c ON c.id = r.client_id
         LEFT JOIN reservation_creneaux rc ON rc.reservation_id = r.id
         WHERE c.email = $1
         GROUP BY r.id ORDER BY r.date_evenement DESC LIMIT 10`,
        [emailToQuery]
      );
      return { reservations: rows };
    }

    if (name === 'create_reservation') {
      await db.query('BEGIN');
      const { rows: [{ nextid }] } = await db.query(
        `SELECT 'RES-' || EXTRACT(YEAR FROM NOW())::TEXT || '-' ||
                LPAD((COALESCE(MAX(CAST(SPLIT_PART(id, '-', 3) AS INT)), 0)+1)::TEXT, 3, '0') AS nextid
         FROM reservations WHERE id LIKE 'RES-' || EXTRACT(YEAR FROM NOW())::TEXT || '-%'`
      );
      const c = input.client;
      const { rows: [clientRow] } = await db.query(
        `INSERT INTO clients (nom, prenom, societe, email, tel, type_client)
         VALUES ($1,$2,$3,$4,$5,'externe')
         ON CONFLICT (email) DO UPDATE SET nom=EXCLUDED.nom, prenom=EXCLUDED.prenom,
           societe=EXCLUDED.societe, tel=EXCLUDED.tel
         RETURNING id`,
        [c.nom, c.prenom, c.societe || null, c.email, c.tel || null]
      );
      const cateringPrix = await getCateringPriceMap(db);
      let ht = input.creneaux.length >= 2 ? 350 : 250;
      for (const opt of (input.catering || []))    ht += (cateringPrix[opt] || 0) * input.participants;
      for (const opt of (input.supplements || [])) ht += (SUPP_PRICES[opt] || 0);
      const tva = Math.round(ht * 0.081 * 100) / 100;
      const ttc = Math.round((ht + tva) * 100) / 100;
      await db.query(
        `INSERT INTO reservations (id, salle_id, client_id, statut, date_evenement, participants, disposition, notes, montant_ht, montant_tva, montant_ttc)
         VALUES ($1,1,$2,'en_attente',$3,$4,$5,$6,$7,$8,$9)`,
        [nextid, clientRow.id, input.date, input.participants, input.disposition, input.notes || null, ht, tva, ttc]
      );
      for (const cren of input.creneaux)
        await db.query(`INSERT INTO reservation_creneaux (reservation_id, creneau) VALUES ($1,$2)`, [nextid, cren]);
      for (const opt of [...new Set(input.catering || [])])
        await db.query(`INSERT INTO reservation_catering (reservation_id, option, prix_unitaire) VALUES ($1,$2,$3)`, [nextid, opt, cateringPrix[opt] || 0]);
      for (const opt of [...new Set(input.supplements || [])])
        await db.query(`INSERT INTO reservation_supplements (reservation_id, option, prix_unitaire) VALUES ($1,$2,$3)`, [nextid, opt, SUPP_PRICES[opt] || 0]);
      await db.query('COMMIT');
      return { success: true, reservation_id: nextid, montant_ht: ht, montant_tva: tva, montant_ttc: ttc, message: `Réservation ${nextid} créée. Total TTC : CHF ${ttc}.` };
    }

    if (name === 'modify_reservation') {
      const { reservation_id, changes } = input;
      if (context.client_email) {
        const { rows } = await db.query(
          `SELECT r.id FROM reservations r JOIN clients c ON c.id=r.client_id WHERE r.id=$1 AND c.email=$2`,
          [reservation_id, context.client_email]
        );
        if (!rows.length) return { success: false, message: 'Accès refusé ou réservation introuvable.' };
      }
      const { rows } = await db.query(`SELECT statut FROM reservations WHERE id=$1`, [reservation_id]);
      if (!rows.length) return { success: false, message: `Réservation ${reservation_id} introuvable.` };
      if (rows[0].statut === 'annulee') return { success: false, message: 'Impossible de modifier une réservation annulée.' };

      await db.query('BEGIN');
      const updates = []; const params = []; let idx = 1;
      if (changes.date)                { updates.push(`date_evenement=$${idx++}`); params.push(changes.date); }
      if (changes.participants)        { updates.push(`participants=$${idx++}`);   params.push(changes.participants); }
      if (changes.disposition)         { updates.push(`disposition=$${idx++}`);    params.push(changes.disposition); }
      if (changes.notes !== undefined) { updates.push(`notes=$${idx++}`);          params.push(changes.notes); }

      if (updates.length) {
        params.push(reservation_id);
        await db.query(`UPDATE reservations SET ${updates.join(',')} WHERE id=$${idx}`, params);
      }
      if (changes.creneaux) {
        await db.query(`DELETE FROM reservation_creneaux WHERE reservation_id=$1`, [reservation_id]);
        for (const c of changes.creneaux)
          await db.query(`INSERT INTO reservation_creneaux (reservation_id, creneau) VALUES ($1,$2)`, [reservation_id, c]);
      }
      if (changes.catering) {
        const cp = await getCateringPriceMap(db);
        await db.query(`DELETE FROM reservation_catering WHERE reservation_id=$1`, [reservation_id]);
        for (const opt of [...new Set(changes.catering)])
          await db.query(`INSERT INTO reservation_catering (reservation_id, option, prix_unitaire) VALUES ($1,$2,$3)`, [reservation_id, opt, cp[opt] || 0]);
      }
      if (changes.supplements) {
        await db.query(`DELETE FROM reservation_supplements WHERE reservation_id=$1`, [reservation_id]);
        for (const opt of [...new Set(changes.supplements)])
          await db.query(`INSERT INTO reservation_supplements (reservation_id, option, prix_unitaire) VALUES ($1,$2,$3)`, [reservation_id, opt, SUPP_PRICES[opt] || 0]);
      }
      await db.query('COMMIT');
      return { success: true, message: `Réservation ${reservation_id} mise à jour.` };
    }

    if (name === 'cancel_reservation') {
      if (context.client_email) {
        const { rows } = await db.query(
          `SELECT r.id FROM reservations r JOIN clients c ON c.id=r.client_id WHERE r.id=$1 AND c.email=$2`,
          [input.reservation_id, context.client_email]
        );
        if (!rows.length) return { success: false, message: 'Accès refusé ou réservation introuvable.' };
      }
      const { rowCount } = await db.query(
        `UPDATE reservations SET statut='annulee' WHERE id=$1 AND statut != 'annulee'`,
        [input.reservation_id]
      );
      if (!rowCount) return { success: false, message: 'Réservation introuvable ou déjà annulée.' };
      return { success: true, message: `Réservation ${input.reservation_id} annulée.` };
    }

    return { error: `Tool inconnu : ${name}` };
  } catch (err) {
    await db.query('ROLLBACK').catch(() => {});
    console.error(`Tool ${name} error:`, err);
    return { error: err.message };
  } finally {
    db.release();
  }
}

/* ─── Agentic chat loop ─── */
async function runAgentChat(history, context = {}) {
  let response = await anthropic.messages.create({
    model: 'claude-haiku-4-5', max_tokens: 1024,
    system: SYSTEM, tools: TOOLS, messages: history,
  });
  while (response.stop_reason === 'tool_use') {
    const toolUses = response.content.filter(b => b.type === 'tool_use');
    const toolResults = await Promise.all(
      toolUses.map(async tu => ({
        type: 'tool_result', tool_use_id: tu.id,
        content: JSON.stringify(await executeTool(tu.name, tu.input, context)),
      }))
    );
    history.push({ role: 'assistant', content: response.content });
    history.push({ role: 'user', content: toolResults });
    response = await anthropic.messages.create({
      model: 'claude-haiku-4-5', max_tokens: 1024,
      system: SYSTEM, tools: TOOLS, messages: history,
    });
  }
  return response.content.filter(b => b.type === 'text').map(b => b.text).join('\n');
}

async function runAdminChat(messages) {
  const response = await anthropic.messages.create({
    model: 'claude-haiku-4-5', max_tokens: 1024,
    system: ADMIN_SYSTEM, messages,
  });
  return response.content.filter(b => b.type === 'text').map(b => b.text).join('');
}

async function synthesize(text) {
  const elabs = new ElevenLabsClient({ apiKey: process.env.ELEVENLABS_API_KEY });
  return elabs.textToSpeech.convert(
    'EXAVITQu4vr4xnSDxMaL',
    { text: text.slice(0, 500), modelId: 'eleven_multilingual_v2', outputFormat: 'mp3_44100_128' }
  );
}

module.exports = { runAgentChat, runAdminChat, synthesize };
