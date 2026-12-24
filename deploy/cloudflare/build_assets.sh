#!/bin/sh
# Prepares dist-cf/ (the files published to R2) from the PRODUCTION build: no .br/.gz copies (Cloudflare compresses at the edge), 
set -eu
cd "$(dirname "$0")/../.."
[ -f dist/index.html ] || { echo "run npm run build first" >&2; exit 1; }
npm run gate >/dev/null            # the release gate must pass on dist before anything is uploaded
rm -rf dist-cf && cp -r dist dist-cf && find dist-cf \( -name '*.br' -o -name '*.gz' \) -delete
echo "dist-cf ready: $(find dist-cf -type f | wc -l) files, $(du -sm dist-cf | cut -f1) MB (headers and caching are set by deploy/cloudflare/worker.js)"
