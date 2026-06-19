'use client';

import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import {
  apiFetch, formatDate, formatMoney, calcPrix, computeOccupations,
  DEFAULT_CATERING_OPTIONS, type Reservation,
} from '@/lib/data';
import { getLogin, guard } from '@/lib/auth';
import {
  type Prestataire, type Thread, type JournalEntry, type Config, type Msg,
  toDateStr, genFactureNum, getHoraireRange, firstDayOfWeek, daysInMonth,
  MOIS_COURT, SLOT_LABEL,
} from './_types';

/* ── Context value shape ── */
export interface AdminContextValue {
  /* Auth */
  login: string | null;
  router: ReturnType<typeof useRouter>;
  /* Tab */
  activeTab: string;
  setActiveTab: (t: string) => void;
  /* Core data */
  reservations: Reservation[];
  prestataires: Prestataire[];
  threads: Thread[];
  journal: JournalEntry[];
  setJournal: React.Dispatch<React.SetStateAction<JournalEntry[]>>;
  config: Config;
  loading: boolean;
  /* Computed */
  todayStr: string;
  active: Reservation[];
  pending: Reservation[];
  confirmed: Reservation[];
  facturee: Reservation[];
  caTotal: number;
  unreadCount: number;
  getTotal: (r: Reservation) => number;
  filteredRes: Reservation[];
  monthCounts: number[];
  maxMonth: number;
  slotCounts: Record<string, number>;
  occupations: ReturnType<typeof computeOccupations>;
  /* Filter state */
  sortMode: 'asc' | 'desc'; setSortMode: (m: 'asc' | 'desc') => void;
  viewFilter: string; setViewFilter: (v: string) => void;
  filterStatut: string; setFilterStatut: (v: string) => void;
  filterType: string; setFilterType: (v: string) => void;
  filterDate: string; setFilterDate: (v: string) => void;
  filterSearch: string; setFilterSearch: (v: string) => void;
  /* UI */
  avatarMenuOpen: boolean; setAvatarMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  /* Modals */
  detailRes: Reservation | null; setDetailRes: (r: Reservation | null) => void;
  choiceModal: boolean; setChoiceModal: (v: boolean) => void;
  creneauModal: boolean; setCreneauModal: (v: boolean) => void;
  externeModal: boolean; setExterneModal: (v: boolean) => void;
  showAddPrest: boolean; setShowAddPrest: (v: boolean) => void;
  editPrest: Prestataire | null; setEditPrest: (p: Prestataire | null) => void;
  /* Calendar */
  calYear: number; setCalYear: (y: number) => void;
  calMonth: number; setCalMonth: (m: number) => void;
  calSelected: string | null; setCalSelected: (s: string | null) => void;
  renderCalendarGrid: () => React.ReactNode[];
  /* Communication */
  activeThread: string | null; setActiveThread: (id: string | null) => void;
  currentThread: Thread | null;
  msgInput: string; setMsgInput: (v: string) => void;
  sendAdminMsg: (threadId?: string) => void;
  createDirectThread: (prestId: string, sujet: string) => Promise<string>;
  /* Params */
  cfgForm: Config; setCfgForm: React.Dispatch<React.SetStateAction<Config>>;
  cfgSaved: boolean;
  typesEvt: string[]; setTypesEvt: React.Dispatch<React.SetStateAction<string[]>>;
  newTypeEvt: string; setNewTypeEvt: (v: string) => void;
  editingTypeIdx: number | null; setEditingTypeIdx: (i: number | null) => void;
  editingTypeVal: string; setEditingTypeVal: (v: string) => void;
  newCateringOpt: { icon: string; label: string; price: string };
  setNewCateringOpt: React.Dispatch<React.SetStateAction<{ icon: string; label: string; price: string }>>;
  editingCatIdx: number | null; setEditingCatIdx: (i: number | null) => void;
  editingCatVal: { icon: string; label: string; price: string };
  setEditingCatVal: React.Dispatch<React.SetStateAction<{ icon: string; label: string; price: string }>>;
  /* Journal filter */
  journalFilter: string; setJournalFilter: (v: string) => void;
  journalSearch: string; setJournalSearch: (v: string) => void;
  /* Créneau modal */
  creneauStep: 1 | 2; setCreneauStep: (s: 1 | 2) => void;
  creneauError: string; setCreneauError: (v: string) => void;
  creneauForm: CreneauForm; setCreneauForm: React.Dispatch<React.SetStateAction<CreneauForm>>;
  /* Externe modal */
  externeStep: 1 | 2 | 3; setExterneStep: (s: 1 | 2 | 3) => void;
  externeError: string; setExterneError: (v: string) => void;
  externeForm: ExterneForm; setExterneForm: React.Dispatch<React.SetStateAction<ExterneForm>>;
  /* Prestataire form */
  prestForm: Partial<Prestataire>; setPrestForm: React.Dispatch<React.SetStateAction<Partial<Prestataire>>>;
  prestFormError: string; setPrestFormError: (v: string) => void;
  /* IA */
  iaOpen: boolean; setIaOpen: React.Dispatch<React.SetStateAction<boolean>>;
  iaMsgs: IaMsg[]; setIaMsgs: React.Dispatch<React.SetStateAction<IaMsg[]>>;
  iaInput: string; setIaInput: (v: string) => void;
  sendIaMsg: () => void;
  /* Pre-billing */
  preBillRes: Reservation | null; setPreBillRes: (r: Reservation | null) => void;
  /* Handlers */
  refreshAll: () => Promise<void>;
  doAction: (id: string, action: string) => Promise<void>;
  sendRappelJ7: (id: string) => Promise<void>;
  setResRabais: (id: string, pct: number) => Promise<void>;
  saveConfig: () => Promise<void>;
  saveTypesEvt: () => Promise<void>;
  savePrest: () => Promise<void>;
  deletePrest: (id: string) => Promise<void>;
  closeCreneauModal: () => void;
  creneauNextStep: () => void;
  submitCreneauInterne: () => Promise<void>;
  closeExterneModal: () => void;
  externeNextStep: () => void;
  submitExterneReservation: () => Promise<void>;
  openPlanning: () => void;
}

