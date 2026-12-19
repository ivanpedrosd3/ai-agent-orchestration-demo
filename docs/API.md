# HTTP API
Local port 3007. All /api routes require Authorization: Bearer <local token>. JSON only. GET /health checks SQL.
- POST /api/sessions: {label} (1–100 characters) => 201 {id}.
- POST /api/tasks: {sessionId, prompt, scenario, intent, budget}; scenario normal/retry/fail/timeout/unauthorized; intent reply/ticket; budget 1–1000; prompt 1–1000 characters => 201 {id}, 404 unknown session.
- GET /api/state: bounded latest session/task/message/run/tool lists, approvals and tickets, for local administrator.
- POST /api/tasks/:id/decision: {decision:"approve"|"reject"} => 200; 409 if no pending approval. No action override or arguments accepted.
- 400 invalid schema, 401 unauthenticated, 500 sanitized error.
