# Demonstração de orquestração de agentes de IA
**Versão validada v0.1.0 · provedor MOCK.** Atendimento fictício com roteamento comercial/suporte, consulta de conhecimento, composição, histórico, fila persistente e aprovação humana de ticket sintético. React, Node.js/TypeScript, MySQL, RabbitMQ.

## Executar
Node 26.5.0 e Docker Compose v2.
```sh
npm ci --ignore-scripts
npm run setup
docker compose up -d --build api worker
```
Acesse http://127.0.0.1:3007; use ADMIN_TOKEN do .env local sem compartilhar. Crie sessão, solicitação e cenário; acompanhe tentativas e resultados. Solicitações de ticket aguardam aprovação explícita.

## Limites e validação
Outbox transacional, confirmação do broker, bloqueio por tarefa, deduplicação de efeitos, retentativas limitadas, fila morta, orçamento e timeout. Tokens são estimados pelo simulador. Sem integração com LLM, comunicação externa ou dados reais. A autenticação é local, não IAM de produção. A política de ferramentas limita ações do simulador, não prova segurança generalizada contra prompt injection.

`npm run lint && npm run typecheck && npm run build && npm test`; teste integral em stack Docker descartável com `./scripts/validate.sh`. Código MIT.

[Spec](docs/SPEC.md) · [API](docs/API.md) · [Segurança](docs/THREAT_MODEL.md) · [Verificação](docs/VERIFICATION.md) · [English](README.md).

![Painel de agentes validado](docs/screenshots/dashboard.png)
