import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import type { Pool } from '../src/db/connection.ts';
import { createRepository, type Repository } from '../src/db/repository.ts';
import { runCheck, type MonitorOptions } from '../src/services/monitor.ts';
import type { CheckResult } from '../src/types.ts';
import { testPool } from './helpers.ts';

const up: CheckResult = { ok: true, statusCode: 200, responseMs: 120, error: null };
const down: CheckResult = { ok: false, statusCode: 503, responseMs: 80, error: 'HTTP 503' };

let pool: Pool;
let repo: Repository;
before(async () => {
  pool = await testPool();
  repo = createRepository(pool);
});
after(() => pool.end());
beforeEach(async () => {
  await pool.query('DELETE FROM sites');
});

function setup(results: CheckResult[]) {
  const alerts: string[] = [];
  const opts: MonitorOptions = {
    repo,
    failThreshold: 2,
    notifier: {
      notify: async (kind) => {
        alerts.push(kind);
        return [{ channel: 'log', success: true, detail: null }];
      },
    },
    check: async () => results.shift()!,
  };
  return { alerts, opts };
}

async function novoSite() {
  return repo.createSite({ name: 'Teste', url: `https://exemplo.com/${Math.random()}`, interval_seconds: 60 });
}

test('marca o site como no ar após uma verificação bem-sucedida', async () => {
  const { opts, alerts } = setup([up]);
  const result = await runCheck(await novoSite(), opts);
  assert.equal(result.status, 'up');
  assert.equal(result.last_status_code, 200);
  assert.deepEqual(alerts, []);
});

test('só considera fora do ar depois de falhas seguidas', async () => {
  const { opts, alerts } = setup([up, down, down]);
  const site = await novoSite();
  let current = await runCheck(site, opts);
  current = await runCheck(current, opts);
  assert.equal(current.status, 'up', 'uma falha isolada não muda o status');
  current = await runCheck(current, opts);
  assert.equal(current.status, 'down');
  assert.deepEqual(alerts, ['down']);
  assert.equal((await repo.listIncidents(site.id, 10)).length, 1);
});

test('fecha o incidente, avisa e registra os alertas quando o site volta', async () => {
  const { opts, alerts } = setup([down, down, up]);
  let current = await novoSite();
  for (let i = 0; i < 3; i++) current = await runCheck(current, opts);
  assert.equal(current.status, 'up');
  assert.deepEqual(alerts, ['down', 'up']);
  const [incident] = await repo.listIncidents(current.id, 10);
  assert.ok(incident.ended_at);
  const [[{ total }]] = (await pool.query('SELECT COUNT(*) AS total FROM alerts WHERE site_id = ?', [current.id])) as any;
  assert.equal(Number(total), 2);
});

test('calcula o uptime das últimas 24h pela view de resumo', async () => {
  const { opts } = setup([up, up, up, down]);
  let current = await novoSite();
  for (let i = 0; i < 4; i++) current = await runCheck(current, opts);
  const listed = (await repo.listSites()).find((s) => s.id === current.id)!;
  assert.equal(listed.uptime_24h, 75);
  assert.equal(listed.avg_response_24h, 110);
  assert.deepEqual(listed.recent.map((c) => c.ok), [true, true, true, false]);
});

test('dueSites respeita o intervalo e ignora sites pausados', async () => {
  const { opts } = setup([up]);
  const site = await runCheck(await novoSite(), opts);
  await repo.createSite({ name: 'Pausado', url: 'https://pausado.com', interval_seconds: 60, paused: true });
  assert.equal((await repo.dueSites(new Date())).length, 0);
  const daquiADoisMinutos = new Date(Date.now() + 120_000);
  const due = await repo.dueSites(daquiADoisMinutos);
  assert.deepEqual(due.map((s) => s.id), [site.id]);
});

test('não permite cadastrar a mesma URL duas vezes', async () => {
  await repo.createSite({ name: 'A', url: 'https://duplicado.com', interval_seconds: 60 });
  await assert.rejects(
    repo.createSite({ name: 'B', url: 'https://duplicado.com', interval_seconds: 60 }),
    (err: { code?: string }) => err.code === 'ER_DUP_ENTRY',
  );
});
