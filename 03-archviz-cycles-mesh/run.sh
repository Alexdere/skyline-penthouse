#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
if [ ! -d "node_modules" ] && [ ! -d "../node_modules" ]; then npm install; fi
PORT=8083 node server.js &
sleep 1
command -v xdg-open >/dev/null && xdg-open http://localhost:8083 || true
wait
