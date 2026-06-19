/* ── Client API CCIJ ─────────────────────────────────────────────── */

// Préfixer avec le basePath pour que les appels client passent par Traefik → Next.js rewrite → cj-api
const API_BASE = (process.env.NEXT_PUBLIC_BASE_PATH || '') + '/api';

function getJwt(): string | null {
  try { return typeof window !== 'undefined' ? sessionStorage.getItem('cj_jwt') : null; }
  catch { return null; }
}

export async function apiFetch<T = unknown>(
  path: string,
  options: { method?: string; body?: unknown; headers?: Record<string, string> } = {}
): Promise<T> {
  const jwt = getJwt();
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(options.headers ?? {}) };
  if (jwt) headers['Authorization'] = `Bearer ${jwt}`;
  const res = await fetch(API_BASE + path, {
    method: options.method ?? 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error((err as { error: string }).error || res.statusText);
  }
  return res.json() as Promise<T>;
}
