#!/bin/sh
set -eu

: "${PORT:=10000}"
: "${API_PORT:=5000}"
: "${API_INTERNAL_URL:=http://127.0.0.1:${API_PORT}}"
export PORT API_PORT API_INTERNAL_URL
export NODE_ENV=production

cd /app/backend
node dist/server.js &
API_PID=$!

shutdown() {
  kill -TERM "$API_PID" 2>/dev/null || true
  kill -TERM "$WEB_PID" 2>/dev/null || true
  wait "$API_PID" 2>/dev/null || true
  wait "$WEB_PID" 2>/dev/null || true
}
trap shutdown INT TERM

cd /app/web
node server.js &
WEB_PID=$!

# If either process exits, stop the other and fail the container.
while kill -0 "$API_PID" 2>/dev/null && kill -0 "$WEB_PID" 2>/dev/null; do
  sleep 2
done

shutdown
exit 1
