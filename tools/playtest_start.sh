#!/bin/sh
# Start the VS-1 human-playtest environment (throwaway database, guest + demo taming ON, labelled TEST BUILD) in the background and keep logs.
# Usage: sh tools/playtest_start.sh        (from the repo root, after the build steps of docs/PLAYTEST_SETUP.md)
# Env: TEST_DATABASE_URL (Postgres superuser URL, required), WILDLANDS_DIR (default ./.backend), PORT (default 8080), PLAYTEST_LOG_ROOT (default ./playtest-logs), BIND_HOST is not used: the launcher listens on 127.0.0.1 only.
set -eu
: "${TEST_DATABASE_URL:?set TEST_DATABASE_URL to a Postgres superuser URL (a throwaway database is created and dropped)}"
export WILDLANDS_DIR="${WILDLANDS_DIR:-$PWD/.backend}" PORT="${PORT:-8080}"
[ -f dist-playtest/index.html ] || { echo "dist-playtest missing: run npm run build:playtest"; exit 1; }
[ -f .playtest.pid ] && kill -0 "$(cat .playtest.pid)" 2>/dev/null && { echo "already running (pid $(cat .playtest.pid)); run sh tools/playtest_stop.sh first"; exit 1; }
LOG="${PLAYTEST_LOG_ROOT:-$PWD/playtest-logs}/$(date -u +%Y%m%dT%H%M%SZ)"; mkdir -p "$LOG"; export STACK_LOG_DIR="$LOG"
CLIENT=$(git rev-parse HEAD); BACKEND=$(sed -n 's/^commit=//p' backend.lock)
BUILD=$(find dist-playtest -type f ! -name '*.br' ! -name '*.gz' | LC_ALL=C sort | xargs sha256sum | sha256sum | cut -c1-16)
printf 'client_commit=%s\nbackend_pin=%s\nplaytest_build_tree_sha256_prefix=%s\nstarted_utc=%s\nport=%s\n' "$CLIENT" "$BACKEND" "$BUILD" "$(date -u +%FT%TZ)" "$PORT" > "$LOG/identifiers.txt"
setsid node tools/playtest.ts > "$LOG/launcher.log" 2>&1 &
echo $! > .playtest.pid; echo "$LOG" > .playtest.logdir
i=0; while [ $i -lt 90 ]; do grep -q "TEST BUILD ready" "$LOG/launcher.log" 2>/dev/null && break; kill -0 "$(cat .playtest.pid)" 2>/dev/null || { echo "launcher exited; see $LOG/launcher.log"; tail -5 "$LOG/launcher.log"; exit 1; }; i=$((i+1)); sleep 1; done
grep -q "TEST BUILD ready" "$LOG/launcher.log" || { echo "not ready after 90 s; see $LOG/launcher.log"; exit 1; }
cat "$LOG/identifiers.txt"; echo "url=http://127.0.0.1:$PORT/   guest: http://127.0.0.1:$PORT/?guest=1"; echo "logs=$LOG"
