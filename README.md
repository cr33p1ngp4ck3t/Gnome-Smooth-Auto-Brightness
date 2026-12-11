# Smooth Auto Brightness

A lightweight GNOME Shell (49–51) extension for laptops with an ambient light sensor (`iio-sensor-proxy`). Replaces GNOME's aggressive built-in auto-brightness with Windows-like adaptive curves, smooth transitions, hysteresis, manual lux hold bands, and full Quick Settings slider sync.

## Features

- **100% Quick Settings slider sync:** Drives `Main.brightnessManager.globalScale` directly inside GNOME Shell so the slider stays synced with screen brightness.
- **Smooth & non-aggressive:** Asymmetric exponential smoothing (faster when brightening, gentler when dimming), dual brightness/lux deadbands, and an accelerated cosine ease-in-out glide (`<= 3s`).
- **Manual override lux hold band:** Adjusting the slider or brightness keys locks auto-brightness until ambient light moves outside a configurable `[lux_min, lux_max]` threshold around your current environment.
- **Adaptive learning:** Learns your preferred brightness at each light level from manual adjustments (with a Preferences GUI button to reset learned points).
- **Environment aware:** Scales brightness on battery (`org.freedesktop.UPower`) and caps brightness while Night Light is active (`org.gnome.SettingsDaemon.Color`).
- **Zero-layering friendly:** Pure GJS + GSettings extension (works cleanly on Fedora Silverblue / immutable distros).

## Requirements

- GNOME Shell `49`, `50`, or `51`
- `iio-sensor-proxy` running with a working ambient light sensor (`net.hadess.SensorProxy`)

## Installation

```bash
git clone https://github.com/cr33p1ngp4ck3t/gnome-smooth-auto-brightness.git
cd gnome-smooth-auto-brightness
./scripts/install.sh
```

On Wayland, log out and back in if GNOME Shell does not detect the new extension immediately, then run:

```bash
gnome-extensions enable smooth-auto-brightness@cr33p1ngp4ck3t.github.com
```

## Configuration

Open **Extension Manager** (or run `gnome-extensions prefs smooth-auto-brightness@cr33p1ngp4ck3t.github.com`) to customize:

- Minimum / maximum brightness bounds
- Battery multiplier and Night Light cap
- Transition duration, deadbands, and polling interval
- Adaptive learning and manual hold lux margins
- GNOME's built-in `ambient-enabled` compatibility toggle

## Packaging for extensions.gnome.org

```bash
./scripts/pack.sh
```

This creates `dist/smooth-auto-brightness@cr33p1ngp4ck3t.github.com.shell-extension.zip`, ready for GitHub Releases or uploading to [extensions.gnome.org](https://extensions.gnome.org/upload/).

## License

MIT — see [LICENSE](LICENSE).
