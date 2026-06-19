/* ── Logique de prix & disponibilités ───────────────────────────── */
import type { Reservation, PrixLigne, TarifProfil } from './types';
import { CRENEAUX, TARIFS, DEFAULT_CATERING_OPTIONS } from './constants';

export function computeOccupations(
  reservations: Reservation[],
  year: number,
  month: number
): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  reservations
    .filter(r => r.statut !== 'annulee')
    .forEach(r => {
      if (!r.date) return;
      const [y, m] = r.date.split('-').map(Number);
      if (y === year && m === month) {
        if (!map[r.date]) map[r.date] = [];
        r.creneaux.forEach(c => { if (!map[r.date].includes(c)) map[r.date].push(c); });
      }
    });
  return map;
}

export function calcPrix(
  data: { creneaux: string[]; disposition: string; participants: number; catering: string[]; supplements: string[] },
  cateringPrices: Record<string, number> = {},
  profil?: TarifProfil | null
): { total: number; lignes: PrixLigne[]; remiseLigne?: PrixLigne } {
  let total = 0;
  const lignes: PrixLigne[] = [];

  const hasMatin  = data.creneaux.includes('matin');
  const hasAprem  = data.creneaux.includes('aprem');
  const hasSoiree = data.creneaux.includes('soiree');

  // Tarifs location : profil peut fixer des tarifs spécifiques
  const tJournee = profil?.tarif_location_journee ?? TARIFS.location.journee;
  const tDemi    = profil?.tarif_location_demi    ?? TARIFS.location.demi_journee;
  const tSoiree  = profil?.tarif_location_soiree  ?? TARIFS.location.soiree;

  let locationSubtotal = 0;
  if (hasMatin && hasAprem) {
    lignes.push({ lib: 'Location salle – Journée complète', prix: tJournee }); locationSubtotal += tJournee;
    if (hasSoiree) {
      lignes.push({ lib: 'Location salle – Soirée', prix: tSoiree }); locationSubtotal += tSoiree;
    }
  } else {
    data.creneaux.forEach(c => {
      const cren = CRENEAUX.find(x => x.id === c);
      if (!cren) return;
      const p = cren.price_key === 'soiree' ? tSoiree : tDemi;
      lignes.push({ lib: `Location salle – ${cren.label}`, prix: p }); locationSubtotal += p;
    });
  }
  total += locationSubtotal;

  const dispPrix = (TARIFS.disposition as Record<string, number>)[data.disposition] ?? 0;
  if (dispPrix > 0) {
    const labels: Record<string, string> = { u: 'En U', classe: 'Salle de classe', cinema: 'Cinéma' };
    lignes.push({ lib: `Supplément disposition – ${labels[data.disposition] ?? data.disposition}`, prix: dispPrix });
    total += dispPrix;
  }

  const catMap: Record<string, number> = {};
  data.catering.forEach(c => { catMap[c] = (catMap[c] ?? 0) + 1; });
  Object.entries(catMap).forEach(([key, qty]) => {
    const ppu = cateringPrices[key] ?? (DEFAULT_CATERING_OPTIONS.find(o => o.id === key)?.price ?? 0);
    const p = ppu * data.participants * qty;
    const label = DEFAULT_CATERING_OPTIONS.find(o => o.id === key)?.label ?? key;
    lignes.push({ lib: `${label} (${data.participants} pers. × CHF ${ppu}${qty > 1 ? ` × ${qty}` : ''})`, prix: p });
    total += p;
  });

  data.supplements.forEach(s => {
    const p = (TARIFS.supplements as Record<string, number>)[s] ?? 0;
    const labels: Record<string, string> = {
      materiel_video: 'Matériel vidéo / Projecteur', paperboard: 'Paperboard',
      wifi_dedie: 'Wi-Fi dédié', visio_conference: 'Visioconférence', accueil_hotes: 'Service (70 CHF/h/pers.)',
    };
    if (p > 0) { lignes.push({ lib: labels[s] ?? s, prix: p }); total += p; }
  });

  // Remise % sur location uniquement (si profil sans tarif fixe)
  let remiseLigne: PrixLigne | undefined;
  const hasTarifFixe = profil && (profil.tarif_location_demi || profil.tarif_location_journee || profil.tarif_location_soiree);
  if (profil && profil.remise_pct > 0 && !hasTarifFixe) {
    const montantRemise = Math.round(locationSubtotal * profil.remise_pct) / 100;
    remiseLigne = { lib: `Remise ${profil.nom} (−${profil.remise_pct}% sur location)`, prix: -montantRemise };
    total -= montantRemise;
  }

  return { total, lignes, remiseLigne };
}
