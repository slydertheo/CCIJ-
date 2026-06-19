'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  apiFetch, calcPrix, formatMoney,
  DEFAULT_CATERING_OPTIONS,
  type Reservation, type CateringOption,
} from '@/lib/data';
import { getLogin, guard } from '@/lib/auth';

/* ── Types ─────────────────────────────────────────────────────── */
export interface Message {
  id: string; author_role: string; author_name: string;
  text: string; created_at: string; read_by?: string[];
}
export interface Thread {
  id: string; reservation_id: string;
  messages: Message[]; unread_client: number;
}
export type Filter = 'all' | 'en_attente' | 'confirmee' | 'a_facturer';

/* ── Shared constants ─────────────────────────────────────────── */
export const MOIS_COURT = ['jan.','fev.','mar.','avr.','mai','juin','juil.','aout','sep.','oct.','nov.','dec.'];
export const SLOT_LABEL: Record<string,string> = { matin:'Matin', aprem:'Apres-midi', soiree:'Soiree' };
export const DISP_LABEL: Record<string,string> = { u:'En U', classe:'Salle de classe', cinema:'Cinema' };
export const SUPL_LABEL: Record<string,string> = {
  materiel_video:'Materiel video', paperboard:'Paperboard',
  wifi_dedie:'Wi-Fi dedie', visio_conference:'Visioconference', accueil_hotes:'Accueil hotesse',
};

/* ── Helper functions ─────────────────────────────────────────── */
export function getStatutLabel(s: string): { label: string; cls: string } {
  const map: Record<string, { label: string; cls: string }> = {
    en_attente: { label: 'En attente', cls: 'badge-warning' },
    confirmee:  { label: 'Confirmee',  cls: 'badge-success' },
    a_facturer: { label: 'À facturer',  cls: 'badge-grey'    },
    annulee:    { label: 'Annulee',    cls: 'badge-danger'  },
  };
  return map[s] ?? { label: s, cls: 'badge-grey' };
}

export function isLocked(r: Reservation) {
  if (r.statut === 'confirmee' || r.statut === 'a_facturer') return true;
  const evt  = new Date(r.date + 'T00:00');
  const in48 = new Date(); in48.setHours(in48.getHours() + 48);
  return evt <= in48;
}

/* ── Context type ─────────────────────────────────────────────── */
interface ClientCtx {
  login: string | null;
  reservations: Reservation[];
  cateringOptions: CateringOption[];
  filter: Filter;
  setFilter: (f: Filter) => void;
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;
  threads: Thread[];
  activeThread: string | null;
  setActiveThread: (id: string | null) => void;
  msgInput: string;
  setMsgInput: (v: string) => void;
  toast: string | null;
  // Computed
  active: Reservation[];
  sorted: Reservation[];
  kpiTotal: number;
  kpiAttente: number;
  kpiConfirmee: number;
  kpiChf: number;
  nextRes: Reservation | null;
  selectedRes: Reservation | null;
  currentThread: Thread | null;
  // Handlers
  cancelRes: (id: string) => Promise<void>;
  sendMsg: () => Promise<void>;
  loadThreads: () => void;
  showToast: (msg: string) => void;
  getCateringPrices: () => Record<string, number>;
}

const ClientContext = createContext<ClientCtx | null>(null);

export function useClient() {
  const ctx = useContext(ClientContext);
  if (!ctx) throw new Error('useClient must be used inside ClientProvider');
  return ctx;
}

