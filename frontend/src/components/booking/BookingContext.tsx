'use client';
import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import {
  apiFetch, calcPrix, genId, computeOccupations,
  DEFAULT_CATERING_OPTIONS, TYPES_EVT_DEFAUT, SLOT_TIMES, DISP_MAX,
  type Reservation, type CateringOption,
} from '@/lib/data';
import { getRole, getClientUser, ROLES } from '@/lib/auth';
import type { TarifProfil } from '@/lib/types';

export interface BookingState {
  currentRole: string | null;
  router: ReturnType<typeof useRouter>;
  step: number;
  goToStep: (n: number) => void;
  step1Next: () => void;
  step2Next: () => void;
  step3Next: () => void;
  submitReservation: () => Promise<void>;
  isSubmitting: boolean;
  toast: { msg: string; type: 'warn' | 'ok' } | null;
  showToast: (msg: string, type?: 'warn' | 'ok') => void;
  calYear: number; setCalYear: React.Dispatch<React.SetStateAction<number>>;
  calMonth: number; setCalMonth: React.Dispatch<React.SetStateAction<number>>;
  prevMonth: () => void; nextMonth: () => void;
  selectedDate: string | null;
  selectDate: (dateStr: string, blocked: boolean) => void;
  occupations: Record<string, string[]>;
  slots: string[];
  toggleSlot: (id: string) => void;
  selectFullDay: () => void;
  heureDebut: string; heureFin: string;
  handleHeureDebut: (v: string) => void;
  handleHeureFin: (v: string) => void;
  horairesWarn: string;
  disposition: string; setDisp: React.Dispatch<React.SetStateAction<string>>;
  participants: string; setParticipants: React.Dispatch<React.SetStateAction<string>>;
  typeEvt: string; setTypeEvt: React.Dispatch<React.SetStateAction<string>>;
  typesEvt: string[];
  dispCapWarn: string;
  cateringOptions: CateringOption[];
  catering: string[]; toggleCatering: (id: string) => void;
  supplements: string[]; toggleSupplement: (id: string) => void;
  demandes: string; setDemandes: React.Dispatch<React.SetStateAction<string>>;
  societe: string; setSociete: React.Dispatch<React.SetStateAction<string>>;
  email: string; setEmail: React.Dispatch<React.SetStateAction<string>>;
  telephone: string; setTelephone: React.Dispatch<React.SetStateAction<string>>;
  adresse: string; setAdresse: React.Dispatch<React.SetStateAction<string>>;
  prenom: string; setPrenom: React.Dispatch<React.SetStateAction<string>>;
  nom: string; setNom: React.Dispatch<React.SetStateAction<string>>;
  contactEmail: string; setContactEmail: React.Dispatch<React.SetStateAction<string>>;
  societeFactu: string; setSocieteFactu: React.Dispatch<React.SetStateAction<string>>;
  adresseFactu: string; setAdresseFactu: React.Dispatch<React.SetStateAction<string>>;
  factuSame: boolean; setFactuSame: React.Dispatch<React.SetStateAction<boolean>>;
  description: string; setDescription: React.Dispatch<React.SetStateAction<string>>;
  prixTotal: number;
  prixLignes: { lib: string; prix: number }[];
  remiseLigne?: { lib: string; prix: number };
  cateringPrices: Record<string, number>;
  pricingData: { creneaux: string[]; disposition: string; participants: number; catering: string[]; supplements: string[] };
  profils: TarifProfil[];
  selectedProfil: TarifProfil | null;
  setSelectedProfil: (p: TarifProfil | null) => void;
  submittedId: string;
  submittedEmail: string;
  allReservations: Reservation[];
  authModal: boolean;
  setAuthModal: (v: boolean) => void;
  setCurrentRole: (role: string | null) => void;
  fillFromClientUser: () => void;
}

const BookingContext = createContext<BookingState | null>(null);

