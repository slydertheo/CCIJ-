/* ── Constantes métier CCIJ ──────────────────────────────────────── */
import type { CateringOption } from './types';

export const DEFAULT_CATERING_OPTIONS: CateringOption[] = [
  { id: 'cafe_accueil',       icon: '☕', label: "Café d'accueil",    price: 5,  brochure_name: null, brochure_data: null },
  { id: 'pause_cafe',         icon: '🫖', label: 'Pause café',         price: 8,  brochure_name: null, brochure_data: null },
  { id: 'petit_dejeuner',     icon: '🥐', label: 'Petit-déjeuner',     price: 15, brochure_name: null, brochure_data: null },
  { id: 'dejeuner_buffet',    icon: '🍽️', label: 'Déjeuner buffet',    price: 38, brochure_name: null, brochure_data: null },
  { id: 'aperitif',           icon: '🍷', label: 'Apéritif',           price: 20, brochure_name: null, brochure_data: null },
  { id: 'cocktail_dinatoire', icon: '🥗', label: 'Cocktail dînatoire', price: 30, brochure_name: null, brochure_data: null },
];

export const CRENEAUX = [
  { id: 'matin',  label: 'Matin',      hours: '07h00 – 13h00', price_key: 'demi_journee' },
  { id: 'aprem',  label: 'Après-midi', hours: '13h00 – 18h00', price_key: 'demi_journee' },
  { id: 'soiree', label: 'Soirée',     hours: '18h00 – 22h00', price_key: 'soiree'       },
] as const;

export const TARIFS = {
  location:    { demi_journee: 250, journee: 350, soiree: 200 },
  disposition: { u: 0, classe: 0, cinema: 40 },
  supplements: {
    materiel_video: 0, paperboard: 0, wifi_dedie: 0,
    visio_conference: 0, accueil_hotes: 140,
  },
} as const;

export const DISP_MAX: Record<string, number> = { u: 21, classe: 21, cinema: 80 };

export const TYPES_EVT_DEFAUT = [
  "Séance d'information", 'Conférence', 'Formation',
  "Réunion d'équipe", 'Atelier', 'Autre',
];

export const MOIS_FR = [
  'Janvier','Février','Mars','Avril','Mai','Juin',
  'Juillet','Août','Septembre','Octobre','Novembre','Décembre',
];

export const JOURS_FR = ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'];

export const SLOT_TIMES: Record<string, [string, string]> = {
  matin:  ['07:00', '13:00'],
  aprem:  ['13:00', '18:00'],
  soiree: ['18:00', '22:00'],
};
