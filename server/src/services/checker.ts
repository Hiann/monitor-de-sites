import type { CheckResult } from '../types.ts';

/** Faz uma requisição GET e diz se o site respondeu com sucesso (status 2xx ou 3xx). */
export async function checkUrl(url: string, timeoutMs: number): Promise<CheckResult> {
  const started = performance.now();
  try {
    const response = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs),
      headers: { 'User-Agent': 'MonitorDeSites/1.0' },
    });
    // Descarta o corpo para liberar a conexão.
    await response.body?.cancel();
    const responseMs = Math.round(performance.now() - started);
    const ok = response.status >= 200 && response.status < 400;
    return {
      ok,
      statusCode: response.status,
      responseMs,
      error: ok ? null : `HTTP ${response.status}`,
    };
  } catch (err) {
    const error = err as Error & { cause?: { code?: string } };
    const message =
      error.name === 'TimeoutError'
        ? `Sem resposta em ${timeoutMs / 1000}s`
        : error.cause?.code ?? error.message;
    return { ok: false, statusCode: null, responseMs: null, error: message };
  }
}
