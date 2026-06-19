'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, MOIS_FR, type Reservation } from '@/lib/data';
import { getLogin, guard } from '@/lib/auth';

export const JOURS_COURTS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
export const SLOT_META: Record<string, { label: string; icon: string; cleanBefore: string; cleanAfter: string }> = {
  matin:  { label: 'Matin',       icon: '\uD83C\uDF05', cleanBefore: '08h00', cleanAfter: '12h30' },
  aprem:  { label: 'Apr\u00E8s-midi', icon: '\u2600\uFE0F',  cleanBefore: '13h30', cleanAfter: '18h00' },
  soiree: { label: 'Soir\u00E9e',  icon: '\uD83C\uDF19', cleanBefore: '19h00', cleanAfter: '23h00' },
};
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

interface NettoyageState {
  login: string | null;
  reservations: Reservation[];
  weekStart: Date;
  setWeekStart: React.Dispatch<React.SetStateAction<Date>>;
  selectedDay: string;
  setSelectedDay: (d: string) => void;
  today: Date;
  active: Reservation[];
  endDate: Date;
  weekLabel: string;
  todayRes: Reservation[];
  weekRes: Reservation[];
  dayRes: Reservation[];
  selDate: Date;
}

const NettoyageContext = createContext<NettoyageState | null>(null);

export function useNettoyage() {
  const ctx = useContext(NettoyageContext);
  if (!ctx) throw new Error('useNettoyage must be used inside NettoyageProvider');
  return ctx;
}

export function NettoyageProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [login, setLogin] = useState<string | null>(null);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [weekStart, setWeekStart] = useState(() => getMonday(new Date()));
  const [selectedDay, setSelectedDay] = useState(() => toDateStr(new Date()));

  useEffect(() => {
    const redir = guard(['nettoyage', 'admin']);
    if (redir) { router.replace(redir); return; }
    setLogin(getLogin());
    apiFetch<Reservation[]>('/reservations').then(setReservations).catch(() => {});
  }, [router]);

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const endDate = addDays(weekStart, 6);
  const weekLabel = `${weekStart.getDate()} ${MOIS_FR[weekStart.getMonth()]} — ${endDate.getDate()} ${MOIS_FR[endDate.getMonth()]} ${endDate.getFullYear()}`;
  const active = reservations.filter(r => r.statut !== 'annulee');
  const todayRes = active.filter(r => r.date === toDateStr(today));
  const weekRes = active.filter(r => { const d = new Date(r.date + 'T00:00'); return d >= weekStart && d <= endDate; });
  const dayRes = active.filter(r => r.date === selectedDay);
  const selDate = new Date(selectedDay + 'T00:00');

  if (!login) return null;

  return (
    <NettoyageContext.Provider value={{
      login, reservations, weekStart, setWeekStart, selectedDay, setSelectedDay,
      today, active, endDate, weekLabel, todayRes, weekRes, dayRes, selDate,
    }}>
      {children}
    </NettoyageContext.Provider>
  );
}
