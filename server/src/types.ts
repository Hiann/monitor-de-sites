export type SiteStatus = 'up' | 'down' | 'unknown';

export interface Site {
  id: number;
  name: string;
  url: string;
  interval_seconds: number;
  status: SiteStatus;
  consecutive_failures: number;
  last_checked_at: Date | null;
  last_response_ms: number | null;
  last_status_code: number | null;
  last_error: string | null;
  paused: boolean;
  created_at: Date;
}

export interface SiteWithSummary extends Site {
  uptime_24h: number | null;
  uptime_7d: number | null;
  avg_response_24h: number | null;
  incidents_7d: number;
  recent: RecentCheck[];
}

export interface RecentCheck {
  ok: boolean;
  response_ms: number | null;
  checked_at: Date;
}

export interface Check {
  id: number;
  site_id: number;
  checked_at: Date;
  ok: boolean;
  status_code: number | null;
  response_ms: number | null;
  error: string | null;
}

export interface Incident {
  id: number;
  site_id: number;
  started_at: Date;
  ended_at: Date | null;
  reason: string;
}

export interface CheckResult {
  ok: boolean;
  statusCode: number | null;
  responseMs: number | null;
  error: string | null;
}

export interface AlertRecord {
  siteId: number;
  incidentId: number | null;
  kind: 'down' | 'up';
  channel: 'log' | 'email' | 'telegram';
  success: boolean;
  detail: string | null;
}
