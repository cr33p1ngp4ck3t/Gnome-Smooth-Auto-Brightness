#!/usr/bin/env bash
set -euo pipefail

UUID="smooth-auto-brightness@cr33p1ngp4ck3t.github.com"
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC_DIR="${REPO_ROOT}/extension/${UUID}"
DEST_DIR="${HOME}/.local/share/gnome-shell/extensions/${UUID}"

mkdir -p "$(dirname "${DEST_DIR}")"
rm -rf "${DEST_DIR}"
cp -a "${SRC_DIR}" "${DEST_DIR}"

glib-compile-schemas "${DEST_DIR}/schemas"

# Remove legacy @local dev folder if present
if [[ -d "${HOME}/.local/share/gnome-shell/extensions/smooth-auto-brightness@local" ]]; then
    rm -rf "${HOME}/.local/share/gnome-shell/extensions/smooth-auto-brightness@local"
fi

# Disable GNOME's built-in auto-brightness so it does not fight the extension
if command -v gsettings >/dev/null 2>&1; then
    gsettings set org.gnome.settings-daemon.plugins.power ambient-enabled false || true
fi

if command -v gnome-extensions >/dev/null 2>&1; then
    gnome-extensions enable "${UUID}" || true
fi

echo "Installed ${UUID} to ${DEST_DIR}."
echo "If GNOME Shell does not detect it immediately on Wayland, log out and back in, then run:"
echo "  gnome-extensions enable ${UUID}"
