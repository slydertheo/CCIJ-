/* ── Types partagés CCIJ ─────────────────────────────────────────── */

export interface CateringOption {
  id: string;
  icon: string;
  label: string;
  price: number;
  brochure_name: string | null;
  brochure_data: string | null;
}

export interface Reservation {
  id: string;
  statut: 'en_attente' | 'confirmee' | 'en_cours' | 'facturee' | 'a_facturer' | 'cloturee' | 'relance' | 'annulee';
  type_client: 'externe' | 'interne';
  type_evenement?: string;
  client: {
    nom: string;
    prenom: string;
    societe: string;
    email: string;
    email_contact?: string;
    tel: string;
    adresse?: string;
  };
  adresse_facturation?: string;
  societe_facturation?: string | null;
  date: string;
  creneaux: string[];
  heure_debut?: string | null;
  heure_fin?: string | null;
  participants: number;
  disposition: string;
  catering: string[];
  supplements: string[];
  notes?: string;
  demandes?: string;
  facture_num?: string | null;
  rappel_envoye?: boolean;
  avis_envoye?: boolean;
  rabais_pct?: number;
  creee_le?: string;
  prestataires?: string[];
}

export interface PrixLigne {
  lib: string;
  prix: number;
}

export interface TarifProfil {
  id: number;
  nom: string;
  description?: string;
  remise_pct: number;
  tarif_location_demi?: number | null;
  tarif_location_journee?: number | null;
  tarif_location_soiree?: number | null;
  actif?: boolean;
}
