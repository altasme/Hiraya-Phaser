#!/bin/sh
# Publishes dist-cf/ to the R2 bucket as an immutable build folder <id>/ and switches the live pointer LAST (so visitors never see a half-uploaded build).
# Rollback = `sh deploy/cloudflare/publish.sh --switch <older id>`. Needs: CLOUDFLARE_ACCOUNT_ID; the API token comes from the network proxy (Claude sessions) or CLOUDFLARE_API_TOKEN; wrangler (WRANGLER, default npx wrangler@4).
set -eu
cd "$(dirname "$0")/../.."
: "${CLOUDFLARE_ACCOUNT_ID:?}"; export CLOUDFLARE_API_TOKEN="${CLOUDFLARE_API_TOKEN:-proxy-injected}"
W="${WRANGLER:-npx --yes wrangler@4}"; BUCKET="${BUCKET:-hiraya-vs1-assets}"
if [ "${1:-}" = "--switch" ]; then ID="$2"; else
  [ -f dist-cf/index.html ] || { echo "run deploy/cloudflare/build_assets.sh first" >&2; exit 1; }
  ID=b$( (cd dist-cf && find . -type f | sort | xargs sha256sum) | sha256sum | cut -c1-10)
  echo "publishing build $ID"
  (cd dist-cf && find . -type f | sed 's#^\./##' | sort) > /tmp/hiraya_cf_files.txt
  # six uploads at a time
  xargs -P 6 -I{} sh -c 'f="{}"; case "$f" in *.html) t=text/html;; *.js) t=text/javascript;; *.css) t=text/css;; *.json) t=application/json;; *.png) t=image/png;; *.webp) t=image/webp;; *.ttf) t=font/ttf;; *.svg) t=image/svg+xml;; *) t=application/octet-stream;; esac; '"$W"' r2 object put "'"$BUCKET"'/'"$ID"'/$f" --file "dist-cf/$f" --content-type "$t" --remote >/dev/null || { echo "FAILED $f" >&2; exit 255; }' < /tmp/hiraya_cf_files.txt
fi
printf '%s' "$ID" > /tmp/hiraya_current.txt
$W r2 object put "$BUCKET/current" --file /tmp/hiraya_current.txt --content-type text/plain --remote >/dev/null
echo "live build is now $ID"
