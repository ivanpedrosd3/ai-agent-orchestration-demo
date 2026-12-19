FROM node:26.5.0-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --ignore-scripts
COPY . .
RUN npm run typecheck && npm run build
FROM node:26.5.0-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY --from=build /app/dist dist
COPY src src
COPY scripts scripts
COPY migrations migrations
COPY tests tests
USER node
CMD ["node","src/server.js"]
