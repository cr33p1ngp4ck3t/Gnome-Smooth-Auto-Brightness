#!/usr/bin/env bash
set -euo pipefail

UUID="smooth-auto-brightness@cr33p1ngp4ck3t.github.com"
DEST_DIR="${HOME}/.local/share/gnome-shell/extensions/${UUID}"

if command -v gnome-extensions >/dev/null 2>&1; then
    gnome-extensions disable "${UUID}" || true
fi

rm -rf "${DEST_DIR}"

if command -v gsettings >/dev/null 2>&1; then
    gsettings set org.gnome.settings-daemon.plugins.power ambient-enabled true || true
fi

echo "Uninstalled ${UUID} and re-enabled GNOME built-in auto-brightness."
