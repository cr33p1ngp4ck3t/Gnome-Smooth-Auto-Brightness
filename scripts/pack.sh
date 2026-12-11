#!/usr/bin/env bash
set -euo pipefail

UUID="smooth-auto-brightness@cr33p1ngp4ck3t.github.com"
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
EXT_DIR="${REPO_ROOT}/extension/${UUID}"
OUT_DIR="${REPO_ROOT}/dist"

mkdir -p "${OUT_DIR}"

if command -v gnome-extensions >/dev/null 2>&1; then
    gnome-extensions pack "${EXT_DIR}" --force --out-dir="${OUT_DIR}"
    echo "Packed extension to ${OUT_DIR}/${UUID}.shell-extension.zip"
else
    echo "gnome-extensions CLI not found; run this on your host GNOME session." >&2
    exit 1
fi
