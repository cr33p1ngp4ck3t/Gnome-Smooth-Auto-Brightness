import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';
import { ExtensionPreferences } from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

function addSpinRow(group, settings, { key, title, subtitle, min, max, step, digits = 0 }) {
    const row = new Adw.SpinRow({
        title,
        subtitle,
        digits,
        adjustment: new Gtk.Adjustment({
            lower: min,
            upper: max,
            step_increment: step,
            page_increment: step * 5,
        }),
    });
    settings.bind(
        key,
        row,
        'value',
        Gio.SettingsBindFlags.DEFAULT
    );
    group.add(row);
    return row;
}

export default class SmoothAutoBrightnessPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();

        const page = new Adw.PreferencesPage({
            title: 'Auto Brightness',
            icon_name: 'display-brightness-symbolic',
        });
        window.add(page);

        // GNOME Built-in Compatibility
        try {
            const schemaSource = Gio.SettingsSchemaSource.get_default();
            if (schemaSource?.lookup('org.gnome.settings-daemon.plugins.power', true)) {
                const powerSettings = new Gio.Settings({
                    schema_id: 'org.gnome.settings-daemon.plugins.power',
                });
                const compatGroup = new Adw.PreferencesGroup({
                    title: 'GNOME Compatibility',
                    description: 'Keep GNOME built-in auto-brightness off so it does not fight this extension.',
                });
                const builtinRow = new Adw.SwitchRow({
                    title: 'GNOME Built-in Automatic Brightness',
                    subtitle: 'Recommended: Off',
                });
                powerSettings.bind(
                    'ambient-enabled',
                    builtinRow,
                    'active',
                    Gio.SettingsBindFlags.DEFAULT
                );
                compatGroup.add(builtinRow);
                page.add(compatGroup);
            }
        } catch (_err) {
            // Optional compatibility check
        }

        // Brightness Limits & Environment
        const rangeGroup = new Adw.PreferencesGroup({
            title: 'Brightness Limits & Environment',
        });
        addSpinRow(rangeGroup, settings, {
            key: 'min-brightness',
            title: 'Minimum Brightness (%)',
            subtitle: 'Floor in dark environments',
            min: 5,
            max: 80,
            step: 1,
        });
        addSpinRow(rangeGroup, settings, {
            key: 'max-brightness',
            title: 'Maximum Brightness (%)',
            subtitle: 'Ceiling in bright light',
            min: 20,
            max: 100,
            step: 1,
        });
        addSpinRow(rangeGroup, settings, {
            key: 'battery-multiplier',
            title: 'Battery Power Multiplier',
            subtitle: 'Scales target brightness when unplugged (e.g. 0.85 = 15% dimmer)',
            min: 0.4,
            max: 1.0,
            step: 0.05,
            digits: 2,
        });
        addSpinRow(rangeGroup, settings, {
            key: 'night-light-max-brightness',
            title: 'Night Light Max Brightness (%)',
            subtitle: 'Caps brightness while Night Light is active',
            min: 15,
            max: 100,
            step: 1,
        });
        page.add(rangeGroup);

        // Smoothing & Responsiveness
        const smoothGroup = new Adw.PreferencesGroup({
            title: 'Smoothing & Hysteresis',
        });
        addSpinRow(smoothGroup, settings, {
            key: 'max-ramp-duration-sec',
            title: 'Max Transition Duration (s)',
            subtitle: 'Upper bound for smooth ease-in-out transitions',
            min: 0.4,
            max: 6.0,
            step: 0.2,
            digits: 1,
        });
        addSpinRow(smoothGroup, settings, {
            key: 'hysteresis-percent',
            title: 'Brightness Deadband (%)',
            subtitle: 'Minimum brightness change required to trigger an update',
            min: 1,
            max: 20,
            step: 1,
        });
        addSpinRow(smoothGroup, settings, {
            key: 'lux-hysteresis-ratio',
            title: 'Lux Deadband Ratio',
            subtitle: 'Relative ambient light change required before adjusting',
            min: 0.02,
            max: 0.8,
            step: 0.02,
            digits: 2,
        });
        addSpinRow(smoothGroup, settings, {
            key: 'poll-interval-sec',
            title: 'Poll Interval (s)',
            subtitle: 'How often the ambient light sensor is sampled',
            min: 0.2,
            max: 10.0,
            step: 0.2,
            digits: 1,
        });
        page.add(smoothGroup);

        // Manual Override & Adaptive Learning
        const manualGroup = new Adw.PreferencesGroup({
            title: 'Manual Override & Adaptive Learning',
        });
        const learnRow = new Adw.SwitchRow({
            title: 'Adaptive Learning',
            subtitle: 'Learn your preferred brightness at each light level from manual adjustments',
        });
        settings.bind('learn-mode', learnRow, 'active', Gio.SettingsBindFlags.DEFAULT);
        manualGroup.add(learnRow);

        addSpinRow(manualGroup, settings, {
            key: 'manual-lux-margin-ratio',
            title: 'Manual Hold Lux Margin Ratio',
            subtitle: 'Holds manual brightness until ambient light leaves this +/- ratio',
            min: 0.05,
            max: 2.0,
            step: 0.05,
            digits: 2,
        });
        addSpinRow(manualGroup, settings, {
            key: 'manual-lux-min-delta',
            title: 'Manual Hold Minimum Lux Margin',
            subtitle: 'Minimum +/- lux threshold in dim environments',
            min: 2.0,
            max: 100.0,
            step: 1.0,
            digits: 0,
        });

        const resetRow = new Adw.ActionRow({
            title: 'Learned Brightness Curve',
            subtitle: 'Clear learned points and revert to the default curve',
        });
        const resetBtn = new Gtk.Button({
            label: 'Reset',
            valign: Gtk.Align.CENTER,
            css_classes: ['destructive-action'],
        });
        const updateResetState = () => {
            try {
                const pts = JSON.parse(settings.get_string('learned-points'));
                const count = Array.isArray(pts) ? pts.length : 0;
                resetRow.subtitle = count
                    ? `${count} learned point${count === 1 ? '' : 's'} saved`
                    : 'Using default curve (no learned points)';
                resetBtn.sensitive = count > 0;
            } catch (_err) {
                resetBtn.sensitive = true;
            }
        };
        updateResetState();
        const learnedChangedId = settings.connect('changed::learned-points', updateResetState);
        window.connect('close-request', () => {
            settings.disconnect(learnedChangedId);
            return false;
        });

        resetBtn.connect('clicked', () => {
            settings.set_string('learned-points', '[]');
        });
        resetRow.add_suffix(resetBtn);
        manualGroup.add(resetRow);

        page.add(manualGroup);
    }
}
