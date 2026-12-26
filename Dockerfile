# syntax=docker/dockerfile:1.7
# MEPro: single Render web service (Next.js + Express API)
# Build: docker build -t mepro .
# Run:   docker run --env-file .env -p 10000:10000 mepro

FROM node:22-bookworm-slim AS backend-deps
WORKDIR /workspace/mepro-backend
COPY mepro-backend/package*.json ./
RUN npm ci

FROM node:22-bookworm-slim AS backend-build
WORKDIR /workspace/mepro-backend
COPY --from=backend-deps /workspace/mepro-backend/node_modules ./node_modules
COPY mepro-backend/ ./
RUN npm run build

FROM node:22-bookworm-slim AS backend-runtime-deps
WORKDIR /workspace/mepro-backend
COPY mepro-backend/package*.json ./
RUN npm ci --omit=dev

FROM node:22-bookworm-slim AS web-deps
WORKDIR /workspace/mepro-web
COPY mepro-web/package*.json ./
RUN npm ci

FROM node:22-bookworm-slim AS web-build
WORKDIR /workspace/mepro-web
ARG NEXT_PUBLIC_API_BASE_URL=/api
ENV NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL}
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=web-deps /workspace/mepro-web/node_modules ./node_modules
COPY mepro-web/ ./
RUN npm run build

FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production
ENV PORT=10000
ENV API_PORT=5000
ENV HOSTNAME=0.0.0.0
ENV NEXT_TELEMETRY_DISABLED=1
ENV UPLOAD_DIR=/app/data/uploads
ENV AI_CACHE_DIR=/app/data/models
WORKDIR /app

# Runtime dependencies only. Keep backend node_modules because Transformers.js
# and ONNX Runtime load native binaries at runtime.
COPY --from=backend-runtime-deps /workspace/mepro-backend/node_modules ./backend/node_modules
COPY --from=backend-build /workspace/mepro-backend/dist ./backend/dist
COPY --from=backend-build /workspace/mepro-backend/package.json ./backend/package.json
COPY --from=web-build /workspace/mepro-web/.next/standalone ./web/
COPY --from=web-build /workspace/mepro-web/.next/static ./web/.next/static
COPY --from=web-build /workspace/mepro-web/public ./web/public
COPY docker-entrypoint.sh ./docker-entrypoint.sh

RUN mkdir -p /app/backend/uploads /app/backend/.cache/models \
 && chown -R node:node /app
USER node

EXPOSE 10000
HEALTHCHECK --interval=30s --timeout=5s --start-period=90s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:10000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["./docker-entrypoint.sh"]
