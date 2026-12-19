# SDD — AI Agent Orchestration Demo (C1–C8)
## Scope and non-goals
Fictional support/sales inbox; asynchronous agent pipeline with a deterministic mock language provider. No real model calls, external network tools, actual customer data or real actions. Demonstrate orchestration, not LLM accuracy.
## Design
Express API with local bearer token; MySQL transactional sessions/messages/tasks/runs/tool calls/approvals/tickets/outbox. RabbitMQ durable work and dead queues; confirmed publishing, transactional outbox, worker acknowledges after commit. Short bounded mock execution under row lock prevents simultaneous duplicates; retry scheduling uses durable outbox timestamps. Duplicate deliveries skip nonqueued or mismatched attempts. Worker crash rolls back transaction. Provider interface accepts AbortSignal and token budget. Router chooses support/sales, lookup specialist reads static fictional knowledge, composer uses session history. Only coded lookup and synthetic ticket tools; user strings never become tool names. Explicit structured ticket intent creates task-scoped single-use approval; approve/reject transitions atomic. No public mutable demo.
## Acceptance
- C1: authenticated HTTP session/task creation writes task/outbox atomically, worker consumes actual broker message, result persists.
- C2: distinct specialist routing, lookup/composition, session history visible.
- C3: forced transient failure retries to completion; exhausted failures enter actual DLQ after 3 attempts.
- C4: bounded timeout and mock token budget stop the task.
- C5: unauthorized tool proposal denied; untrusted text cannot create ticket; explicit intent waits; approval applies only once to exact task/action; rejection cancels.
- C6: duplicate broker delivery ignored; durable tasks survive DB/broker restart.
- C7: functional React dashboard, actual Chromium screenshot, mobile reflow.
- C8: clean install, lint/typecheck/build, tests, dependency audit, CI, bilingual docs, MIT and tagged release only after validation.
