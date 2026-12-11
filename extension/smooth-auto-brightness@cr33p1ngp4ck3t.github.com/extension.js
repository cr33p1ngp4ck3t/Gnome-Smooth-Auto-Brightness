import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';

const DEFAULT_CURVE = [
    [0, 15],
    [5, 22],
    [25, 35],
    [100, 52],
    [300, 70],
    [800, 88],
    [2000, 100],
];

function parsePointsJson(raw, fallback) {
    try {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed))
            return fallback;
        const clean = parsed
            .filter(p => Array.isArray(p) && p.length === 2)
            .map(p => [Number(p[0]), Number(p[1])])
            .filter(([l, b]) => Number.isFinite(l) && Number.isFinite(b));
        return clean.length ? clean : fallback;
    } catch (_err) {
        return fallback;
    }
}

function effectiveCurve(baseCurve, learned) {
    const base = [...baseCurve].sort((a, b) => a[0] - b[0]);
    if (!learned.length)
        return base;
    const combined = [...learned];
    for (const [bl, bb] of base) {
        const covered = learned.some(
            ([ll]) => Math.abs(bl - ll) <= Math.max(2.0, 0.35 * Math.max(bl, ll))
        );
        if (!covered)
            combined.push([bl, bb]);
    }
    return combined.sort((a, b) => a[0] - b[0]);
}

function luxToBrightness(lux, minB, maxB, baseCurve, learned) {
    const curve = effectiveCurve(baseCurve, learned);
    let val;
    if (lux <= curve[0][0]) {
        val = curve[0][1];
    } else if (lux >= curve[curve.length - 1][0]) {
        val = curve[curve.length - 1][1];
    } else {
        val = curve[curve.length - 1][1];
        for (let i = 0; i < curve.length - 1; i++) {
            const [l0, b0] = curve[i];
            const [l1, b1] = curve[i + 1];
            if (lux >= l0 && lux <= l1) {
                const x0 = Math.log1p(Math.max(0, l0));
                const x1 = Math.log1p(Math.max(0, l1));
                const x = Math.log1p(Math.max(0, lux));
                const t = x1 === x0 ? 0 : (x - x0) / (x1 - x0);
                val = b0 + t * (b1 - b0);
                break;
            }
        }
    }
    return Math.max(minB, Math.min(maxB, Math.round(val)));
}

