#!/usr/bin/env bash
# Copies site/ and server.mjs into /opt/luisal (owned by you after install.sh). No sudo, no restart
# needed for site/ changes; a changed server.mjs or rooms.mjs needs `sudo systemctl restart luisal`.
set -euo pipefail
cd "$(dirname "$0")/.."
node tools/build.mjs
DEST="${DEST:-/opt/luisal}"
rsync -a --delete site/ "$DEST/site/"
install -m 644 server.mjs rooms.mjs "$DEST/"
echo "[publish] site copied to $DEST"
curl -fsS -o /dev/null -w "[publish] local check: %{http_code}\n" http://127.0.0.1:8446/ || true
