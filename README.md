# AI Agent Orchestration Demo
**Validated v0.1.0 · MOCK provider · no external model or actions.**

A fictional customer-service queue with sales/support routing, knowledge lookup, reply composition, session history, and human approval of a synthetic ticket. React dashboard, Node.js/TypeScript rules, MySQL persistence, RabbitMQ durable delivery.

```mermaid
flowchart LR
 UI[React dashboard] --> API[Express API]
 API --> DB[(MySQL + outbox)]
 DB --> Relay[Confirm publisher]
 Relay --> MQ[RabbitMQ]
 MQ --> W[Worker + mock specialists]
 W --> DB
 W --> DLQ[Dead queue via outbox]
```

## Run locally
Node 26.5.0, Docker Compose v2.
```sh
npm ci --ignore-scripts
npm run setup
docker compose up -d --build api worker
```
Open http://127.0.0.1:3007 and use your generated ADMIN_TOKEN from .env privately. Create a session, queue a request, select a simulation scenario, and inspect its audit history. A ticket request pauses until explicitly approved or rejected. No external messages, model costs or real customer data.

## Design and limits
Confirmed persistent publish from transactional outbox; at-least-once transport, task-row lock and attempt check deduplicate effects. Short mock execution within a SQL transaction; no production-scale claim. Bounded retries, terminal dead queue, token budget and timeout; mock token estimates, not actual LLM usage. Structured intent and one-time approval gate the synthetic ticket; free text cannot grant permissions. Mock provider interface only; no real provider configured or validated. Single local administrator; not production IAM or comprehensive prompt-injection defense.

## Validate
`npm run lint && npm run typecheck && npm run build && npm test`. Full disposable Docker integration: `./scripts/validate.sh`. Stop with `docker compose down`. Only use `down -v` to intentionally delete your demo data.

[Specification](docs/SPEC.md) · [API](docs/API.md) · [Threat model](docs/THREAT_MODEL.md) · [Verification](docs/VERIFICATION.md) · [Português](README.pt-BR.md). MIT.

![Verified agent dashboard](docs/screenshots/dashboard.png)
