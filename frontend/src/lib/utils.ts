/* ── Utilitaires CCIJ ───────────────────────────────────────────── */
import type { Reservation } from './types';

export function formatDate(dateStr: string): string {
  if (!dateStr) return '—';
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('fr-FR', {
    day: '2-digit', month: 'long', year: 'numeric',
  });
}

export function formatMoney(amount: number): string {
  return 'CHF\u00a0' + new Intl.NumberFormat('fr-CH', { maximumFractionDigits: 0 }).format(amount);
}

export function genId(existing: Reservation[]): string {
  const year = new Date().getFullYear();
  const maxNum = existing.reduce((acc, r) => {
    const m = r.id.match(/RES-\d+-(\d+)/);
    return m ? Math.max(acc, parseInt(m[1])) : acc;
  }, 0);
  return `RES-${year}-${String(maxNum + 1).padStart(3, '0')}`;
}
