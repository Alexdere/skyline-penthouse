#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is required to run Skyline Penthouse."
  echo "Install Node.js 20+ from https://nodejs.org/ and run this script again."
  exit 1
fi

if [ ! -d "node_modules" ]; then
  echo "Installing dependencies..."
  npm install
fi

PORT="${PORT:-8080}"
URL="http://localhost:${PORT}"

echo "Starting Skyline Penthouse at ${URL} ..."
(
  sleep 1.2
  if command -v open >/dev/null 2>&1; then
    open "${URL}" >/dev/null 2>&1 || true
  elif command -v xdg-open >/dev/null 2>&1; then
    xdg-open "${URL}" >/dev/null 2>&1 || true
  fi
) &

exec node server.js