export interface CreneauForm {
  titre: string; date: string; creneaux: string[]; participants: number;
  responsable: string; disposition: string; typeEvt: string;
  heureDebut: string; heureFin: string; notes: string;
  catering: string[]; supplements: string[];
}
export interface ExterneForm {
  date: string; creneaux: string[]; participants: number; typeEvt: string;
  disposition: string; heureDebut: string; heureFin: string;
  catering: string[]; supplements: string[]; demandes: string;
  societe: string; prenom: string; nom: string; email: string;
  emailContact: string; tel: string; adresse: string;
  adresseFacturation: string; societeFacturation: string;
  billingSame: boolean; notes: string;
}
export interface IaMsg { role: 'user' | 'bot'; text: string; html?: boolean }

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [login, setLogin] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('reservations');
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [prestataires, setPrestataires] = useState<Prestataire[]>([]);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [journal, setJournal] = useState<JournalEntry[]>([]);
  const [config, setConfig] = useState<Config>({});
  const [loading, setLoading] = useState(true);

  const [sortMode, setSortMode] = useState<'asc' | 'desc'>('asc');
  const [viewFilter, setViewFilter] = useState('all');
  const [filterStatut, setFilterStatut] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterSearch, setFilterSearch] = useState('');

  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const [detailRes, setDetailRes] = useState<Reservation | null>(null);
  const [preBillRes, setPreBillRes] = useState<Reservation | null>(null);
  const [choiceModal, setChoiceModal] = useState(false);
  const [creneauModal, setCreneauModal] = useState(false);
  const [externeModal, setExterneModal] = useState(false);
  const [showAddPrest, setShowAddPrest] = useState(false);
  const [editPrest, setEditPrest] = useState<Prestataire | null>(null);

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const [calYear, setCalYear] = useState(today.getFullYear());
  const [calMonth, setCalMonth] = useState(today.getMonth() + 1);
  const [calSelected, setCalSelected] = useState<string | null>(null);

  const [activeThread, setActiveThread] = useState<string | null>(null);
  const [msgInput, setMsgInput] = useState('');

  const [iaOpen, setIaOpen] = useState(false);
  const [iaMsgs, setIaMsgs] = useState<IaMsg[]>([{ role: 'bot', text: 'Bonjour ! Je suis votre assistant IA. Tapez une question pour démarrer.' }]);
  const [iaInput, setIaInput] = useState('');

  const [cfgForm, setCfgForm] = useState<Config>({});
  const [cfgSaved, setCfgSaved] = useState(false);
  const [typesEvt, setTypesEvt] = useState<string[]>([]);
  const [newTypeEvt, setNewTypeEvt] = useState('');
  const [editingTypeIdx, setEditingTypeIdx] = useState<number | null>(null);
  const [editingTypeVal, setEditingTypeVal] = useState('');
  const [newCateringOpt, setNewCateringOpt] = useState({ icon: '🍽️', label: '', price: '' });
  const [editingCatIdx, setEditingCatIdx] = useState<number | null>(null);
  const [editingCatVal, setEditingCatVal] = useState({ icon: '', label: '', price: '' });

  const [journalFilter, setJournalFilter] = useState('');
  const [journalSearch, setJournalSearch] = useState('');

  const [creneauStep, setCreneauStep] = useState<1 | 2>(1);
  const [creneauError, setCreneauError] = useState('');
  const defaultCreneauForm: CreneauForm = { titre: '', date: '', creneaux: [], participants: 10, responsable: '', disposition: 'u', typeEvt: '', heureDebut: '', heureFin: '', notes: '', catering: [], supplements: [] };
  const [creneauForm, setCreneauForm] = useState<CreneauForm>(defaultCreneauForm);

  const [externeStep, setExterneStep] = useState<1 | 2 | 3>(1);
  const [externeError, setExterneError] = useState('');
  const defaultExterneForm: ExterneForm = { date: '', creneaux: [], participants: 10, typeEvt: '', disposition: 'u', heureDebut: '', heureFin: '', catering: [], supplements: [], demandes: '', societe: '', prenom: '', nom: '', email: '', emailContact: '', tel: '', adresse: '', adresseFacturation: '', societeFacturation: '', billingSame: false, notes: '' };
  const [externeForm, setExterneForm] = useState<ExterneForm>(defaultExterneForm);

  const [prestForm, setPrestForm] = useState<Partial<Prestataire>>({ type: 'traiteur', disponibilite: 'disponible', indisp_debut: '', indisp_fin: '' });
  const [prestFormError, setPrestFormError] = useState('');

  const refreshThreads = useCallback(() => {
    apiFetch<Thread[]>('/threads').then(d => { if (Array.isArray(d)) setThreads(d); }).catch(() => {});
  }, []);

  const refreshAll = useCallback(async () => {
    try {
      const [res, prest, thr, cfg] = await Promise.all([
        apiFetch<Reservation[]>('/reservations').catch(() => []),
        apiFetch<Prestataire[]>('/prestataires').catch(() => []),
        apiFetch<Thread[]>('/threads').catch(() => []),
        apiFetch<Config>('/config').catch(() => ({})),
      ]);
      setReservations(Array.isArray(res) ? res : []);
      setPrestataires(Array.isArray(prest) ? prest : []);
      setThreads(Array.isArray(thr) ? thr : []);
      if (cfg && typeof cfg === 'object') {
        setConfig(cfg as Config);
        setCfgForm(cfg as Config);
        if (Array.isArray((cfg as Config).types_evenement)) {
          setTypesEvt((cfg as Config).types_evenement!);
        } else if (typeof (cfg as Config).types_evenement === 'string') {
          const str = (cfg as unknown as Record<string, string>).types_evenement;
          try {
            const p = JSON.parse(str);
            if (Array.isArray(p)) setTypesEvt(p);
          } catch {
            const arr = str.split(',').map((s: string) => s.trim()).filter(Boolean);
            if (arr.length) setTypesEvt(arr);
          }
        }
      }
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    const redir = guard(['admin']);
    if (redir) { router.replace(redir); return; }
    setLogin(getLogin());
    refreshAll();
    apiFetch<{ entries: JournalEntry[] }>('/journal')
      .then(d => { const arr = Array.isArray((d as unknown as { entries?: unknown }).entries) ? (d as unknown as { entries: JournalEntry[] }).entries : []; setJournal(arr); })
      .catch(e => { console.warn('[journal]', e?.message); setJournal([]); });
  }, [router, refreshAll]);

  /* ── Computed ── */
  const todayStr = toDateStr(today);
  const active = reservations.filter(r => r.statut !== 'annulee');
  const pending = reservations.filter(r => r.statut === 'en_attente');
  const confirmed = reservations.filter(r => r.statut === 'confirmee');
  const facturee = reservations.filter(r => r.statut === 'facturee');
  const unreadCount = threads.reduce((s, t) => s + (t.unread_admin ?? 0), 0);

  const getTotal = useCallback((r: Reservation): number => {
    const catOpts = Array.isArray(config.catering_options) ? config.catering_options : DEFAULT_CATERING_OPTIONS;
    const cateringPrices: Record<string, number> = {};
    catOpts.forEach(o => { cateringPrices[o.id] = o.price; });
    const safe = { ...r, creneaux: r.creneaux ?? [], catering: r.catering ?? [], supplements: r.supplements ?? [] };
    const brut = calcPrix(safe, cateringPrices).total;
    const pct = r.rabais_pct ?? 0;
    return pct > 0 ? Math.round(brut * (1 - pct / 100) * 100) / 100 : brut;
  }, [config.catering_options]);

  const caTotal = active.reduce((s, r) => s + getTotal(r), 0);

  const filteredRes = (() => {
    let list = [...reservations];
    if (filterStatut) list = list.filter(r => r.statut === filterStatut);
    if (filterType)   list = list.filter(r => r.type_client === filterType);
    if (filterDate)   list = list.filter(r => r.date === filterDate);
    if (filterSearch) { const s = filterSearch.toLowerCase(); list = list.filter(r => r.id.toLowerCase().includes(s) || (r.client?.nom ?? '').toLowerCase().includes(s) || (r.client?.societe ?? '').toLowerCase().includes(s)); }
    if (viewFilter === 'facturee')   list = list.filter(r => r.statut === 'facturee');
    if (viewFilter === 'passees')    list = list.filter(r => r.date < todayStr);
    if (viewFilter === 'urgences')    list = list.filter(r => r.statut === 'en_attente' || r.statut === 'confirmee');
    if (sortMode === 'asc')  list.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    if (sortMode === 'desc') list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    return list;
  })();

  const monthCounts = Array.from({ length: 12 }, (_, i) => {
    const m = String(i + 1).padStart(2, '0');
    return reservations.filter(r => r.date?.slice(5, 7) === m && r.statut !== 'annulee').length;
  });
  const maxMonth = Math.max(...monthCounts, 1);
  const slotCounts: Record<string, number> = {};
  reservations.forEach(r => r.creneaux?.forEach(c => { slotCounts[c] = (slotCounts[c] || 0) + 1; }));

  const occupations = computeOccupations(reservations, calYear, calMonth);

  const currentThread = threads.find(t => (t.reservation_id ?? t.id) === activeThread) ?? null;

  const SLOT_ORDER = ['matin', 'aprem', 'soiree'];
  const SLOT_HOURS: Record<string, string> = { matin: '07h–13h', aprem: '13h–18h', soiree: '18h–22h' };
  const SLOT_LBL:   Record<string, string> = { matin: 'Matin',   aprem: 'Après-midi', soiree: 'Soirée' };
  const STATUT_COLORS: Record<string, string> = { en_attente: '#f59e0b', confirmee: '#22c55e', en_cours: '#3b82f6', facturee: '#B5121B', a_facturer: '#8b5cf6', cloturee: '#94a3b8', relance: '#f97316', annulee: '#ef4444' };

  function renderCalendarGrid(): React.ReactNode[] {
    const cells: React.ReactNode[] = [];
    const firstDay = firstDayOfWeek(calYear, calMonth);
    const totalDays = daysInMonth(calYear, calMonth);
    for (let i = 0; i < firstDay; i++) cells.push(<div key={`e${i}`} />);
    for (let d = 1; d <= totalDays; d++) {
      const ds = `${calYear}-${String(calMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayRes = reservations
        .filter(r => r.date === ds && r.statut !== 'annulee')
        .sort((a, b) => {
          const aFirst = SLOT_ORDER.indexOf((a.creneaux ?? [])[0] ?? '') ;
          const bFirst = SLOT_ORDER.indexOf((b.creneaux ?? [])[0] ?? '');
          return (aFirst < 0 ? 9 : aFirst) - (bFirst < 0 ? 9 : bFirst);
        });
      const isToday = ds === todayStr;
      const isSel = ds === calSelected;
      const occ = (occupations[ds] ?? []).length;
      const bg = occ === 0 ? '#d4f4e0' : occ === 1 ? '#fdf2d6' : '#fde8e8';
      const isPastDay = ds < todayStr;
      const isFull = ['matin', 'aprem'].every(s => (occupations[ds] ?? []).includes(s));
      cells.push(
        <div key={ds} onClick={() => setCalSelected(isSel ? null : ds)}
          style={{ border: `2px solid ${isSel ? '#B5121B' : isToday ? '#e74c3c' : 'transparent'}`, borderRadius: 6, padding: '.35rem', cursor: 'pointer', background: bg, minHeight: 105, position: 'relative' }}>
          <div style={{ fontWeight: isToday ? 900 : 700, fontSize: '.78rem', color: isToday ? '#B5121B' : 'inherit', marginBottom: 2 }}>{d}</div>
          {dayRes.map(r => {
            const org = r.client?.societe || `${r.client?.prenom || ''} ${r.client?.nom || ''}`.trim();
            const sortedCrx = [...(r.creneaux ?? [])].sort((a, b) => SLOT_ORDER.indexOf(a) - SLOT_ORDER.indexOf(b));
            const crx = sortedCrx.map(c => SLOT_LBL[c] ?? c).join(' + ');
            const hrs = r.heure_debut && r.heure_fin ? `${r.heure_debut}–${r.heure_fin}` : sortedCrx.map(c => SLOT_HOURS[c]).filter(Boolean).join(', ');
            const col = STATUT_COLORS[r.statut] ?? '#999';
            return (
              <div key={r.id} onClick={e => { e.stopPropagation(); setDetailRes(r); }}
                style={{ fontSize: '.58rem', borderRadius: 3, padding: '2px 4px', marginTop: 2, overflow: 'hidden', cursor: 'pointer', background: col + '22', borderLeft: `2px solid ${col}` }}>
                <div style={{ fontWeight: 700, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', color: col }}>{org || r.id}</div>
                <div style={{ color: '#374151', opacity: .85 }}>{crx}</div>
                {hrs && <div style={{ color: '#6b7280' }}>{hrs}</div>}
              </div>
            );
          })}
          {!isPastDay && !isFull && (
            <button
              onClick={e => { e.stopPropagation(); setCalSelected(ds); setCreneauForm(f => ({ ...f, date: ds })); setExterneForm(f => ({ ...f, date: ds })); setChoiceModal(true); }}
              style={{ position: 'absolute', bottom: 3, right: 3, width: 19, height: 19, borderRadius: '50%', border: 'none', background: 'rgba(0,0,0,.18)', color: '#fff', cursor: 'pointer', fontSize: '1rem', lineHeight: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
              title="Ajouter une réservation"
            >+</button>
          )}
        </div>
      );
    }
    return cells;
  }

  /* ── Handlers ── */
  async function doAction(id: string, action: string) {
    let update: Partial<Reservation> = {};
    if      (action === 'confirm')   update = { statut: 'confirmee' };
    else if (action === 'bill')      update = { statut: 'facturee', facture_num: genFactureNum() };
    else if (action === 'start')     update = { statut: 'en_cours' };
    else if (action === 'terminate') update = { statut: 'a_facturer' };
    else if (action === 'close')     update = { statut: 'cloturee' };
    else if (action === 'relance')   update = { statut: 'relance' };
    else if (action === 'cancel') {
      if (!confirm(`Annuler la réservation ${id} ?`)) return;
      update = { statut: 'annulee' };
    }
    else if (action === 'refuse') {
      if (!confirm(`Refuser la réservation ${id} ?`)) return;
      update = { statut: 'annulee' };
    }
    await apiFetch(`/reservations/${id}`, { method: 'PUT', body: update });
    setDetailRes(null);
    await refreshAll();
  }

  async function sendRappelJ7(id: string) {
    await apiFetch(`/reservations/${id}/rappel`, { method: 'POST', body: {} });
    await refreshAll();
  }

  async function setResRabais(id: string, pct: number) {
    await apiFetch(`/reservations/${id}/rabais`, { method: 'PATCH', body: { rabais_pct: pct } });
    await refreshAll();
    setDetailRes(prev => prev && prev.id === id ? { ...prev, rabais_pct: pct } : prev);
  }

  async function sendAdminMsg(threadId?: string) {
    const text = msgInput.trim();
    const tid = threadId ?? activeThread;
    if (!tid || !text) return;
    await apiFetch(`/threads/${tid}/messages`, { method: 'POST', body: { authorRole: 'admin', authorName: login ?? 'CJ', text } });
    setMsgInput('');
    refreshThreads();
  }

  async function createDirectThread(prestId: string, sujet: string): Promise<string> {
    const d = await apiFetch<{ id: string }>('/threads', { method: 'POST', body: { prestId, sujet, estDirectPrest: true } });
    refreshThreads();
    return d.id;
  }

  async function saveConfig() {
    await apiFetch('/config', { method: 'PUT', body: cfgForm });
    setCfgSaved(true); setTimeout(() => setCfgSaved(false), 3000);
    await refreshAll();
  }

  async function saveTypesEvt() {
    await apiFetch('/config', { method: 'PUT', body: { ...cfgForm, types_evenement: typesEvt } });
    setCfgSaved(true); setTimeout(() => setCfgSaved(false), 3000);
  }

  async function savePrest() {
    if (!prestForm.nom?.trim()) { setPrestFormError('Le nom est requis.'); return; }
    try {
      if (editPrest) await apiFetch(`/prestataires/${editPrest.id}`, { method: 'PUT', body: prestForm });
      else await apiFetch('/prestataires', { method: 'POST', body: { ...prestForm, id: `PREST-${Date.now()}` } });
      setShowAddPrest(false); setEditPrest(null);
      setPrestForm({ type: 'traiteur', disponibilite: 'disponible', indisp_debut: '', indisp_fin: '' });
      setPrestFormError('');
      await refreshAll();
    } catch (err) {
      setPrestFormError((err as Error).message ?? 'Erreur lors de la sauvegarde.');
    }
  }

  async function deletePrest(id: string) {
    if (!confirm('Supprimer ce prestataire ?')) return;
    await apiFetch(`/prestataires/${id}`, { method: 'DELETE' });
    await refreshAll();
  }

  function closeCreneauModal() {
    setCreneauModal(false); setCreneauStep(1); setCreneauError('');
    setCreneauForm(defaultCreneauForm);
  }

  function creneauNextStep() {
    const { titre, date, creneaux } = creneauForm;
    if (!titre)           { setCreneauError('Le titre est obligatoire.'); return; }
    if (!date)            { setCreneauError('La date est obligatoire.'); return; }
    const today0 = new Date(); today0.setHours(0,0,0,0);
    if (new Date(date + 'T00:00:00') < today0) { setCreneauError('Impossible de créer une réservation sur une date passée.'); return; }
    if (!creneaux.length) { setCreneauError('Veuillez sélectionner au moins un créneau.'); return; }
    const taken = occupations[date] ?? [];
    const conflict = creneaux.filter(c => taken.includes(c));
    if (conflict.length) { setCreneauError(`Créneau(x) déjà réservé(s) ce jour : ${conflict.join(', ')}.`); return; }
    setCreneauError(''); setCreneauStep(2);
  }

  async function submitCreneauInterne() {
    const parts = creneauForm.responsable.trim().split(' ');
    try {
      await apiFetch('/reservations', {
        method: 'POST', body: {
          id: 'INT-' + Date.now(), statut: 'confirmee', type_client: 'interne',
          client: { prenom: parts[0] || 'CCIJ', nom: parts.slice(1).join(' '), societe: creneauForm.titre, email: '', tel: '', adresse: 'CCIJ – Delémont', adresse_facturation: 'CCIJ – Delémont' },
          date: creneauForm.date, creneaux: creneauForm.creneaux, participants: creneauForm.participants,
          disposition: creneauForm.disposition, type_evenement: creneauForm.typeEvt || creneauForm.titre,
          heure_debut: creneauForm.heureDebut || null, heure_fin: creneauForm.heureFin || null,
          catering: creneauForm.catering, supplements: creneauForm.supplements,
          notes: creneauForm.notes || null, demandes: creneauForm.notes || null,
          creee_le: new Date().toISOString().slice(0, 10), rabais_pct: 0,
        },
      });
      closeCreneauModal(); await refreshAll();
    } catch { /* silently fail */ }
  }

  function closeExterneModal() {
    setExterneModal(false); setExterneStep(1); setExterneError('');
    setExterneForm(defaultExterneForm);
  }

  function externeNextStep() {
    if (externeStep === 1) {
      if (!externeForm.date)            { setExterneError('La date est obligatoire.'); return; }
      const today0 = new Date(); today0.setHours(0,0,0,0);
      if (new Date(externeForm.date + 'T00:00:00') < today0) { setExterneError('Impossible de créer une réservation sur une date passée.'); return; }
      if (!externeForm.creneaux.length) { setExterneError('Sélectionnez au moins un créneau.'); return; }
      const taken = occupations[externeForm.date] ?? [];
      const conflict = externeForm.creneaux.filter(c => taken.includes(c));
      if (conflict.length) { setExterneError(`Créneau(x) déjà réservé(s) ce jour : ${conflict.join(', ')}.`); return; }
      if (!externeForm.typeEvt)         { setExterneError("Le type d'événement est obligatoire."); return; }
      setExterneError(''); setExterneStep(2);
    } else if (externeStep === 2) {
      setExterneError(''); setExterneStep(3);
    }
  }

  async function submitExterneReservation() {
    const f = externeForm;
    if (!f.societe)            { setExterneError('Le nom de la société est obligatoire.'); return; }
    if (!f.prenom)             { setExterneError('Le prénom est obligatoire.'); return; }
    if (!f.nom)                { setExterneError('Le nom est obligatoire.'); return; }
    if (!f.email)              { setExterneError("L'email est obligatoire."); return; }
    if (!f.tel)                { setExterneError('Le téléphone est obligatoire.'); return; }
    if (!f.adresse)            { setExterneError("L'adresse est obligatoire."); return; }
    if (!f.adresseFacturation) { setExterneError("L'adresse de facturation est obligatoire."); return; }
    try {
      await apiFetch('/reservations', {
        method: 'POST', body: {
          statut: 'en_attente', type_client: 'externe',
          client: { societe: f.societe, prenom: f.prenom, nom: f.nom, email: f.email, email_contact: f.emailContact || null, tel: f.tel, adresse: f.adresse, adresse_facturation: f.adresseFacturation || f.adresse, societe_facturation: f.societeFacturation || f.societe },
          date: f.date, creneaux: f.creneaux, participants: f.participants,
          type_evenement: f.typeEvt, disposition: f.disposition,
          heure_debut: f.heureDebut || null, heure_fin: f.heureFin || null,
          catering_options: f.catering, supplements: f.supplements,
          notes: f.notes || null, demandes: f.demandes || null,
          creee_le: new Date().toISOString().slice(0, 10),
        },
      });
      closeExterneModal(); await refreshAll();
    } catch { /* silently fail */ }
  }

  function openPlanning() {
    const today2 = new Date().toISOString().slice(0, 10);
    const weekEnd = new Date(); weekEnd.setDate(weekEnd.getDate() + 7);
    const weekEndStr = weekEnd.toISOString().slice(0, 10);

    // Sections
    const cetteWeek = reservations
      .filter(r => r.statut !== 'annulee' && r.statut !== 'cloturee' && r.date >= today2 && r.date <= weekEndStr)
      .sort((a, b) => a.date.localeCompare(b.date)); // croissant (plus proche en premier)

    const enAttente = reservations
      .filter(r => r.statut === 'en_attente')
      .sort((a, b) => a.date.localeCompare(b.date));

    const aFacturer = reservations
      .filter(r => r.statut === 'confirmee')
      .sort((a, b) => a.date.localeCompare(b.date));

    const slotLabel = (c: string) => ({ matin: 'Matin', aprem: 'Après-midi', soiree: 'Soirée' } as Record<string, string>)[c] ?? c;
    const resLink = (r: { id: string }) => `<span data-res-id="${r.id}" style="color:#B5121B;cursor:pointer;text-decoration:underline;">${r.id}</span>`;
    const org = (r: { client?: { societe?: string; prenom?: string; nom?: string } }) => r.client?.societe || `${r.client?.prenom ?? ''} ${r.client?.nom ?? ''}`.trim();

    let html = `<strong>📋 Mon planning — ${new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</strong><br><br>`;

    // 1. Cette semaine en premier
    if (cetteWeek.length) {
      html += `<span style="color:#0369a1">🗓 <strong>Cette semaine (${cetteWeek.length} événement(s))</strong></span><br>`;
      cetteWeek.forEach(r => {
        const slots = (r.creneaux ?? []).map(slotLabel).join(' + ');
        html += `&nbsp;&nbsp;→ ${resLink(r)} · ${formatDate(r.date)} · <em>[${slots}]</em> · ${org(r)}<br>`;
      });
      html += '<br>';
    }

    // 2. À confirmer — URGENT (rouge)
    if (enAttente.length) {
      html += `<span style="color:#B5121B">🔴 <strong>Urgences — À confirmer (${enAttente.length})</strong></span><br>`;
      enAttente.forEach(r => {
        html += `&nbsp;&nbsp;→ ${resLink(r)} · ${org(r)} · <em>${formatDate(r.date)}</em><br>`;
      });
      html += '<br>';
    }

    // 3. À facturer — Attention (orange)
    if (aFacturer.length) {
      html += `<span style="color:#E65100">🟡 <strong>Urgences — À facturer (${aFacturer.length})</strong></span><br>`;
      aFacturer.forEach(r => {
        html += `&nbsp;&nbsp;→ ${resLink(r)} · ${org(r)} · ${formatMoney(getTotal(r))}<br>`;
      });
      html += '<br>';
    }

    if (!enAttente.length && !aFacturer.length && !cetteWeek.length) {
      html += '<span style="color:#16a34a">✅ Aucune action urgente. Tout est en ordre.</span>';
    }

    setIaOpen(true);
    setIaMsgs(prev => [...prev, { role: 'bot', text: html, html: true }]);
  }

  function sendIaMsg() {
    const text = iaInput.trim();
    if (!text) return;
    setIaMsgs(prev => [...prev, { role: 'user', text }]);
    setIaInput('');
    // Construire l'historique complet pour l'IA
    const history = [...iaMsgs, { role: 'user', text }]
      .filter(m => m.role === 'user' || m.role === 'bot')
      .map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text }));
    apiFetch<{ reply?: string }>('/ai/admin-chat', { method: 'POST', body: { messages: history } })
      .then(r => { setIaMsgs(prev => [...prev, { role: 'bot', text: r?.reply ?? 'Pas de réponse disponible.' }]); })
      .catch(() => { setIaMsgs(prev => [...prev, { role: 'bot', text: "L'assistant IA n'est pas disponible." }]); });
  }

  const value: AdminContextValue = {
    login, router, activeTab, setActiveTab,
    reservations, prestataires, threads, journal, setJournal, config, loading,
    todayStr, active, pending, confirmed, facturee, caTotal, unreadCount, getTotal,
    filteredRes, monthCounts, maxMonth, slotCounts, occupations,
    sortMode, setSortMode, viewFilter, setViewFilter,
    filterStatut, setFilterStatut, filterType, setFilterType,
    filterDate, setFilterDate, filterSearch, setFilterSearch,
    avatarMenuOpen, setAvatarMenuOpen,
    detailRes, setDetailRes, preBillRes, setPreBillRes, choiceModal, setChoiceModal,
    creneauModal, setCreneauModal, externeModal, setExterneModal,
    showAddPrest, setShowAddPrest, editPrest, setEditPrest,
    calYear, setCalYear, calMonth, setCalMonth, calSelected, setCalSelected,
    renderCalendarGrid,
    activeThread, setActiveThread, currentThread, msgInput, setMsgInput, sendAdminMsg, createDirectThread,
    cfgForm, setCfgForm, cfgSaved,
    typesEvt, setTypesEvt, newTypeEvt, setNewTypeEvt,
    editingTypeIdx, setEditingTypeIdx, editingTypeVal, setEditingTypeVal,
    newCateringOpt, setNewCateringOpt, editingCatIdx, setEditingCatIdx,
    editingCatVal, setEditingCatVal,
    journalFilter, setJournalFilter, journalSearch, setJournalSearch,
    creneauStep, setCreneauStep, creneauError, setCreneauError, creneauForm, setCreneauForm,
    externeStep, setExterneStep, externeError, setExterneError, externeForm, setExterneForm,
    prestForm, setPrestForm, prestFormError, setPrestFormError,
    iaOpen, setIaOpen, iaMsgs, setIaMsgs, iaInput, setIaInput, sendIaMsg,
    refreshAll, doAction, sendRappelJ7, setResRabais, saveConfig, saveTypesEvt, savePrest, deletePrest,
    closeCreneauModal, creneauNextStep, submitCreneauInterne,
    closeExterneModal, externeNextStep, submitExterneReservation, openPlanning,
  };

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used within AdminProvider');
  return ctx;
}
