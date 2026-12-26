#!/bin/sh
set -eu

: "${PORT:=10000}"
: "${API_PORT:=5000}"
: "${API_INTERNAL_URL:=http://127.0.0.1:${API_PORT}}"
export API_INTERNAL_URL
export NODE_ENV=production

# The Express API has its own internal port. Do not reuse Render's public
# PORT here: Next.js owns that port and proxies /api/* to this process.
cd /app/backend
PORT="$API_PORT" node dist/server.js &
API_PID=$!

cd /app/web
PORT="$PORT" HOSTNAME=0.0.0.0 node server.js &
WEB_PID=$!

shutdown() {
  kill -TERM "$API_PID" 2>/dev/null || true
  kill -TERM "$WEB_PID" 2>/dev/null || true
  wait "$API_PID" 2>/dev/null || true
  wait "$WEB_PID" 2>/dev/null || true
}
trap shutdown INT TERM

while kill -0 "$API_PID" 2>/dev/null && kill -0 "$WEB_PID" 2>/dev/null; do
  sleep 2
done

shutdown
exit 1
