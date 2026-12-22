export type SiteStatus = 'up' | 'down' | 'unknown';

export interface Site {
  id: number;
  name: string;
  url: string;
  interval_seconds: number;
  status: SiteStatus;
  last_checked_at: string | null;
  last_response_ms: number | null;
  last_status_code: number | null;
  last_error: string | null;
  paused: boolean;
  uptime_24h?: number | null;
  uptime_7d?: number | null;
  avg_response_24h?: number | null;
  incidents_7d?: number;
  recent?: RecentCheck[];
}

export interface RecentCheck {
  ok: boolean;
  response_ms: number | null;
  checked_at: string;
}

export interface SiteInput {
  name: string;
  url: string;
  interval_seconds: number;
  paused?: boolean;
}

export interface Check {
  id: number;
  checked_at: string;
  ok: boolean;
  status_code: number | null;
  response_ms: number | null;
  error: string | null;
}

export interface Incident {
  id: number;
  started_at: string;
  ended_at: string | null;
  reason: string;
}

export type Filter = 'all' | 'up' | 'down' | 'paused';
