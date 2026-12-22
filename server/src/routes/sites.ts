import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import type { Repository } from '../db/repository.ts';
import { runCheck, type MonitorOptions } from '../services/monitor.ts';

const siteSchema = z.object({
  name: z.string().trim().min(1, 'Informe um nome').max(80, 'Nome muito longo'),
  url: z
    .string()
    .trim()
    .max(2048, 'URL muito longa')
    .url('URL inválida')
    .refine((u) => /^https?:\/\//i.test(u), 'A URL precisa começar com http:// ou https://'),
  interval_seconds: z.coerce
    .number()
    .int()
    .min(30, 'O intervalo mínimo é de 30 segundos')
    .max(86400, 'O intervalo máximo é de 24 horas'),
  paused: z.boolean().optional(),
});

type Handler = (req: Request, res: Response) => Promise<void>;
const route = (fn: Handler) => (req: Request, res: Response, next: NextFunction) => fn(req, res).catch(next);

function parseId(req: Request, res: Response): number | null {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID inválido' });
    return null;
  }
  return id;
}

function isDuplicate(err: unknown) {
  return (err as { code?: string })?.code === 'ER_DUP_ENTRY';
}

export function sitesRouter(repo: Repository, monitor: MonitorOptions) {
  const router = Router();

  router.get(
    '/',
    route(async (_req, res) => {
      res.json(await repo.listSites());
    }),
  );

  router.post(
    '/',
    route(async (req, res) => {
      const parsed = siteSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0].message });
        return;
      }
      try {
        const site = await repo.createSite(parsed.data);
        // Primeira verificação logo após o cadastro.
        res.status(201).json(site.paused ? site : await runCheck(site, monitor));
      } catch (err) {
        if (!isDuplicate(err)) throw err;
        res.status(409).json({ error: 'Essa URL já está sendo monitorada' });
      }
    }),
  );

  router.put(
    '/:id',
    route(async (req, res) => {
      const id = parseId(req, res);
      if (id === null) return;
      const parsed = siteSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0].message });
        return;
      }
      try {
        const site = await repo.updateSite(id, parsed.data);
        if (!site) res.status(404).json({ error: 'Site não encontrado' });
        else res.json(site);
      } catch (err) {
        if (!isDuplicate(err)) throw err;
        res.status(409).json({ error: 'Essa URL já está sendo monitorada' });
      }
    }),
  );

  router.delete(
    '/:id',
    route(async (req, res) => {
      const id = parseId(req, res);
      if (id === null) return;
      if (await repo.deleteSite(id)) res.status(204).end();
      else res.status(404).json({ error: 'Site não encontrado' });
    }),
  );

  router.post(
    '/:id/check',
    route(async (req, res) => {
      const id = parseId(req, res);
      if (id === null) return;
      const site = await repo.getSite(id);
      if (!site) {
        res.status(404).json({ error: 'Site não encontrado' });
        return;
      }
      res.json(await runCheck(site, monitor));
    }),
  );

  router.get(
    '/:id/checks',
    route(async (req, res) => {
      const id = parseId(req, res);
      if (id === null) return;
      const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 500);
      res.json(await repo.listChecks(id, limit));
    }),
  );

  router.get(
    '/:id/incidents',
    route(async (req, res) => {
      const id = parseId(req, res);
      if (id === null) return;
      res.json(await repo.listIncidents(id, 50));
    }),
  );

  return router;
}
