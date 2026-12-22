# Monitor de Sites

Aplicação full stack que verifica de tempos em tempos se os sites cadastrados estão no ar, guarda o histórico no MySQL e avisa por e-mail ou Telegram quando algum cai e quando volta.

![Painel do Monitor de Sites](docs/painel.jpg)

## Funcionalidades

- Cadastro, edição, pausa e remoção de sites, com intervalo de verificação de 30 segundos a 24 horas.
- Verificação automática em segundo plano. Um site só é marcado como fora do ar depois de falhas seguidas (2 por padrão), para não gerar alarme por uma oscilação de rede.
- Registro de incidentes: quando começou, quanto tempo durou e o motivo (timeout, erro HTTP, DNS etc.).
- Alertas de queda e de volta por e-mail (SMTP) e Telegram. Todo alerta enviado fica registrado no banco.
- Painel em React que atualiza sozinho a cada 15 segundos, com:
  - cards de resumo (sites no ar, fora do ar, uptime e resposta média);
  - barra com as últimas 30 verificações de cada site, no estilo das páginas de status;
  - minigráfico do tempo de resposta em cada linha;
  - filtros (todos, no ar, fora do ar, pausados) e busca por nome ou endereço;
  - detalhes de cada site com gráfico de resposta, falhas marcadas e linha do tempo dos incidentes;
  - cadastro e edição em janela modal, avisos de confirmação e layout responsivo;
  - tema escuro e claro, com a escolha salva no navegador.
- Ações rápidas em cada site: verificar agora, pausar ou retomar, editar, abrir e remover.
- Limpeza automática das verificações antigas (30 dias por padrão).

## Tecnologias

| Parte | Tecnologias |
| --- | --- |
| Front-end | React 18, TypeScript, Vite, CSS puro (fontes JetBrains Mono e Space Grotesk) |
| Back-end | Node.js, Express, TypeScript, Zod (validação), Nodemailer |
| Banco de dados | MySQL 8 (driver `mysql2`), migrações em SQL |
| Testes e CI | `node:test`, GitHub Actions com MySQL |
| Ambiente local | Docker Compose para o MySQL |

## Estrutura de pastas

```
monitor-de-sites/
├── client/                      # Front-end React
│   ├── src/
│   │   ├── api/client.ts        # Chamadas à API
│   │   ├── components/          # Linha do site, barra de uptime, gráficos, modal, avisos
│   │   ├── hooks/useSites.ts    # Carrega e atualiza a lista de sites
│   │   ├── utils/format.ts      # Datas, duração e porcentagens
│   │   ├── App.tsx
│   │   └── styles.css
│   └── vite.config.ts           # Proxy de /api para o back-end
├── server/                      # API Node.js
│   ├── database/migrations/     # Scripts SQL versionados
│   ├── scripts/                 # migrate.ts e seed.ts
│   ├── src/
│   │   ├── db/                  # Conexão, migrações e repositório (consultas SQL)
│   │   ├── routes/sites.ts      # Rotas REST
│   │   ├── services/            # Verificador, agendador e alertas
│   │   ├── app.ts               # Configuração do Express
│   │   ├── config.ts            # Variáveis de ambiente
│   │   └── index.ts             # Ponto de entrada
│   ├── test/                    # Testes automatizados
│   └── .env.example
├── database/init/               # SQL executado ao criar o contêiner MySQL
├── docker-compose.yml
└── .github/workflows/ci.yml
```

## Banco de dados

O schema fica em `server/database/migrations` e é aplicado automaticamente quando a API inicia. A tabela `schema_migrations` guarda o que já rodou, então cada arquivo é executado uma única vez.

| Tabela | O que guarda |
| --- | --- |
| `sites` | Sites cadastrados, intervalo e último status. A URL é única (índice sobre o hash SHA-256 dela). |
| `checks` | Cada verificação: horário, código HTTP, tempo de resposta e erro. |
| `incidents` | Períodos em que um site ficou fora do ar. |
| `alerts` | Alertas enviados, por canal, com sucesso ou falha. |
| `vw_sites_resumo` (view) | Uptime de 24 horas e de 7 dias, tempo médio de resposta e número de incidentes. |

Detalhes:

- Chaves estrangeiras com `ON DELETE CASCADE`: remover um site apaga o histórico dele.
- Índices pensados para as consultas mais usadas (histórico por site e data, sites pendentes de verificação, incidentes em aberto).
- Todas as datas são gravadas em UTC com milissegundos (`DATETIME(3)`), e o front-end converte para o horário local.
- A gravação de uma verificação e a atualização do status do site acontecem na mesma transação.

