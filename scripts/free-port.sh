#!/bin/sh
# free-port.sh — kill whatever is listening on TCP <port> (default 8081).
#
# Used by `bun run dev:app` so Expo's port is always free before the dev
# server starts. TERM first; any survivor after a short grace window gets
# SIGKILL. Never prompts: if something holds the port, it goes.
set -u

PORT="${1:-8081}"

pids=$(lsof -ti tcp:"$PORT" -sTCP:LISTEN 2>/dev/null || true)
if [ -z "$pids" ]; then
  echo "port $PORT is free"
  exit 0
fi

for pid in $pids; do
  name=$(ps -p "$pid" -o command= 2>/dev/null | head -c 140)
  echo "freeing port $PORT: pid $pid ($name)"
done

kill $pids 2>/dev/null || true

# Grace window for a clean exit, then SIGKILL what is left.
tries=0
while [ "$tries" -lt 15 ]; do
  remaining=$(lsof -ti tcp:"$PORT" -sTCP:LISTEN 2>/dev/null || true)
  [ -z "$remaining" ] && exit 0
  sleep 0.2
  tries=$((tries + 1))
done

kill -9 $remaining 2>/dev/null || true
sleep 0.2
still=$(lsof -ti tcp:"$PORT" -sTCP:LISTEN 2>/dev/null || true)
if [ -n "$still" ]; then
  echo "port $PORT still held by: $still" >&2
  exit 1
fi
exit 0