/* ── Provider ─────────────────────────────────────────────────── */
export function ClientProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [login, setLogin]                   = useState<string | null>(null);
  const [reservations, setReservations]     = useState<Reservation[]>([]);
  const [cateringOptions, setCateringOptions] = useState<CateringOption[]>(DEFAULT_CATERING_OPTIONS);
  const [filter, setFilter]                 = useState<Filter>('all');
  const [selectedId, setSelectedId]         = useState<string | null>(null);
  const [threads, setThreads]               = useState<Thread[]>([]);
  const [activeThread, setActiveThread]     = useState<string | null>(null);
  const [msgInput, setMsgInput]             = useState('');
  const [toast, setToast]                   = useState<string | null>(null);

  useEffect(() => {
    const redir = guard(['admin', 'client', 'nettoyage', 'prestataire']);
    if (redir) { router.replace(redir); return; }
    setLogin(getLogin());
  }, [router]);

  useEffect(() => {
    apiFetch<Reservation[]>('/reservations').then(setReservations).catch(() => {});
    apiFetch<{ catering_options?: string }>('/config').then(cfg => {
      if (cfg.catering_options) {
        try {
          const opts = JSON.parse(cfg.catering_options);
          if (Array.isArray(opts) && opts.length) setCateringOptions(opts);
        } catch {}
      }
    }).catch(() => {});
    loadThreads();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function loadThreads() {
    apiFetch<Thread[]>('/threads').then(data => {
      setThreads(Array.isArray(data) ? data : []);
      if (Array.isArray(data) && data.length && !activeThread)
        setActiveThread(data[0].reservation_id ?? data[0].id);
    }).catch(() => {});
  }

  function showToast(msg: string) { setToast(msg); setTimeout(() => setToast(null), 3000); }
  function getCateringPrices() { return Object.fromEntries(cateringOptions.map(o => [o.id, o.price])); }

  /* Computed */
  const active      = reservations.filter(r => r.statut !== 'annulee');
  const filtered    = filter === 'all' ? active : active.filter(r => r.statut === filter);
  const sorted      = [...filtered].sort((a, b) => b.date.localeCompare(a.date));
  const kpiTotal    = active.length;
  const kpiAttente  = active.filter(r => r.statut === 'en_attente').length;
  const kpiConfirmee = active.filter(r => r.statut === 'confirmee').length;
  const kpiChf      = active.reduce((s, r) => {
    const { total } = calcPrix(
      { creneaux: r.creneaux, disposition: r.disposition, participants: r.participants, catering: r.catering, supplements: r.supplements },
      getCateringPrices()
    );
    return s + total;
  }, 0);

  const today    = new Date(); today.setHours(0, 0, 0, 0);
  const nextRes  = active
    .filter(r => r.statut === 'confirmee' && new Date(r.date + 'T00:00') >= today)
    .sort((a, b) => a.date.localeCompare(b.date))[0] ?? null;

  const selectedRes   = selectedId ? reservations.find(r => r.id === selectedId) ?? null : null;
  const currentThread = threads.find(t => (t.reservation_id ?? t.id) === activeThread) ?? null;

  /* Handlers */
  async function cancelRes(id: string) {
    if (!confirm("Confirmer l'annulation de cette reservation ?")) return;
    try {
      await apiFetch(`/reservations/${id}`, { method: 'PUT', body: { statut: 'annulee' } });
      setReservations(prev => prev.map(r => r.id === id ? { ...r, statut: 'annulee' } : r));
      setSelectedId(null);
      showToast("Reservation annulee. L'equipe CJ en a ete notifiee.");
    } catch { showToast("Erreur lors de l'annulation."); }
  }

  async function sendMsg() {
    const text = msgInput.trim();
    if (!activeThread || !text) return;
    try {
      await apiFetch(`/threads/${activeThread}/messages`, {
        method: 'POST',
        body: { author_role: 'client', author_name: login ?? 'Client', text },
      });
      setMsgInput('');
      loadThreads();
    } catch { showToast("Erreur lors de l'envoi."); }
  }

  return (
    <ClientContext.Provider value={{
      login, reservations, cateringOptions, filter, setFilter,
      selectedId, setSelectedId, threads, activeThread, setActiveThread,
      msgInput, setMsgInput, toast, active, sorted, kpiTotal, kpiAttente,
      kpiConfirmee, kpiChf, nextRes, selectedRes, currentThread,
      cancelRes, sendMsg, loadThreads, showToast, getCateringPrices,
    }}>
      {children}
    </ClientContext.Provider>
  );
}