## Como rodar localmente

Pré-requisitos: Node.js 20 ou superior e um MySQL 8 (pelo Docker ou instalado na máquina).

1. Instale as dependências:

   ```bash
   npm install
   ```

2. Suba o MySQL com Docker (porta 3307, para não conflitar com outro MySQL que esteja na 3306):

   ```bash
   npm run db:up
   ```

   Se preferir usar um MySQL já instalado, crie o banco `monitor_de_sites` e um usuário com acesso a ele.

3. Crie o arquivo de configuração:

   ```bash
   cp server/.env.example server/.env
   ```

   Ajuste `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` e `DB_NAME` se necessário.

4. (Opcional) Cadastre sites de exemplo:

   ```bash
   npm run db:seed
   ```

5. Inicie em modo de desenvolvimento:

   ```bash
   npm run dev
   ```

   - Painel: http://localhost:5173
   - API: http://localhost:3333

## Configurando os alertas

Os alertas são opcionais. Sem configuração, eles aparecem apenas no log do servidor.

**E-mail:** preencha `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `ALERT_EMAIL_FROM` e `ALERT_EMAIL_TO` no `.env`. No Gmail, use uma senha de app.

**Telegram:**

1. Crie um bot com o [@BotFather](https://t.me/BotFather) e copie o token para `TELEGRAM_BOT_TOKEN`.
2. Envie uma mensagem qualquer para o bot.
3. Abra `https://api.telegram.org/bot<SEU_TOKEN>/getUpdates` e copie o `chat.id` para `TELEGRAM_CHAT_ID`.

## Variáveis de ambiente

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `PORT` | `3333` | Porta da API |
| `DB_HOST` / `DB_PORT` | `localhost` / `3307` | Endereço do MySQL |
| `DB_USER` / `DB_PASSWORD` / `DB_NAME` | `monitor` / — / `monitor_de_sites` | Acesso ao banco |
| `DB_ALLOW_PUBLIC_KEY_RETRIEVAL` | `false` | Permite a autenticação do MySQL 8 sem TLS. Use `true` só no ambiente local |
| `REQUEST_TIMEOUT_MS` | `10000` | Tempo máximo de espera por resposta |
| `FAIL_THRESHOLD` | `2` | Falhas seguidas para considerar o site fora do ar |
| `SCHEDULER_TICK_MS` | `5000` | A cada quanto tempo o agendador procura sites pendentes |
| `CHECKS_RETENTION_DAYS` | `30` | Por quantos dias as verificações ficam guardadas |
| `SMTP_*`, `ALERT_EMAIL_*` | — | Alertas por e-mail |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | — | Alertas pelo Telegram |

## API

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/health` | Status da API e do banco |
| `GET` | `/api/sites` | Lista os sites com o resumo de uptime e as últimas 30 verificações |
| `POST` | `/api/sites` | Cadastra um site e já faz a primeira verificação |
| `PUT` | `/api/sites/:id` | Edita nome, URL, intervalo ou pausa |
| `DELETE` | `/api/sites/:id` | Remove o site e o histórico dele |
| `POST` | `/api/sites/:id/check` | Verifica o site na hora |
| `GET` | `/api/sites/:id/checks?limit=50` | Últimas verificações |
| `GET` | `/api/sites/:id/incidents` | Incidentes do site |

Exemplo de cadastro:

```bash
curl -X POST http://localhost:3333/api/sites \
  -H "Content-Type: application/json" \
  -d '{"name": "Meu portfólio", "url": "https://exemplo.com", "interval_seconds": 60}'
```

## Testes

Os testes usam um banco separado, `monitor_de_sites_test` (o contêiner do Docker já cria esse banco):

```bash
DB_NAME=monitor_de_sites_test npm test
```

Eles cobrem a regra de falhas seguidas, a abertura e o fechamento de incidentes, o registro de alertas, o cálculo de uptime pela view, o agendamento e a URL duplicada. O GitHub Actions roda typecheck, testes e build a cada push, com um MySQL próprio.

## Produção

```bash
npm run build   # gera client/dist
npm start       # a API serve o painel e a API na mesma porta
```

Em uma hospedagem Node.js: envie o projeto, configure as variáveis de ambiente do banco, rode `npm install` e `npm run build` e use `npm start` como comando de inicialização. As tabelas são criadas na primeira vez que a API sobe.

## Melhorias planejadas

- Login para proteger o painel.
- Página pública de status.
- Verificação de palavra-chave no conteúdo e de validade do certificado SSL.
- Bloqueio de endereços de rede interna, para uso por vários usuários.

## Licença

MIT. Veja [LICENSE](LICENSE).
