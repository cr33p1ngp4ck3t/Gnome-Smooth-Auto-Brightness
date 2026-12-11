# Changelog

## v1.0.0 (2026-12-11)

- Initial release of `smooth-auto-brightness@cr33p1ngp4ck3t.github.com` for GNOME Shell 49–51.
- Syncs directly with `Main.brightnessManager.globalScale` (`0.0–1.0`) so the Quick Settings brightness slider stays aligned.
- Asymmetric exponential smoothing (`ema-alpha-up` / `ema-alpha-down`), dual brightness & lux deadbands, and cosine ease-in-out transitions (`<= 3s`).
- Manual override lux hold band (`[lux_min, lux_max]`) with adaptive learning stored in GSettings.
- UPower AC/battery scaling, Night Light capping, and GTK4/Adwaita `prefs.js` UI.
