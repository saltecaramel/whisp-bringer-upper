import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

const APP_ID = 'io.github.tanaybhomia.Whisp';
const DESKTOP_ID = `${APP_ID}.desktop`;
const DISMISS = 'dismiss-whisp';
const KEYBINDING = 'toggle-whisp';
const SCALE = 0.96;
const DURATION = 140;

export default class WhispScratchpadExtension extends Extension {
    enable() {
        this._animation = null;
        this._restoring = null;
        // Start only after Mutter has made the actor visible.
        this._restoreId = global.window_manager.connect_after('unminimize', (_wm, actor) => {
            if (actor === this._restoring) {
                this._restoring = null;
                this._animate(actor, true);
            }
        });
        this._settings = this.getSettings();
        this._hiddenWindows = new Map();
        this._raisedWindows = new Map();
        this._pendingWindows = new Map();
        this._tracker = Shell.WindowTracker.get_default();
        this._createdId = global.display.connect('window-created', (_display, window) => {
            // Window identity can arrive after window-created, especially on Wayland.
            const id = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 250, () => {
                this._pendingWindows.delete(window);
                this._updateWindow(window);
                return GLib.SOURCE_REMOVE;
            });
            this._pendingWindows.set(window, id);
        });
        this._settingsId = this._settings.connect('changed::hide-from-window-list', () => this._updateWindows());
        this._updateWindows();
        Main.wm.addKeybinding(KEYBINDING, this._settings, Meta.KeyBindingFlags.IGNORE_AUTOREPEAT,
            Shell.ActionMode.NORMAL | Shell.ActionMode.OVERVIEW, () => this._toggle());
        this._escapeBound = false;
        this._focusId = global.display.connect('notify::focus-window', () => this._syncEscape());
        this._syncEscape();
    }

    disable() {
        global.window_manager.disconnect(this._restoreId);
        this._restoring = null;
        this._cancelAnimation();
        global.display.disconnect(this._focusId);
        if (this._escapeBound)
            Main.wm.removeKeybinding(DISMISS);
        Main.wm.removeKeybinding(KEYBINDING);
        global.display.disconnect(this._createdId);
        this._settings.disconnect(this._settingsId);
        for (const id of this._pendingWindows.values())
            GLib.source_remove(id);
        this._pendingWindows.clear();
        for (const [window, id] of this._hiddenWindows) {
            window.disconnect(id);
            window.show_in_window_list();
        }
        this._hiddenWindows.clear();
        for (const [window, id] of this._raisedWindows) {
            window.disconnect(id);
            window.unmake_above();
        }
        this._raisedWindows.clear();
        this._settings = null;
        this._tracker = null;
    }

    _windows() {
        return global.get_window_actors().map(actor => actor.meta_window).filter(window => this._isWhispWindow(window));
    }

    _isWhispWindow(window) {
        if (!window || window.get_window_type() !== Meta.WindowType.NORMAL)
            return false;
        const app = this._tracker.get_window_app(window);
        return app?.get_id() === DESKTOP_ID || window.get_gtk_application_id() === APP_ID ||
            window.get_sandboxed_app_id() === APP_ID || window.get_wm_class() === APP_ID;
    }

    _updateWindows() {
        for (const window of this._windows())
            this._updateWindow(window);
    }

    _updateWindow(window) {
        if (!this._isWhispWindow(window))
            return;
        // Keep the scratchpad visible without taking focus from the selected app.
        // Leave existing Always on Top choices alone on disable.
        if (!window.is_above() && !this._raisedWindows.has(window)) {
            window.make_above();
            const id = window.connect('unmanaged', () => this._raisedWindows.delete(window));
            this._raisedWindows.set(window, id);
        }
        if (this._settings.get_boolean('hide-from-window-list')) {
            if (!this._hiddenWindows.has(window) && !window.is_skip_taskbar()) {
                window.hide_from_window_list();
                const id = window.connect('unmanaged', () => this._hiddenWindows.delete(window));
                this._hiddenWindows.set(window, id);
            }
        } else if (this._hiddenWindows.has(window)) {
            window.disconnect(this._hiddenWindows.get(window));
            this._hiddenWindows.delete(window);
            window.show_in_window_list();
        }
    }

    _syncEscape() {
        const active = this._isWhispWindow(global.display.focus_window);
        if (active === this._escapeBound)
            return;

        if (active) {
            const action = Main.wm.addKeybinding(DISMISS, this._settings,
                Meta.KeyBindingFlags.IGNORE_AUTOREPEAT, Shell.ActionMode.NORMAL, () => {
                    const window = global.display.focus_window;
                    if (this._isWhispWindow(window))
                        this._dismiss(window);
                });
            this._escapeBound = action !== Meta.KeyBindingAction.NONE;
        } else {
            Main.wm.removeKeybinding(DISMISS);
            this._escapeBound = false;
        }
    }

    _cancelAnimation() {
        const actor = this._animation;
        if (!actor)
            return;
        this._animation = null;
        for (const property of ['scale-x', 'scale-y', 'opacity'])
            actor.remove_transition(property);
        this._resetActor(actor);
    }

    _resetActor(actor) {
        actor.set_scale(1, 1);
        actor.opacity = 255;
        actor.set_pivot_point(0, 0);
    }

    _animate(actor, showing) {
        this._cancelAnimation();
        this._animation = actor;
        actor.set_pivot_point(0.5, 0.5);
        if (showing) {
            actor.set_scale(SCALE, SCALE);
            actor.opacity = 0;
        }
        actor.ease({
            scale_x: showing ? 1 : SCALE,
            scale_y: showing ? 1 : SCALE,
            opacity: showing ? 255 : 0,
            duration: DURATION,
            mode: showing ? Clutter.AnimationMode.EASE_OUT_QUAD : Clutter.AnimationMode.EASE_IN_QUAD,
            onStopped: finished => {
                if (this._animation !== actor)
                    return;
                this._animation = null;
                this._resetActor(actor);
                if (finished && !showing && actor.meta_window?.get_compositor_private())
                    this._minimize(actor.meta_window);
            },
        });
    }

    _dismiss(window) {
        const actor = window.get_compositor_private();
        if (actor && !Main.overview.visible)
            this._animate(actor, false);
        else
            this._minimize(window);
    }

    _minimize(window) {
        // Mutter disallows minimization while skip-taskbar is set.
        const hidden = this._hiddenWindows.has(window);
        if (hidden)
            window.show_in_window_list();
        try {
            const actor = window.get_compositor_private();
            if (actor && window.can_minimize() && !window.minimized)
                Main.wm.skipNextEffect(actor);
            window.minimize();
        } finally {
            if (hidden)
                window.hide_from_window_list();
        }
    }

    _toggle() {
        const windows = this._windows();
        const workspace = global.workspace_manager.get_active_workspace();
        const visible = windows.find(w => !w.minimized && w.located_on_workspace(workspace));
        const window = visible ?? windows[0];
        if (!window) {
            const app = Shell.AppSystem.get_default().lookup_app(DESKTOP_ID);
            if (app)
                app.activate();
            else
                Main.notify('Whisp Scratchpad', 'Whisp was not found. Install the Whisp Flatpak first.');
            return;
        }
        this._updateWindow(window);
        if (visible) {
            this._dismiss(window);
            return;
        }
        // Bring Whisp to the current workspace instead of switching away from it.
        window.change_workspace(workspace);
        const actor = window.get_compositor_private();
        if (window.minimized && actor && !Main.overview.visible) {
            this._restoring = actor;
            Main.wm.skipNextEffect(actor);
        }
        window.unminimize();
        Main.activateWindow(window);
    }
}
