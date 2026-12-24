import { getAdminAccessToken } from './supabase';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

async function apiFetch<T>(path: string, options: RequestInit = {}, auth = true): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {})
  };
  if (auth) {
    const token = await getAdminAccessToken();
    if (!token) throw new Error('UNAUTHENTICATED');
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${API_URL}/api${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message?.ar || data?.message || data?.error || `HTTP ${res.status}`);
  return data as T;
}

export const AdminApi = {
  dashboard: () => apiFetch<any>('/v1/admin/dashboard'),
  users: (q = '') => apiFetch<any[]>(`/v1/admin/users?search=${encodeURIComponent(q)}`),
  setUserStatus: (id: string, status: string, reason = '') =>
    apiFetch(`/v1/admin/users/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status, reason }) }),
  groups: () => apiFetch<any[]>('/v1/admin/groups'),
  deleteGroup: (id: string, reason = '') =>
    apiFetch(`/v1/admin/groups/${id}`, { method: 'DELETE', body: JSON.stringify({ reason }) }),
  channels: () => apiFetch<any[]>('/v1/admin/channels'),
  verifyChannel: (id: string, isVerified: boolean) =>
    apiFetch(`/v1/admin/channels/${id}/verify`, { method: 'PATCH', body: JSON.stringify({ isVerified }) }),
  communities: () => apiFetch<any[]>('/v1/admin/communities'),
  reports: () => apiFetch<any[]>('/v1/admin/reports'),
  resolveReport: (id: string, decision: string, note = '') =>
    apiFetch(`/v1/admin/reports/${id}/resolve`, { method: 'POST', body: JSON.stringify({ decision, note }) }),
  ai: () => apiFetch<any>('/v1/admin/ai'),
  updateAi: (patch: Record<string, unknown>) =>
    apiFetch('/v1/admin/ai', { method: 'PATCH', body: JSON.stringify(patch) }),
  featureFlags: () => apiFetch<any[]>('/v1/admin/feature-flags'),
  setFlag: (key: string, enabled: boolean) =>
    apiFetch(`/v1/admin/feature-flags/${key}`, { method: 'PATCH', body: JSON.stringify({ enabled }) }),
  setMaintenance: (enabled: boolean) =>
    apiFetch('/v1/admin/system/maintenance', { method: 'POST', body: JSON.stringify({ enabled }) }),
  backupDb: () => apiFetch<any>('/v1/admin/system/backup', { method: 'POST' }),
  auditLogs: () => apiFetch<any[]>('/v1/admin/audit-logs'),
  health: () => apiFetch<any>('/health', {}, false),
  publicEvent: (code: string) => apiFetch<any>(`/public/events/${code}`, {}, false),
  publicEventRsvp: (code: string, guestName: string, response: 'going' | 'maybe' | 'not_going') =>
    apiFetch(`/public/events/${code}/rsvp`, { method: 'POST', body: JSON.stringify({ guestName, response }) }, false),
  publicCallJoin: (code: string, guestName: string) =>
    apiFetch<any>(`/public/calls/${code}/join`, { method: 'POST', body: JSON.stringify({ guestName }) }, false)
};
