# Whisp Scratchpad

A GNOME Shell 50 companion for the installed `io.github.tanaybhomia.Whisp` app. Press **Ctrl+Space** to show or hide Whisp on the current workspace. Press **Escape** to minimize the focused main window. This takes precedence over Escape in embedded controls such as search. The app remains running after minimization. A Whisp window already open on another workspace moves to the current workspace when summoned.

The extension asks GNOME to exclude Whisp's main window from window lists. Dock and switcher extensions may handle application icons differently, and a pinned Whisp icon can remain visible. Whisp's own dialogs remain ordinary windows. This is an independent extension, not part of Whisp.

Whisp stays above ordinary windows on the same workspace when you switch apps. Press **Ctrl+Space** once to hide it while keeping keyboard focus in the other app.

Whisp fades and scales between 96% and full size over 140 ms when dismissed or restored with the keyboard. The initial app launch uses GNOME’s usual opening animation.

## Install

1. Install Whisp from Flathub. Copy the entire `whisp-scratchpad@local` folder into `~/.local/share/gnome-shell/extensions/` (the folder name must match the UUID).
2. Log out and back in on Wayland so GNOME discovers the extension. Enable **Whisp Scratchpad** in Extensions or Extension Manager, or run `gnome-extensions enable whisp-scratchpad@local`.
3. Keep Ctrl+Space free in Whisp, input methods and other global shortcuts. GNOME’s Alt+Space window menu can stay enabled.

When updating, replace the installed folder including the compiled schema and log out and back in to reload the extension.

## Customize

With the extension installed, change its shortcut using a terminal (the value is a GSettings array of GTK accelerator strings):

```sh
gsettings --schemadir ~/.local/share/gnome-shell/extensions/whisp-scratchpad@local/schemas set org.gnome.shell.extensions.whisp-scratchpad toggle-whisp "['<Control><Shift>space']"
```

To keep Whisp in normal window lists:

```sh
gsettings --schemadir ~/.local/share/gnome-shell/extensions/whisp-scratchpad@local/schemas set org.gnome.shell.extensions.whisp-scratchpad hide-from-window-list false
```

Set it to `true` to hide it again. Disabling the extension restores windows it hid. To let Whisp handle Escape itself, set the extension’s `dismiss-whisp` key to `[]`. The upstream Whisp release also offers a global toggle in its own shortcut preferences, which may be sufficient if window-list behavior is not needed.

For troubleshooting, run `gnome-extensions info whisp-scratchpad@local` and check GNOME Shell logs with `journalctl --user -f -o cat /usr/bin/gnome-shell`. This extension targets GNOME Shell 50; it has not been verified on other versions.
