#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
npm ci --ignore-scripts --cache .npm-cache
npm audit --audit-level=low --cache .npm-cache
npm run lint
npm run typecheck
npm run build
npm test
npm run setup
set -a
source .env
set +a
docker compose config --quiet
docker compose up -d --build --wait api worker || { docker compose logs --tail=100; exit 1; }
docker compose exec -T -e ADMIN_TOKEN -e RABBIT_URL="amqp://demo:${RABBIT_PASSWORD}@rabbit:5672" worker node --test tests/broker.integration.js
before=$(curl -fsS -H "Authorization: Bearer $ADMIN_TOKEN" http://127.0.0.1:3007/api/state | node -pe "JSON.parse(require('fs').readFileSync(0)).tasks.length")
docker compose stop worker
docker compose restart db rabbit
docker compose up -d --wait api worker
after=$(curl -fsS -H "Authorization: Bearer $ADMIN_TOKEN" http://127.0.0.1:3007/api/state | node -pe "JSON.parse(require('fs').readFileSync(0)).tasks.length")
test "$before" = "$after"
npx playwright install --with-deps chromium
node tests/browser.js
