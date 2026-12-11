<div align="center">

# ☀️ Smooth Auto Brightness

**Windows-like adaptive auto-brightness for GNOME Shell (49–51)**  
Smooth cosine transitions, asymmetric smoothing, manual lux hold bands, adaptive learning, and 100% Quick Settings slider sync.

<p>
  <a href="https://github.com/cr33p1ngp4ck3t/gnome-smooth-auto-brightness/stargazers">
    <img src="https://img.shields.io/github/stars/cr33p1ngp4ck3t/gnome-smooth-auto-brightness?style=for-the-badge&logo=github&color=f5c2e7&labelColor=1e1e2e" alt="GitHub Stars" />
  </a>
  <a href="https://github.com/cr33p1ngp4ck3t/gnome-smooth-auto-brightness/network/members">
    <img src="https://img.shields.io/github/forks/cr33p1ngp4ck3t/gnome-smooth-auto-brightness?style=for-the-badge&logo=git&color=cba6f7&labelColor=1e1e2e" alt="GitHub Forks" />
  </a>
  <a href="https://github.com/cr33p1ngp4ck3t/gnome-smooth-auto-brightness/issues">
    <img src="https://img.shields.io/github/issues/cr33p1ngp4ck3t/gnome-smooth-auto-brightness?style=for-the-badge&color=f38ba8&labelColor=1e1e2e" alt="GitHub Issues" />
  </a>
  <a href="https://github.com/cr33p1ngp4ck3t/gnome-smooth-auto-brightness/releases">
    <img src="https://img.shields.io/github/v/release/cr33p1ngp4ck3t/gnome-smooth-auto-brightness?style=for-the-badge&color=89b4fa&labelColor=1e1e2e" alt="Latest Release" />
  </a>
  <a href="https://github.com/cr33p1ngp4ck3t/gnome-smooth-auto-brightness/actions/workflows/ci.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/cr33p1ngp4ck3t/gnome-smooth-auto-brightness/ci.yml?style=for-the-badge&logo=githubactions&label=CI&labelColor=1e1e2e" alt="CI Status" />
  </a>
  <a href="https://github.com/cr33p1ngp4ck3t/gnome-smooth-auto-brightness/commits">
    <img src="https://img.shields.io/github/last-commit/cr33p1ngp4ck3t/gnome-smooth-auto-brightness?style=for-the-badge&color=a6e3a1&labelColor=1e1e2e" alt="Last Commit" />
  </a>
  <a href="LICENSE">
    <img src="https://img.shields.io/github/license/cr33p1ngp4ck3t/gnome-smooth-auto-brightness?style=for-the-badge&color=94e2d5&labelColor=1e1e2e" alt="MIT License" />
  </a>
  <img src="https://visitor-badge.laobi.icu/badge?page_id=cr33p1ngp4ck3t.gnome-smooth-auto-brightness" alt="Repo Views" />
</p>

<p>
  <img src="https://img.shields.io/badge/GNOME%20Shell-49%20%E2%80%93%2051-4A86CF?style=flat-square&logo=gnome&logoColor=white" alt="GNOME Shell 49-51" />
  <img src="https://img.shields.io/badge/Built%20with-GJS%20%2B%20GSettings-f7df1e?style=flat-square&logo=javascript&logoColor=black" alt="GJS + GSettings" />
  <img src="https://img.shields.io/badge/Display-Wayland%20%26%20X11-blueviolet?style=flat-square" alt="Wayland & X11" />
  <img src="https://img.shields.io/badge/Sensor-iio--sensor--proxy-teal?style=flat-square" alt="iio-sensor-proxy" />
  <img src="https://img.shields.io/badge/Silverblue-Zero%20Layering-blue?style=flat-square&logo=fedora&logoColor=white" alt="Fedora Silverblue Friendly" />
</p>

