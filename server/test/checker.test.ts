import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { checkUrl } from '../src/services/checker.ts';

test('checkUrl diferencia respostas boas, erros e timeout', async () => {
  const server = createServer((req, res) => {
    if (req.url === '/lento') return void setTimeout(() => res.end('ok'), 500);
    res.statusCode = req.url === '/erro' ? 500 : 200;
    res.end('ok');
  });
  await new Promise<void>((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    const ok = await checkUrl(`${base}/`, 2000);
    assert.equal(ok.ok, true);
    assert.equal(ok.statusCode, 200);

    const erro = await checkUrl(`${base}/erro`, 2000);
    assert.equal(erro.ok, false);
    assert.equal(erro.error, 'HTTP 500');

    const lento = await checkUrl(`${base}/lento`, 100);
    assert.equal(lento.ok, false);
    assert.match(lento.error!, /Sem resposta/);
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
