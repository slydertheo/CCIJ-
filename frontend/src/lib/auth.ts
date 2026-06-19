'use client';

export type Role = 'admin' | 'client' | 'nettoyage' | 'prestataire';

export const ROLES: Record<Role, { label: string; page: string; color: string }> = {
  client:      { label: 'Client',            page: '/client',       color: '#B5121B' },
  admin:       { label: 'Équipe CJ',        page: '/admin',        color: '#1A1A1A' },
  nettoyage:   { label: 'Équipe nettoyage',   page: '/nettoyage',    color: '#2E7D32' },
  prestataire: { label: 'Prestataire',        page: '/prestataires', color: '#1565C0' },
};

export async function login(loginVal: string, password: string): Promise<Role | null> {
  try {
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';
    const res = await fetch(`${basePath}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ login: loginVal.trim(), password }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.token || !data.role) return null;
    sessionStorage.setItem('cj_role',  data.role);
    sessionStorage.setItem('cj_login', loginVal.trim());
    sessionStorage.setItem('cj_jwt',   data.token);
    if (Array.isArray(data.roles)) sessionStorage.setItem('cj_roles', JSON.stringify(data.roles));
    sessionStorage.removeItem('cj_allow_login');
    if (data.user) setClientUser(data.user);
    return data.role as Role;
  } catch {
    return null;
  }
}

export function logout(): void {
  sessionStorage.removeItem('cj_role');
  sessionStorage.removeItem('cj_roles');
  sessionStorage.removeItem('cj_login');
  sessionStorage.removeItem('cj_allow_login');
  sessionStorage.removeItem('cj_jwt');
  sessionStorage.removeItem('cj_client_user');
}

export function getRole(): Role | null {
  return (sessionStorage.getItem('cj_role') as Role) ?? null;
}

export function getLogin(): string | null {
  return sessionStorage.getItem('cj_login');
}

export function guard(allowedRoles: Role[]): string | null {
  try {
    const rolesStr = typeof window !== 'undefined' ? sessionStorage.getItem('cj_roles') : null;
    if (rolesStr) {
      const roles = JSON.parse(rolesStr) as Role[];
      if (roles.some(r => allowedRoles.includes(r))) return null;
      return '/login';
    }
  } catch { /* fallback below */ }
  const role = getRole();
  if (!role || !allowedRoles.includes(role)) return '/login';
  return null;
}

/* ── Client account (email/password accounts) ── */
export interface ClientUser {
  id: number; email: string; prenom: string; nom: string;
  societe: string; tel: string; adresse: string;
}

export function getClientUser(): ClientUser | null {
  try {
    const s = typeof window !== 'undefined' ? sessionStorage.getItem('cj_client_user') : null;
    return s ? (JSON.parse(s) as ClientUser) : null;
  } catch { return null; }
}

export function setClientUser(u: ClientUser | null): void {
  if (u) sessionStorage.setItem('cj_client_user', JSON.stringify(u));
  else sessionStorage.removeItem('cj_client_user');
}