[Features](#-features) • [Screenshots](#-screenshots) • [Requirements](#-requirements) • [Installation](#-installation) • [Configuration](#-configuration) • [Packaging](#-packaging) • [Contributing](#-contributing)

</div>

---

A lightweight GNOME Shell extension for laptops with an ambient light sensor (`iio-sensor-proxy`). It replaces GNOME's aggressive built-in auto-brightness with smooth, predictable, Windows-like adaptive curves, hysteresis, manual lux hold bands, and native Quick Settings slider synchronization.

## ✨ Features

| Feature | Description |
| :--- | :--- |
| 🎚️ **100% Quick Settings Slider Sync** | Drives `Main.brightnessManager.globalScale` directly inside GNOME Shell so the Quick Settings slider and OSD always stay in sync with screen brightness. |
| 🌊 **Smooth & Non-Aggressive** | Asymmetric exponential smoothing (faster when brightening, gentler when dimming), dual brightness/lux deadbands, and an accelerated cosine ease-in-out glide (`<= 3s`). |
| ✋ **Manual Override Lux Hold Band** | Adjusting the slider or brightness keys locks auto-brightness until ambient light moves outside a configurable `[lux_min, lux_max]` threshold around your current environment. |
| 🧠 **Adaptive Learning** | Learns your preferred brightness at each light level from manual adjustments (includes a Preferences GUI button to reset learned points). |
| 🔋 **Environment Aware** | Scales brightness on battery (`org.freedesktop.UPower`) and caps brightness while Night Light is active (`org.gnome.SettingsDaemon.Color`). |
| ❄️ **Zero-Layering Friendly** | Pure GJS + GSettings extension — works cleanly on Fedora Silverblue and other immutable distributions without package layering. |

## 📸 Screenshots

<table>
  <tr>
    <td align="center">
      <img src="assets/image1.png" alt="Smooth Auto Brightness OSD — Higher Brightness Level" width="100%" />
      <br />
      <sub><b>Synced Brightness OSD</b> — Smooth ramp up in brighter ambient light</sub>
    </td>
    <td align="center">
      <img src="assets/image2.png" alt="Smooth Auto Brightness OSD — Dimmed Brightness Level" width="100%" />
      <br />
      <sub><b>Gentle Dimming Glide</b> — Asymmetric cosine transition in lower light</sub>
    </td>
  </tr>
</table>

## 📋 Requirements

- **GNOME Shell** `49`, `50`, or `51`
- **`iio-sensor-proxy`** running with a working ambient light sensor (`net.hadess.SensorProxy`)

## 🚀 Installation

Clone the repository and run the install script:

```bash
git clone https://github.com/cr33p1ngp4ck3t/gnome-smooth-auto-brightness.git
cd gnome-smooth-auto-brightness
./scripts/install.sh
```

> [!NOTE]
> On **Wayland**, log out and back in if GNOME Shell does not detect the new extension immediately.

Then enable the extension:

```bash
gnome-extensions enable smooth-auto-brightness@cr33p1ngp4ck3t.github.com
```

## ⚙️ Configuration

Open **Extension Manager** or launch the preferences dialog directly:

```bash
gnome-extensions prefs smooth-auto-brightness@cr33p1ngp4ck3t.github.com
```

Available settings:
- **Brightness Bounds:** Minimum and maximum brightness limits
- **Environment Multipliers:** Battery scaling factor and Night Light brightness cap
- **Transition Tuning:** Transition duration, brightness/lux deadbands, and polling interval
- **Smart Overrides:** Adaptive learning toggle (with reset) and manual hold lux margins
- **Compatibility:** GNOME's built-in `ambient-enabled` compatibility toggle

## 📦 Packaging for extensions.gnome.org

Build a distributable extension archive:

```bash
./scripts/pack.sh
```

This creates `dist/smooth-auto-brightness@cr33p1ngp4ck3t.github.com.shell-extension.zip`, ready for GitHub Releases or uploading to [extensions.gnome.org](https://extensions.gnome.org/upload/).

## 🤝 Contributing

Contributions, bug reports, and feature requests are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) and [CHANGELOG.md](CHANGELOG.md) for details.

## 📄 License

Distributed under the MIT License — see [LICENSE](LICENSE) for more information.

---

<div align="center">
  <sub>If this extension made your laptop display easier on the eyes, consider giving it a ⭐ on <a href="https://github.com/cr33p1ngp4ck3t/gnome-smooth-auto-brightness">GitHub</a>!</sub>
</div>
