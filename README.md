# Whisp Bringer Upper

Press **Ctrl+Space** to bring [Whisp](https://github.com/tanaybhomia/Whisp) to your current workspace. Type a note, then press **Escape** or **Ctrl+Space** to tuck it away. Whisp stays running so you can pick up where you left off.

This independent GNOME Shell extension works with the [Whisp Flatpak](https://flathub.org/apps/io.github.tanaybhomia.Whisp). Whisp handles editing and saving your notes. The extension manages shortcuts and window behavior.

## Install on GNOME 50

Tested on GNOME Shell 50 under Wayland with Whisp 1.8.0.

1. Install Whisp and make sure Ctrl+Space is free in GNOME, Whisp and your input method.
2. Download and extract this repository. Copy the entire `whisp-scratchpad@local` folder into `~/.local/share/gnome-shell/extensions/`. Keep the folder name as it is so GNOME can identify the extension.
3. Log out and back in, then enable **Whisp Scratchpad** in the Extensions app.

## How it behaves

- **Ctrl+Space** launches Whisp if needed, brings it forward if another app has focus, or minimizes it if it's already focused.
- **Escape** dismisses the main window, even when you're using an embedded control such as search.
- The window fades and scales over 140 ms when dismissed or restored. The first launch uses GNOME's usual animation.
- Whisp's main window is hidden from window lists by default. Pinned dock icons may remain visible.

See the [settings guide](whisp-scratchpad@local/README.md#customize) to change the shortcut, keep Whisp in window lists or let Whisp handle Escape.

## Acknowledgements

[Wisp](https://github.com/sulemaanhamza/wisp), a beautifully simple macOS scratchpad, inspired this extension. I wanted the same quick way to summon and dismiss a scratchpad on GNOME.

Thanks to Tanay Bhomia for building [Whisp](https://github.com/tanaybhomia/Whisp), the GNOME app that handles the note-taking.

## AI-assisted development

OpenAI Codex generated the extension code. I directed the design, tested it on my GNOME 50 Wayland desktop and used that feedback to refine the shortcuts and animations. This is an independent project with no official affiliation with Whisp or GNOME.
