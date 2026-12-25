#!/bin/sh
# Stop the playtest started by tools/playtest_start.sh (SIGTERM, which drops the throwaway database); logs stay in playtest-logs/.
[ -f .playtest.pid ] || { echo "no .playtest.pid: nothing to stop"; exit 0; }
P=$(cat .playtest.pid)
if kill -0 "$P" 2>/dev/null; then kill "$P"; i=0; while kill -0 "$P" 2>/dev/null && [ $i -lt 20 ]; do i=$((i+1)); sleep 1; done; kill -0 "$P" 2>/dev/null && { kill -9 "$P"; echo "needed SIGKILL"; }; fi
rm -f .playtest.pid; echo "stopped; logs kept in $(cat .playtest.logdir 2>/dev/null)"
