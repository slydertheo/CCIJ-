'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, MOIS_FR, type Reservation } from '@/lib/data';
import { getLogin, guard } from '@/lib/auth';

export interface Prestataire {
  id: string; nom: string; type: string; email?: string; categorie?: string; actif?: boolean;
}
export interface Thread {
  id: string; reservation_id: string; unread_prest?: number;
  messages: { id: string; author_role: string; author_name: string; text: string; created_at: string }[];
}

export const MOIS_COURT = ['jan.','fév.','mar.','avr.','mai','juin','juil.','août','sep.','oct.','nov.','déc.'];
export const JOURS_COURTS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
export const SLOT_LABEL: Record<string, string> = { matin: 'Matin', aprem: 'Après-midi', soiree: 'Soirée' };
export const DISP_LABEL: Record<string, string> = { u: 'En U', classe: 'Classe', cinema: 'Cinéma' };

export function getMonday(d: Date) {
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const m = new Date(d); m.setDate(diff); m.setHours(0, 0, 0, 0); return m;
}
export function addDays(d: Date, n: number) { const r = new Date(d); r.setDate(r.getDate() + n); return r; }
export function toDateStr(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

interface PrestState {
  login: string | null;
  reservations: Reservation[];
  prestataires: Prestataire[];
  selectedPrestId: string;
  setSelectedPrestId: (id: string) => void;
  threads: Thread[];
  activeThread: string | null;
  setActiveThread: (id: string) => void;
  msgInput: string;
  setMsgInput: (v: string) => void;
  weekStart: Date;
  setWeekStart: React.Dispatch<React.SetStateAction<Date>>;
  selectedDay: string;
  setSelectedDay: (d: string) => void;
  today: Date;
  active: Reservation[];
  endDate: Date;
  weekLabel: string;
  todayRes: Reservation[];
  selectedPrest: Prestataire | null;
  dayRes: Reservation[];
  weekRes: Reservation[];
  upcoming: Reservation[];
  history: Reservation[];
  currentThread: Thread | null;
  sendMsg: () => Promise<void>;
}

const PrestContext = createContext<PrestState | null>(null);

export function usePrestataires() {
  const ctx = useContext(PrestContext);
  if (!ctx) throw new Error('usePrestataires must be used inside PrestProvider');
  return ctx;
}

export function PrestProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [login, setLogin] = useState<string | null>(null);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [prestataires, setPrestataires] = useState<Prestataire[]>([]);
  const [selectedPrestId, setSelectedPrestId] = useState('');
  const [threads, setThreads] = useState<Thread[]>([]);
  const [activeThread, setActiveThread] = useState<string | null>(null);
  const [msgInput, setMsgInput] = useState('');
  const [weekStart, setWeekStart] = useState(() => getMonday(new Date()));
  const [selectedDay, setSelectedDay] = useState(() => toDateStr(new Date()));

  useEffect(() => {
    const redir = guard(['prestataire', 'admin']);
    if (redir) { router.replace(redir); return; }
    setLogin(getLogin());
    apiFetch<Reservation[]>('/reservations').then(setReservations).catch(() => {});
    apiFetch<Prestataire[]>('/prestataires').then(setPrestataires).catch(() => {});
    apiFetch<Thread[]>('/threads').then(data => {
      if (Array.isArray(data)) {
        setThreads(data);
        if (data.length) setActiveThread(data[0].reservation_id ?? data[0].id);
      }
    }).catch(() => {});
  }, [router]);

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const active = reservations.filter(r => r.statut !== 'annulee');
  const endDate = addDays(weekStart, 6);
  const weekLabel = `${weekStart.getDate()} ${MOIS_FR[weekStart.getMonth()]} — ${endDate.getDate()} ${MOIS_FR[endDate.getMonth()]} ${endDate.getFullYear()}`;
  const todayRes = active.filter(r => r.date === toDateStr(today));
  const selectedPrest = prestataires.find(p => p.id === selectedPrestId) ?? null;
  const dayRes = active.filter(r => r.date === selectedDay);
  const weekRes = active.filter(r => { const d = new Date(r.date + 'T00:00'); return d >= weekStart && d <= endDate; });
  const upcoming = active
    .filter(r => { const d = new Date(r.date + 'T00:00'); return d >= today && (r.statut === 'confirmee' || r.statut === 'en_attente'); })
    .sort((a, b) => a.date.localeCompare(b.date));
  const history = active
    .filter(r => { const d = new Date(r.date + 'T00:00'); return d < today || r.statut === 'a_facturer'; })
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 8);
  const currentThread = threads.find(t => (t.reservation_id ?? t.id) === activeThread) ?? null;

  async function sendMsg() {
    const text = msgInput.trim();
    if (!activeThread || !text) return;
    try {
      await apiFetch(`/threads/${activeThread}/messages`, {
        method: 'POST',
        body: { author_role: 'prestataire', author_name: login ?? 'Prestataire', text },
      });
      setMsgInput('');
      apiFetch<Thread[]>('/threads').then(data => { if (Array.isArray(data)) setThreads(data); }).catch(() => {});
    } catch {}
  }

  if (!login) return null;

  return (
    <PrestContext.Provider value={{
      login, reservations, prestataires, selectedPrestId, setSelectedPrestId,
      threads, activeThread, setActiveThread, msgInput, setMsgInput,
      weekStart, setWeekStart, selectedDay, setSelectedDay,
      today, active, endDate, weekLabel, todayRes, selectedPrest,
      dayRes, weekRes, upcoming, history, currentThread, sendMsg,
    }}>
      {children}
    </PrestContext.Provider>
  );
}
