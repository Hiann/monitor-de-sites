import 'dotenv/config';

function num(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

export const config = {
  port: num('PORT', 3333),
  db: {
    host: process.env.DB_HOST ?? 'localhost',
    port: num('DB_PORT', 3307),
    user: process.env.DB_USER ?? 'monitor',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'monitor_de_sites',
    // Necessário no MySQL 8 sem TLS (ex.: Docker local). Em produção prefira conexão com TLS.
    allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true',
  },
  requestTimeoutMs: num('REQUEST_TIMEOUT_MS', 10_000),
  // Quantas falhas seguidas antes de considerar o site fora do ar.
  failThreshold: num('FAIL_THRESHOLD', 2),
  schedulerTickMs: num('SCHEDULER_TICK_MS', 5_000),
  checksRetentionDays: num('CHECKS_RETENTION_DAYS', 30),
  smtp: {
    host: process.env.SMTP_HOST ?? '',
    port: num('SMTP_PORT', 587),
    user: process.env.SMTP_USER ?? '',
    pass: process.env.SMTP_PASS ?? '',
    from: process.env.ALERT_EMAIL_FROM ?? '',
    to: process.env.ALERT_EMAIL_TO ?? '',
  },
  telegram: {
    token: process.env.TELEGRAM_BOT_TOKEN ?? '',
    chatId: process.env.TELEGRAM_CHAT_ID ?? '',
  },
};
