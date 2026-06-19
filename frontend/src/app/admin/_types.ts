/* ── Shared types, constants, and pure helpers for Admin ── */

import { type CateringOption } from '@/lib/data';

/* ── Interfaces ── */
export interface Prestataire {
  id: string; nom: string; type: string; email?: string; tel?: string;
  notes?: string; disponibilite?: string; actif?: boolean;
  indisp_debut?: string; indisp_fin?: string;
}
export interface Thread { id: string; reservation_id?: string | null; prestataire_id?: string | null; sujet?: string; est_direct_prest?: boolean; messages: Msg[]; unread_admin?: number }
export interface Msg { id: string; authorRole?: string; author_role?: string; authorName?: string; author_name?: string; text: string; createdAt?: string; created_at?: string }
export interface JournalEntry {
  id: string; action: string; acteur?: string;
  reservation_id?: string; detail?: string | Record<string, unknown>; cree_le: string
}
export interface Config {
  nom?: string; nom_long?: string; adresse1?: string; adresse2?: string;
  tel?: string; email?: string; site?: string; tva_num?: string;
  banque?: string; iban?: string; bic?: string; delai_paiement?: number;
  types_evenement?: string[]; catering_options?: CateringOption[]
}

/* ── Constants ── */
export const TABS: { id: string; icon: string; label: string; section?: string }[] = [
  { id: 'reservations',  icon: 'Calendar',       label: 'Réservations',   section: 'Gestion' },
  { id: 'facturation',   icon: 'FileText',        label: 'Facturation' },
  { id: 'calendrier',    icon: 'CalendarDays',    label: 'Calendrier' },
  { id: 'communication', icon: 'MessageSquare',   label: 'Communication' },
  { id: 'prestataires',  icon: 'Briefcase',       label: 'Prestataires' },
  { id: 'analytique',    icon: 'BarChart',        label: 'Analytique' },
  { id: 'parametres',    icon: 'Settings',        label: 'Paramètres' },
  { id: 'journal',       icon: 'ClipboardList',   label: "Journal d'audit" },
];

export const STATUT_CONFIG: Record<string, { label: string; color: string }> = {
  en_attente: { label: 'À confirmer',  color: '#f59e0b' },
  confirmee:  { label: 'Confirmée',    color: '#22c55e' },
  en_cours:   { label: 'En cours',     color: '#3b82f6' },
  facturee:   { label: 'Facturée',       color: '#B5121B' },
  a_facturer: { label: 'À facturer',     color: '#8b5cf6' },
  cloturee:   { label: 'Clôturée (payée)', color: '#94a3b8' },
  relance:    { label: 'Relancée',       color: '#f97316' },
  annulee:    { label: 'Annulée',        color: '#ef4444' },
};

export const SLOT_LABEL: Record<string, string> = { matin: 'Matin', aprem: 'Après-midi', soiree: 'Soirée' };
const SLOT_ORDER_MAP: Record<string, number> = { matin: 1, aprem: 2, soiree: 3 };
export function sortCreneaux(creneaux: string[]): string[] {
  return [...creneaux].sort((a, b) => (SLOT_ORDER_MAP[a] ?? 9) - (SLOT_ORDER_MAP[b] ?? 9));
}
export const DISP_LABEL: Record<string, string> = { u: 'En U', classe: 'Classe', cinema: 'Cinéma', theatre: 'Théâtre', cocktail: 'Cocktail' };
export const MOIS_COURT = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'];

export const INTERNE_SUPPLEMENTS = [
  { val: 'materiel_video',   label: 'Matériel vidéo / Projecteur + écran', price: 'Inclus',          ok: true },
  { val: 'paperboard',       label: 'Paperboard / Tableau blanc',           price: 'Inclus',          ok: true },
  { val: 'wifi_dedie',       label: 'Wi-Fi dédié haute performance',        price: 'Inclus',          ok: true },
  { val: 'visio_conference', label: 'Système de visioconférence',           price: 'Inclus',          ok: true },
  { val: 'accueil_hotes',    label: 'Service (70 CHF/h/pers.)',  price: '140 CHF /2h', ok: false },
];

export const JOURNAL_CHIP: Record<string, { label: string; bg: string; color: string }> = {
  'reservation:created':   { label: 'Créée',          bg: '#dcfce7', color: '#166534' },
  'reservation:updated':   { label: 'Modifiée',        bg: '#fef9c3', color: '#854d0e' },
  'reservation:cancelled': { label: 'Annulée',         bg: '#fee2e2', color: '#991b1b' },
  'config:updated':        { label: 'Config',          bg: '#dbeafe', color: '#1e40af' },
  'prestataire:created':   { label: 'Prest. ajouté',   bg: '#ede9fe', color: '#5b21b6' },
  'prestataire:updated':   { label: 'Prest. modifié',  bg: '#fce7f3', color: '#9d174d' },
  'prestataire:deleted':   { label: 'Prest. supprimé', bg: '#fee2e2', color: '#991b1b' },
};

export const DETAIL_SKIP = new Set(['catering_options', 'brochure_data', 'brochure_name']);
export const DETAIL_LABELS: Record<string, string> = {
  date: 'date', statut: 'statut', participants: 'pers.', type_evenement: 'type',
  disposition: 'disp.', client: 'client', societe: 'société', email: 'email',
  creneaux: 'créneaux', nom: 'nom', prenom: 'prénom', adresse: 'adresse'
};

/* ── Pure helpers ── */
export function toDateStr(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function addMonths(y: number, m: number, n: number): [number, number] {
  let mm = m + n; let yy = y;
  while (mm > 12) { mm -= 12; yy++; }
  while (mm < 1)  { mm += 12; yy--; }
  return [yy, mm];
}
export function daysInMonth(y: number, m: number) { return new Date(y, m, 0).getDate(); }
export function firstDayOfWeek(y: number, m: number) { const d = new Date(y, m - 1, 1).getDay(); return d === 0 ? 6 : d - 1; }
export function genFactureNum() { return `FAC-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9000) + 1000)}`; }
export function getHoraireRange(creneaux: string[]): { min: string; max: string } {
  const starts: Record<string, string> = { matin: '07:00', aprem: '13:00', soiree: '18:00' };
  const ends:   Record<string, string> = { matin: '13:00', aprem: '18:00', soiree: '22:00' };
  const sel = ['matin', 'aprem', 'soiree'].filter(k => creneaux.includes(k));
  if (!sel.length) return { min: '07:00', max: '22:00' };
  return { min: starts[sel[0]], max: ends[sel[sel.length - 1]] };
}
export function fmtDetail(d: string | Record<string, unknown> | undefined | null): string {
  if (!d) return '—';
  let obj: Record<string, unknown> | null = null;
  if (typeof d === 'string') {
    try { obj = JSON.parse(d); } catch { return d.length > 180 ? d.slice(0, 180) + '…' : d; }
  } else { obj = d; }
  if (!obj || typeof obj !== 'object') return String(obj ?? d);
  return Object.entries(obj)
    .filter(([k]) => !DETAIL_SKIP.has(k))
    .slice(0, 7)
    .map(([k, v]) => {
      const label = DETAIL_LABELS[k] ?? k;
      if (typeof v === 'object' && v !== null) return null;
      return `${label}: ${v}`;
    })
    .filter(Boolean)
    .join(' · ');
}
