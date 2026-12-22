import { config } from './config.ts';
import { createPool } from './db/connection.ts';
import { migrate } from './db/migrate.ts';
import { createRepository } from './db/repository.ts';
import { checkUrl } from './services/checker.ts';
import { createNotifier } from './services/notifier.ts';
import { startScheduler, type MonitorOptions } from './services/monitor.ts';
import { createApp } from './app.ts';

const pool = createPool();
await migrate(pool);

const repo = createRepository(pool);
const monitor: MonitorOptions = {
  repo,
  notifier: createNotifier(),
  check: (url) => checkUrl(url, config.requestTimeoutMs),
  failThreshold: config.failThreshold,
};

const stop = startScheduler({
  ...monitor,
  tickMs: config.schedulerTickMs,
  retentionDays: config.checksRetentionDays,
});

const server = createApp(pool, repo, monitor).listen(config.port, () => {
  console.log(`Monitor de Sites rodando em http://localhost:${config.port}`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    stop();
    server.close(() => {
      void pool.end().then(() => process.exit(0));
    });
  });
}
