# Contributing

1. Clone the repo and install locally with `./scripts/install.sh`.
2. Validate your changes before opening a PR:
   - `python3 -m json.tool extension/smooth-auto-brightness@cr33p1ngp4ck3t.github.com/metadata.json >/dev/null`
   - `glib-compile-schemas --strict --dry-run extension/smooth-auto-brightness@cr33p1ngp4ck3t.github.com/schemas`
   - `bash -n scripts/*.sh`
3. Keep all file I/O asynchronous or backed by GSettings (no synchronous `Gio.File` calls inside `extension.js`) to remain compliant with extensions.gnome.org review guidelines.