export default class SmoothAutoBrightnessExtension extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._cancellable = new Gio.Cancellable();

        this._globalScale = Main.brightnessManager?.globalScale ?? null;
        if (!this._globalScale) {
            console.warn('[smooth-auto-brightness] Main.brightnessManager.globalScale unavailable');
            return;
        }

        this._emaLux = null;
        this._lastCommittedTarget = null;
        this._lastTriggerLux = null;
        this._manualBand = null;
        this._isInternalUpdate = false;
        this._claimed = false;

        this._rampId = null;
        this._rampStartVal = null;
        this._rampTargetVal = null;
        this._rampStartTimeUs = 0;
        this._rampDurationUs = 0;

        this._manualDebounceId = null;
        this._tickId = null;
        this._scaleSignalId = null;
        this._settingsSignalId = null;
        this._sensorOwnerId = null;
        this._sensorProxy = null;
        this._colorProxy = null;
        this._upowerProxy = null;

        this._loadConfig();

        this._settingsSignalId = this._settings.connect('changed', (_s, key) => {
            this._loadConfig();
            if (key === 'poll-interval-sec')
                this._restartTickTimer();
            if (key === 'learned-points' || key === 'base-curve') {
                this._lastCommittedTarget = null;
                this._lastTriggerLux = null;
            }
        });

        this._scaleSignalId = this._globalScale.connect('notify::value', () => {
            this._onScaleChanged();
        });

        this._initProxies();
        this._restartTickTimer();
    }

    disable() {
        if (this._cancellable) {
            this._cancellable.cancel();
            this._cancellable = null;
        }
        if (this._tickId !== null) {
            GLib.source_remove(this._tickId);
            this._tickId = null;
        }
        if (this._rampId !== null) {
            GLib.source_remove(this._rampId);
            this._rampId = null;
        }
        if (this._manualDebounceId !== null) {
            GLib.source_remove(this._manualDebounceId);
            this._manualDebounceId = null;
        }
        if (this._globalScale && this._scaleSignalId !== null) {
            this._globalScale.disconnect(this._scaleSignalId);
            this._scaleSignalId = null;
        }
        if (this._settings && this._settingsSignalId !== null) {
            this._settings.disconnect(this._settingsSignalId);
            this._settingsSignalId = null;
        }
        if (this._sensorProxy && this._sensorOwnerId !== null) {
            this._sensorProxy.disconnect(this._sensorOwnerId);
            this._sensorOwnerId = null;
        }
        if (this._sensorProxy && this._claimed) {
            this._sensorProxy.call(
                'ReleaseLight',
                null,
                Gio.DBusCallFlags.NONE,
                -1,
                null,
                null
            );
            this._claimed = false;
        }
        this._sensorProxy = null;
        this._colorProxy = null;
        this._upowerProxy = null;
        this._globalScale = null;
        this._settings = null;
    }

    _loadConfig() {
        const minB = this._settings.get_int('min-brightness');
        const maxB = Math.max(minB, this._settings.get_int('max-brightness'));
        this._cfg = {
            minBrightness: minB,
            maxBrightness: maxB,
            hysteresisPercent: this._settings.get_int('hysteresis-percent'),
            luxHysteresisRatio: this._settings.get_double('lux-hysteresis-ratio'),
            emaAlphaUp: this._settings.get_double('ema-alpha-up'),
            emaAlphaDown: this._settings.get_double('ema-alpha-down'),
            pollIntervalSec: this._settings.get_double('poll-interval-sec'),
            maxRampDurationSec: this._settings.get_double('max-ramp-duration-sec'),
            rampTickMs: this._settings.get_int('ramp-tick-ms'),
            manualLuxMarginRatio: this._settings.get_double('manual-lux-margin-ratio'),
            manualLuxMinDelta: this._settings.get_double('manual-lux-min-delta'),
            learnMode: this._settings.get_boolean('learn-mode'),
            acMultiplier: this._settings.get_double('ac-multiplier'),
            batteryMultiplier: this._settings.get_double('battery-multiplier'),
            nightLightMaxBrightness: this._settings.get_int('night-light-max-brightness'),
            baseCurve: parsePointsJson(this._settings.get_string('base-curve'), DEFAULT_CURVE),
        };
        this._learned = parsePointsJson(this._settings.get_string('learned-points'), []);
    }

    _restartTickTimer() {
        if (this._tickId !== null) {
            GLib.source_remove(this._tickId);
            this._tickId = null;
        }
        const intervalMs = Math.max(200, Math.round(this._cfg.pollIntervalSec * 1000));
        this._tickId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, intervalMs, () => {
            this._step();
            return GLib.SOURCE_CONTINUE;
        });
    }

    _initProxies() {
        Gio.DBusProxy.new_for_bus(
            Gio.BusType.SYSTEM,
            Gio.DBusProxyFlags.NONE,
            null,
            'net.hadess.SensorProxy',
            '/net/hadess/SensorProxy',
            'net.hadess.SensorProxy',
            this._cancellable,
            (_source, res) => {
                try {
                    this._sensorProxy = Gio.DBusProxy.new_for_bus_finish(res);
                    this._sensorOwnerId = this._sensorProxy.connect('notify::g-name-owner', () => {
                        if (this._sensorProxy?.get_name_owner())
                            this._claimLight();
                    });
                    if (this._sensorProxy.get_name_owner())
                        this._claimLight();
                    this._step();
                } catch (err) {
                    if (!err.matches(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED))
                        console.warn(`[smooth-auto-brightness] SensorProxy init failed: ${err}`);
                }
            }
        );

        Gio.DBusProxy.new_for_bus(
            Gio.BusType.SESSION,
            Gio.DBusProxyFlags.NONE,
            null,
            'org.gnome.SettingsDaemon.Color',
            '/org/gnome/SettingsDaemon/Color',
            'org.gnome.SettingsDaemon.Color',
            this._cancellable,
            (_source, res) => {
                try {
                    this._colorProxy = Gio.DBusProxy.new_for_bus_finish(res);
                } catch (_err) {
                    this._colorProxy = null;
                }
            }
        );

        Gio.DBusProxy.new_for_bus(
            Gio.BusType.SYSTEM,
            Gio.DBusProxyFlags.NONE,
            null,
            'org.freedesktop.UPower',
            '/org/freedesktop/UPower',
            'org.freedesktop.UPower',
            this._cancellable,
            (_source, res) => {
                try {
                    this._upowerProxy = Gio.DBusProxy.new_for_bus_finish(res);
                } catch (_err) {
                    this._upowerProxy = null;
                }
            }
        );
    }

    _claimLight() {
        if (!this._sensorProxy)
            return;
        this._sensorProxy.call(
            'ClaimLight',
            null,
            Gio.DBusCallFlags.NONE,
            -1,
            this._cancellable,
            (_proxy, res) => {
                try {
                    this._sensorProxy?.call_finish(res);
                    this._claimed = true;
                } catch (_err) {
                    // Ignore cancelled / transient errors
                }
            }
        );
    }

    _isOnAcPower() {
        try {
            const val = this._upowerProxy?.get_cached_property('OnBattery');
            return val ? !Boolean(val.unpack()) : true;
        } catch (_err) {
            return true;
        }
    }

    _isNightLightActive() {
        try {
            const val = this._colorProxy?.get_cached_property('NightLightActive');
            return val ? Boolean(val.unpack()) : false;
        } catch (_err) {
            return false;
        }
    }

    _getLux() {
        try {
            const val = this._sensorProxy?.get_cached_property('LightLevel');
            return val !== null && val !== undefined ? Number(val.unpack()) : null;
        } catch (_err) {
            return null;
        }
    }

    _setScale(frac) {
        if (!this._globalScale)
            return;
        const clamped = Math.max(0.0, Math.min(1.0, frac));
        this._isInternalUpdate = true;
        try {
            this._globalScale.value = clamped;
        } finally {
            this._isInternalUpdate = false;
        }
    }

    _onScaleChanged() {
        if (this._isInternalUpdate)
            return;
        if (Main.screenShield?.locked || Main.brightnessManager?.dimming)
            return;

        if (this._rampId !== null) {
            GLib.source_remove(this._rampId);
            this._rampId = null;
        }

        if (this._manualDebounceId !== null)
            GLib.source_remove(this._manualDebounceId);

        this._manualDebounceId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 600, () => {
            this._manualDebounceId = null;
            this._onManualSettled();
            return GLib.SOURCE_REMOVE;
        });
    }

    _onManualSettled() {
        if (!this._globalScale || this._emaLux === null || !this._settings)
            return;

        const userPct = Math.round(this._globalScale.value * 100);
        const margin = Math.max(
            this._cfg.manualLuxMinDelta,
            this._cfg.manualLuxMarginRatio * this._emaLux
        );
        const luxMin = Math.max(0.0, this._emaLux - margin);
        const luxMax = this._emaLux + margin;
        this._manualBand = [luxMin, luxMax];

        if (this._cfg.learnMode)
            this._recordLearned(this._emaLux, userPct);

        console.debug(
            `[smooth-auto-brightness] Manual ${userPct}% at lux=${this._emaLux.toFixed(1)}; holding [${luxMin.toFixed(1)}, ${luxMax.toFixed(1)}]`
        );
    }

    _recordLearned(lux, pct) {
        const luxVal = Math.round(Math.max(0, lux) * 10) / 10;
        const idx = this._learned.findIndex(
            ([ll]) => Math.abs(luxVal - ll) <= Math.max(2.0, 0.25 * Math.max(luxVal, ll))
        );
        if (idx >= 0) {
            const [ll, lb] = this._learned[idx];
            this._learned[idx] = [
                Math.round(((ll + luxVal) / 2) * 10) / 10,
                Math.round((0.4 * lb + 0.6 * pct) * 10) / 10,
            ];
        } else {
            this._learned.push([luxVal, pct]);
        }
        const sorted = [...this._learned].sort((a, b) => a[0] - b[0]);
        this._learned = sorted;
        this._settings.set_string('learned-points', JSON.stringify(sorted));
    }

    _startRampTo(targetPct) {
        if (!this._globalScale)
            return;
        const targetFrac = Math.max(0.0, Math.min(1.0, targetPct / 100));
        const startFrac = this._globalScale.value;
        const delta = Math.abs(targetFrac - startFrac);

        if (delta < 0.005) {
            this._setScale(targetFrac);
            return;
        }

        const durSec = Math.max(0.4, Math.min(this._cfg.maxRampDurationSec, delta * 6.0));
        this._rampStartVal = startFrac;
        this._rampTargetVal = targetFrac;
        this._rampStartTimeUs = GLib.get_monotonic_time();
        this._rampDurationUs = Math.round(durSec * 1_000_000);

        if (this._rampId !== null)
            return;

        const tickMs = Math.max(16, this._cfg.rampTickMs);
        this._rampId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, tickMs, () => {
            if (!this._globalScale) {
                this._rampId = null;
                return GLib.SOURCE_REMOVE;
            }
            const elapsedUs = GLib.get_monotonic_time() - this._rampStartTimeUs;
            const t = this._rampDurationUs <= 0
                ? 1.0
                : Math.min(1.0, elapsedUs / this._rampDurationUs);
            const eased = 0.5 * (1.0 - Math.cos(Math.PI * t));
            const nextVal = this._rampStartVal + (this._rampTargetVal - this._rampStartVal) * eased;
            this._setScale(nextVal);

            if (t >= 1.0) {
                this._rampId = null;
                return GLib.SOURCE_REMOVE;
            }
            return GLib.SOURCE_CONTINUE;
        });
    }

    _step() {
        if (!this._globalScale || Main.screenShield?.locked || Main.brightnessManager?.dimming)
            return;

        const rawLux = this._getLux();
        if (rawLux === null)
            return;

        if (this._emaLux === null) {
            this._emaLux = rawLux;
        } else {
            const alpha = rawLux > this._emaLux ? this._cfg.emaAlphaUp : this._cfg.emaAlphaDown;
            this._emaLux = alpha * rawLux + (1 - alpha) * this._emaLux;
        }

        if (this._manualBand !== null) {
            const [luxMin, luxMax] = this._manualBand;
            if (this._emaLux >= luxMin && this._emaLux <= luxMax)
                return;
            this._manualBand = null;
            this._lastCommittedTarget = null;
            this._lastTriggerLux = null;
        }

        let target = luxToBrightness(
            this._emaLux,
            this._cfg.minBrightness,
            this._cfg.maxBrightness,
            this._cfg.baseCurve,
            this._learned
        );

        const mult = this._isOnAcPower() ? this._cfg.acMultiplier : this._cfg.batteryMultiplier;
        target = Math.round(target * mult);
        if (this._isNightLightActive())
            target = Math.min(target, this._cfg.nightLightMaxBrightness);

        target = Math.max(this._cfg.minBrightness, Math.min(this._cfg.maxBrightness, target));

        const luxChangedEnough =
            this._lastTriggerLux === null ||
            Math.abs(this._emaLux - this._lastTriggerLux) >=
                Math.max(2.0, this._cfg.luxHysteresisRatio * this._lastTriggerLux);

        if (
            this._lastCommittedTarget === null ||
            (Math.abs(target - this._lastCommittedTarget) >= this._cfg.hysteresisPercent &&
                luxChangedEnough)
        ) {
            this._startRampTo(target);
            this._lastCommittedTarget = target;
            this._lastTriggerLux = this._emaLux;
        }
    }
}