export function BookingProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [currentRole, setCurrentRole] = useState<string | null>(null);
  useEffect(() => {
    const role = getRole();
    const effectiveRole = role || (getClientUser() ? 'client' : null);
    setCurrentRole(effectiveRole);
    if (effectiveRole && effectiveRole !== 'client') router.replace(ROLES[effectiveRole].page);
  }, [router]);

  const [step, setStepNum] = useState(1);
  const [calYear, setCalYear] = useState(() => new Date().getFullYear());
  const [calMonth, setCalMonth] = useState(() => new Date().getMonth() + 1);
  const [selectedDate, setDate] = useState<string | null>(null);
  const [slots, setSlots] = useState<string[]>([]);
  const [heureDebut, setHeureDebut] = useState('');
  const [heureFin, setHeureFin] = useState('');
  const [disposition, setDisp] = useState('u');
  const [catering, setCatering] = useState<string[]>([]);
  const [supplements, setSupplements] = useState<string[]>([]);
  const [participants, setParticipants] = useState('');
  const [typeEvt, setTypeEvt] = useState('');
  const [demandes, setDemandes] = useState('');
  const [societe, setSociete] = useState('');
  const [email, setEmail] = useState('');
  const [telephone, setTelephone] = useState('');
  const [adresse, setAdresse] = useState('');
  const [prenom, setPrenom] = useState('');
  const [nom, setNom] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [societeFactu, setSocieteFactu] = useState('');
  const [adresseFactu, setAdresseFactu] = useState('');
  const [factuSame, setFactuSame] = useState(false);
  const [description, setDescription] = useState('');
  const [occupations, setOccupations] = useState<Record<string, string[]>>({});
  const [cateringOptions, setCateringOptions] = useState<CateringOption[]>(DEFAULT_CATERING_OPTIONS);
  const [typesEvt, setTypesEvt] = useState<string[]>(TYPES_EVT_DEFAUT);
  const [allReservations, setAllReservations] = useState<Reservation[]>([]);
  const [submittedId, setSubmittedId] = useState('');
  const [submittedEmail, setSubmittedEmail] = useState('');
  const [authModal, setAuthModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'warn' | 'ok' } | null>(null);
  const [horairesWarn, setHorairesWarn] = useState('');
  const [profils, setProfils] = useState<TarifProfil[]>([]);
  const [selectedProfil, setSelectedProfil] = useState<TarifProfil | null>(null);

  useEffect(() => {
    apiFetch<TarifProfil[]>('/profils').then(setProfils).catch(() => {});
    apiFetch<Reservation[]>('/reservations').then(setAllReservations).catch(() => {});
    apiFetch<{ types_evenement?: string; catering_options?: string }>('/config').then(cfg => {
      if (cfg.types_evenement) { try { setTypesEvt(JSON.parse(cfg.types_evenement)); } catch {} }
      if (cfg.catering_options) {
        try {
          const opts = Array.isArray(cfg.catering_options)
            ? cfg.catering_options
            : JSON.parse(cfg.catering_options as unknown as string);
          if (Array.isArray(opts) && opts.length) setCateringOptions(opts);
        } catch {}
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    setOccupations(computeOccupations(allReservations, calYear, calMonth));
  }, [allReservations, calYear, calMonth]);

  const showToast = useCallback((msg: string, type: 'warn' | 'ok' = 'warn') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const cateringPrices = Object.fromEntries(cateringOptions.map(o => [o.id, o.price]));
  const pricingData = { creneaux: slots, disposition, participants: parseInt(participants) || 1, catering, supplements };
  const { total: prixTotal, lignes: prixLignes, remiseLigne } = slots.length
    ? calcPrix(pricingData, cateringPrices, selectedProfil)
    : { total: 0, lignes: [], remiseLigne: undefined };

  function syncHoraires(s: string[]) {
    const a = s.filter(x => SLOT_TIMES[x]);
    if (!a.length) { setHeureDebut(''); setHeureFin(''); return; }
    setHeureDebut(a.map(x => SLOT_TIMES[x][0]).sort()[0]);
    setHeureFin(a.map(x => SLOT_TIMES[x][1]).sort().reverse()[0]);
  }

  function toggleSlot(id: string) {
    const next = slots.includes(id) ? slots.filter(s => s !== id) : [...slots, id];
    setSlots(next); syncHoraires(next);
  }

  function selectFullDay() {
    const occ = occupations[selectedDate ?? ''] ?? [];
    const allSel = ['matin', 'aprem'].every(s => slots.includes(s));
    const next = allSel
      ? slots.filter(s => s === 'soiree')
      : [...new Set([...slots, ...['matin', 'aprem'].filter(s => !occ.includes(s))])];
    setSlots(next); syncHoraires(next);
  }

  function selectDate(dateStr: string, blocked: boolean) {
    if (blocked) return;
    setDate(dateStr); setSlots([]); setHeureDebut(''); setHeureFin(''); setHorairesWarn('');
  }

  function handleHeureDebut(v: string) {
    setHeureDebut(v);
    setHorairesWarn(v && heureFin && v >= heureFin ? "L'heure de fin doit être après l'heure de début." : '');
  }

  function handleHeureFin(v: string) {
    setHeureFin(v);
    setHorairesWarn(heureDebut && v && heureDebut >= v ? "L'heure de fin doit être après l'heure de début." : '');
  }

  function goToStep(n: number) { setStepNum(n); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  function prevMonth() { if (calMonth === 1) { setCalYear(y => y - 1); setCalMonth(12); } else setCalMonth(m => m - 1); }
  function nextMonth() { if (calMonth === 12) { setCalYear(y => y + 1); setCalMonth(1); } else setCalMonth(m => m + 1); }

  function step1Next() {
    if (!selectedDate) return void showToast('Veuillez sélectionner une date.');
    const today0 = new Date(); today0.setHours(0,0,0,0);
    if (new Date(selectedDate + 'T00:00:00') < today0) return void showToast('Impossible de réserver une date passée.');
    if (!slots.length) return void showToast('Veuillez choisir au moins un créneau.');
    if (heureDebut && heureFin && heureDebut >= heureFin) return void showToast("L'heure de fin doit être après l'heure de début.");
    if (!typeEvt) return void showToast('Veuillez sélectionner un type de réservation.');
    if (!participants) return void showToast('Veuillez indiquer le nombre de participants.');
    const nbVal = parseInt(participants) || 0;
    const max = DISP_MAX[disposition] ?? 80;
    if (nbVal > max) return void showToast(`Nombre de participants > capacité de la disposition (max ${max} pers.)`);
    goToStep(2);
  }

  function step2Next() {
    if (!catering.length && !supplements.length && !demandes.trim())
      return void showToast('Veuillez sélectionner au moins une prestation, un supplément ou une demande particulière.');
    goToStep(3);
  }

  function step3Next() {
    const required: [string, string][] = [[societe, "Nom de l'entreprise"], [email, 'Email'], [adresse, 'Adresse'],
      [telephone, 'Téléphone'], [prenom, 'Prénom'], [nom, 'Nom'], [adresseFactu, 'Adresse de facturation']];
    for (const [v, label] of required) if (!v.trim()) return void showToast(`Veuillez remplir : ${label}`);
    goToStep(4);
  }

  function fillFromClientUser() {
    const u = getClientUser();
    if (!u) return;
    if (u.prenom)  setPrenom(u.prenom);
    if (u.nom)     setNom(u.nom);
    if (u.email)   { setEmail(u.email); setContactEmail(''); }
    if (u.societe) setSociete(u.societe);
    if (u.tel)     setTelephone(u.tel);
    if (u.adresse) { setAdresse(u.adresse); setAdresseFactu(u.adresse); setSocieteFactu(u.societe ?? ''); }
  }

  async function submitReservation() {
    const clientUser = getClientUser();
    const role = getRole();
    if (!clientUser && role !== 'client') {
      setAuthModal(true);
      return;
    }
    setIsSubmitting(true);
    const reservation = {
      id: genId(allReservations), statut: 'en_attente', type_client: 'externe', type_evenement: typeEvt,
      client: { nom, prenom, societe, email, email_contact: contactEmail, tel: telephone, adresse },
      adresse_facturation: adresseFactu, societe_facturation: societeFactu || null,
      date: selectedDate!, creneaux: [...slots], heure_debut: heureDebut || null, heure_fin: heureFin || null,
      participants: parseInt(participants) || 1, disposition, catering: [...catering], supplements: [...supplements],
      notes: description, demandes, facture_num: null, rappel_envoye: false, avis_envoye: false,
      profil_id: selectedProfil?.id ?? null,
      creee_le: new Date().toISOString().slice(0, 10),
    };
    try { await apiFetch('/reservations', { method: 'POST', body: reservation }); } catch {}
    setSubmittedId(reservation.id); setSubmittedEmail(email); setIsSubmitting(false); goToStep(5);
  }

  const dispCapWarn = (() => {
    const nb = parseInt(participants) || 0; const max = DISP_MAX[disposition] ?? 80;
    return nb > max ? `⚠ La disposition ${disposition === 'u' ? 'En U' : disposition === 'classe' ? 'Salle de classe' : 'Cinéma'} accueille au maximum ${max} personnes.` : '';
  })();

  return (
    <BookingContext.Provider value={{
      currentRole, setCurrentRole, router, step, goToStep, step1Next, step2Next, step3Next, submitReservation, isSubmitting, fillFromClientUser,
      toast, showToast,
      calYear, setCalYear, calMonth, setCalMonth, prevMonth, nextMonth,
      selectedDate, selectDate, occupations,
      slots, toggleSlot, selectFullDay,
      heureDebut, heureFin, handleHeureDebut, handleHeureFin, horairesWarn,
      disposition, setDisp, participants, setParticipants, typeEvt, setTypeEvt, typesEvt, dispCapWarn, cateringOptions,
      catering, toggleCatering: id => setCatering(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]),
      supplements, toggleSupplement: id => setSupplements(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]),
      demandes, setDemandes,
      societe, setSociete, email, setEmail, telephone, setTelephone, adresse, setAdresse,
      prenom, setPrenom, nom, setNom, contactEmail, setContactEmail,
      societeFactu, setSocieteFactu, adresseFactu, setAdresseFactu, factuSame, setFactuSame,
      description, setDescription,
      prixTotal, prixLignes, remiseLigne, cateringPrices, pricingData,
      profils, selectedProfil, setSelectedProfil,
      submittedId, submittedEmail, allReservations,
      authModal, setAuthModal,
    }}>
      {children}
    </BookingContext.Provider>
  );
}

export function useBooking(): BookingState {
  const ctx = useContext(BookingContext);
  if (!ctx) throw new Error('useBooking must be used within BookingProvider');
  return ctx;
}
