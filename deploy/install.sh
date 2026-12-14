#!/usr/bin/env bash
# One-time setup for luis.al on this box (run as root: sudo deploy/install.sh):
#  1. /opt/luisal owned by the invoking user, with the site copied in
#  2. luisal.service on 127.0.0.1:8446 (sandboxed static server)
#  3. Cloudflare tunnel ingress luis.al + www.luis.al -> 8446, via paperplane's ingress script,
#     then cloudflared restart (Prism Cleave and Paper Plane blip for a second)
# The DNS records are a separate, non-root step (cloudflared tunnel route dns ...).
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "run with sudo" >&2; exit 1; }
HERE="$(cd "$(dirname "$0")/.." && pwd)"
APP_USER="${SUDO_USER:?run via sudo from your user}"
APP_DIR=/opt/luisal
NODE="$(command -v node)"

install -d -o "$APP_USER" -g "$APP_USER" -m 755 "$APP_DIR" "$APP_DIR/site"
sudo -u "$APP_USER" DEST="$APP_DIR" "$HERE/deploy/publish.sh" >/dev/null || true
sed -e "s|@APP_USER@|$APP_USER|g" -e "s|@APP_DIR@|$APP_DIR|g" -e "s|@NODE@|$NODE|g" \
  "$HERE/deploy/luisal.service" > /etc/systemd/system/luisal.service
systemctl daemon-reload
systemctl enable --now luisal.service
systemctl restart luisal.service
sleep 1
curl -fsS -o /dev/null -w "[install] luisal.service answers %{http_code}\n" http://127.0.0.1:8446/

INGRESS=/home/$APP_USER/paperplane/deploy/cloudflare-ingress.sh
HOSTNAME_PUBLIC=luis.al SERVICE_URL=http://127.0.0.1:8446 NO_RESTART=1 "$INGRESS"
HOSTNAME_PUBLIC=www.luis.al SERVICE_URL=http://127.0.0.1:8446 "$INGRESS"
echo "[install] done"
