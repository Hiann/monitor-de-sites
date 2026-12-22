import type { Repository } from '../db/repository.ts';
import type { CheckResult, Site } from '../types.ts';
import type { AlertKind, Notifier } from './notifier.ts';

export interface MonitorOptions {
  repo: Repository;
  notifier: Notifier;
  check: (url: string) => Promise<CheckResult>;
  failThreshold: number;
}

async function alert(opts: MonitorOptions, kind: AlertKind, site: Site, detail: string, incidentId: number | null) {
  const results = await opts.notifier.notify(kind, site, detail);
  for (const r of results) {
    await opts.repo.logAlert({ siteId: site.id, incidentId, kind, ...r });
  }
}

/**
 * Verifica um site, grava o resultado e dispara alerta quando o status muda.
 * O site só é marcado como "fora do ar" depois de `failThreshold` falhas seguidas,
 * para evitar alarme falso por uma oscilação de rede.
 */
export async function runCheck(site: Site, opts: MonitorOptions): Promise<Site> {
  const result = await opts.check(site.url);
  const now = new Date();
  const failures = result.ok ? 0 : site.consecutive_failures + 1;

  let status: Site['status'] = site.status;
  if (result.ok) status = 'up';
  else if (failures >= opts.failThreshold) status = 'down';

  await opts.repo.recordCheck(site, result, now, status, failures);

  if (status === 'down' && site.status !== 'down') {
    const reason = (result.error ?? 'Falha desconhecida').slice(0, 255);
    const incidentId = await opts.repo.openIncident(site.id, now, reason);
    await alert(opts, 'down', site, reason, incidentId);
  } else if (status === 'up' && site.status === 'down') {
    const incident = await opts.repo.closeIncident(site.id, now);
    const minutes = incident
      ? Math.max(1, Math.round((now.getTime() - new Date(incident.started_at).getTime()) / 60000))
      : null;
    const detail = minutes ? `Ficou fora do ar por cerca de ${minutes} min` : 'Voltou a responder';
    await alert(opts, 'up', site, detail, incident?.id ?? null);
  }

  return (await opts.repo.getSite(site.id))!;
}

/** Roda em intervalo fixo e verifica os sites cujo tempo de checagem já chegou. */
export function startScheduler(opts: MonitorOptions & { tickMs: number; retentionDays: number }) {
  const running = new Set<number>();

  const tick = async () => {
    try {
      for (const site of await opts.repo.dueSites(new Date())) {
        if (running.has(site.id)) continue;
        running.add(site.id);
        runCheck(site, opts)
          .catch((err) => console.error(`[monitor] erro ao verificar ${site.url}:`, err))
          .finally(() => running.delete(site.id));
      }
    } catch (err) {
      console.error('[monitor] erro ao buscar sites:', err);
    }
  };

  const prune = () =>
    opts.repo.pruneChecks(opts.retentionDays).catch((err) => console.error('[monitor] erro na limpeza:', err));

  void tick();
  void prune();
  const tickTimer = setInterval(tick, opts.tickMs);
  const pruneTimer = setInterval(prune, 60 * 60 * 1000);
  return () => {
    clearInterval(tickTimer);
    clearInterval(pruneTimer);
  };
}
