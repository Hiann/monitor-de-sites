import type { Check, Incident, Site, SiteInput } from '../types';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  if (response.status === 204) return undefined as T;
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error ?? `Erro ${response.status}`);
  return body as T;
}

export const api = {
  listSites: () => request<Site[]>('/sites'),
  createSite: (data: SiteInput) => request<Site>('/sites', { method: 'POST', body: JSON.stringify(data) }),
  updateSite: (id: number, data: SiteInput) =>
    request<Site>(`/sites/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteSite: (id: number) => request<void>(`/sites/${id}`, { method: 'DELETE' }),
  checkNow: (id: number) => request<Site>(`/sites/${id}/check`, { method: 'POST' }),
  listChecks: (id: number, limit = 60) => request<Check[]>(`/sites/${id}/checks?limit=${limit}`),
  listIncidents: (id: number) => request<Incident[]>(`/sites/${id}/incidents`),
};
