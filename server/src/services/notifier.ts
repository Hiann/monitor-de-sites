import nodemailer from 'nodemailer';
import { config } from '../config.ts';
import type { AlertRecord, Site } from '../types.ts';

export type AlertKind = 'down' | 'up';
export type ChannelResult = Pick<AlertRecord, 'channel' | 'success' | 'detail'>;

export interface Notifier {
  /** Envia o alerta por todos os canais configurados e devolve o resultado de cada um. */
  notify(kind: AlertKind, site: Site, detail: string): Promise<ChannelResult[]>;
}

function buildMessage(kind: AlertKind, site: Site, detail: string) {
  const subject = kind === 'down' ? `🔴 ${site.name} está fora do ar` : `🟢 ${site.name} voltou ao ar`;
  const when = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  const text = `${subject}\n\nURL: ${site.url}\nDetalhe: ${detail}\nHorário: ${when}`;
  return { subject, text };
}

export function createNotifier(): Notifier {
  const { smtp, telegram } = config;
  const mailer =
    smtp.host && smtp.to
      ? nodemailer.createTransport({
          host: smtp.host,
          port: smtp.port,
          secure: smtp.port === 465,
          auth: smtp.user ? { user: smtp.user, pass: smtp.pass } : undefined,
        })
      : null;

  return {
    async notify(kind, site, detail) {
      const { subject, text } = buildMessage(kind, site, detail);
      console.log(`[alerta] ${subject} — ${detail}`);
      const results: ChannelResult[] = [{ channel: 'log', success: true, detail }];

      const send = async (channel: ChannelResult['channel'], fn: () => Promise<unknown>) => {
        try {
          await fn();
          results.push({ channel, success: true, detail: null });
        } catch (err) {
          console.error(`[alerta] falha no canal ${channel}:`, err);
          results.push({ channel, success: false, detail: (err as Error).message });
        }
      };

      const tasks: Promise<void>[] = [];
      if (mailer) {
        tasks.push(send('email', () => mailer.sendMail({ from: smtp.from || smtp.user, to: smtp.to, subject, text })));
      }
      if (telegram.token && telegram.chatId) {
        tasks.push(
          send('telegram', async () => {
            const r = await fetch(`https://api.telegram.org/bot${telegram.token}/sendMessage`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ chat_id: telegram.chatId, text }),
            });
            if (!r.ok) throw new Error(`Telegram respondeu ${r.status}`);
          }),
        );
      }
      await Promise.all(tasks);
      return results;
    },
  };
}
