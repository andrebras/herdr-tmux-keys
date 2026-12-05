# tmux keys for Herdr

[![CI](https://github.com/andrebras/herdr-tmux-keys/actions/workflows/ci.yml/badge.svg)](https://github.com/andrebras/herdr-tmux-keys/actions/workflows/ci.yml)
[![License: Apache 2.0](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE)

**Your prefix, then a tmux key: Herdr does what tmux would.** tmux keys brings tmux's way of working to the [Herdr](https://herdr.dev) desktop app. Press the prefix, and a quiet `[prefix]` hint shows at the bottom of the window. Then `%` splits, the arrows move between panes, `z` zooms, `c` opens a tab and `1` goes to the first one, with no new shortcuts to learn.

<p align="center">
  <img src="demo.gif" width="720" alt="An animation of tmux keys in Herdr, with the keys pressed shown under the window. In an acme-web folder, Ctrl+B then % splits the pane to the right, and Ctrl+B then &quot; splits the right pane down, giving three panes. Ctrl+B then the left arrow moves to the left pane, where ls lists the files. Ctrl+B then z zooms that pane and unzooms it. Ctrl+B then x on another pane asks &quot;close this pane? (y/n)&quot;, and y closes it. Ctrl+B then c opens a new tab, and Ctrl+B then 1 goes back to the first tab.">
</p>

## Why tmux keys

- **tmux's keys, out of the box.** tmux's default prefix keys work as they do in tmux, including repeat: after the prefix, more arrows within half a second keep moving without the prefix.
- **Yours, once.** Change the prefix or any key in Herdr's own `keys.json`. Updating the mod never touches that file, and a ready-made set gives you the popular pain-control keys in one paste.
- **Honest.** A tmux key Herdr can't do yet shows a short notice saying so, instead of doing nothing.
- **Light.** No settings file, no background work: the mod runs only between the prefix and the next key.

## Install

Give the coding agent you run in Herdr this line:

```text
Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/andrebras/herdr-tmux-keys
```

Or by hand:

```sh
git clone https://github.com/andrebras/herdr-tmux-keys.git
cp -R herdr-tmux-keys/mods/tmux-keys ~/.config/herdr-app/mods/
herdr-app check ~/.config/herdr-app/mods/tmux-keys
```

Then bind your prefix in `~/.config/herdr-app/keys.json`. The repo's [`keys.json`](keys.json) has the two lines tmux keys expects; the agent merges it for you. By hand, add these lines to the sections already there, or add the sections. Don't replace the file: that would drop your other shortcuts.

```json
"global": { "ctrl-b": "mod.open:tmux-keys" },
"mod:tmux-keys": { "ctrl-b": "tmux-keys.send-prefix" }
```

The first line makes Ctrl+B open prefix mode. The second makes Ctrl+B pressed twice send Ctrl+B to the program in the pane, as tmux does. For another prefix, change the key in both lines. Many tmux users go back to the last tab with the prefix pressed twice instead: use `"tmux-keys.last-window"` in the second line. With `HERDR_APP_HOME` set, use that folder instead. To update, copy `mods/tmux-keys` again; your keys live in `keys.json`, outside it.

## Keys

After the prefix. "Repeats" means more presses within half a second work without the prefix, as tmux's `bind-key -r` keys do.

| Key                            | What it does                                        | Compared with tmux                                             |
| ------------------------------ | --------------------------------------------------- | -------------------------------------------------------------- |
| `%` `"`                        | Split right, split down                             | Same                                                           |
| ← ↑ → ↓                        | Go to the pane in that direction (repeats)          | Same                                                           |
| `o`                            | Go to the next pane                                 | Panes in Herdr's order                                         |
| Ctrl+arrow, Alt+arrow          | Resize by 1 cell, by 5 cells (repeats)              | Cells are estimated from the font size                         |
| `z`                            | Zoom the pane in or out                             | Same                                                           |
| `c` `n` `p`                    | New tab, next tab, previous tab                     | tmux's windows are Herdr's tabs                                |
| `l`                            | Go back to the last tab                             | The tab you were in at an earlier prefix press                 |
| `1`–`9`, `0`                   | Go to that tab; `0` is the tenth                    | Like tmux with `base-index 1`, since Herdr numbers tabs from 1 |
| `w` `s`                        | Open Herdr's Go to… picker of tabs and spaces       | tmux's sessions are Herdr's spaces                             |
| `x` `&`                        | Close the pane, close the tab, after a y/n question | Same: `y` closes, any other key cancels                        |
| Prefix twice                   | Send the prefix to the program in the pane          | Set by the second line of `keys.json`, as in Install           |
| Esc                            | Cancel                                              | Same                                                           |
| **Not built yet**              | Show a "not yet" notice                             |                                                                |
| `;` `{` `}` `,` `$` `T`        | Last pane, swap panes, rename tab, space or pane    |                                                                |
| `(` `)` `d` `[` `?`            | Previous and next space, detach, copy mode, help    |                                                                |
| **Not possible in Herdr**      | Show the reason                                     |                                                                |
| `Space` `M-1`–`M-5` `E`        | Preset layouts                                      | Herdr has no preset layouts yet                                |
| `!` `q`                        | Break a pane out, number the panes                  | Herdr has no command for these yet                             |
| `:` `'` `.` `/` `f` and others | tmux's command prompt, paste buffers, menus, clock  | Herdr has nothing like them                                    |

On Linux, Herdr's own Alt+arrow keys run before prefix mode sees them. To resize with prefix then Alt+arrow there, add lines such as `"alt-left": "tmux-keys.resize-pane:left:5"` to the `mod:tmux-keys` section.

## Change keys

Add a key to the `mod:tmux-keys` section of `keys.json`, with a tmux keys action. It runs ahead of tmux's default for that key:

```json
"mod:tmux-keys": {
  "|": "tmux-keys.split-window:right",
  "x": "tmux-keys.none"
}
```

`tmux-keys.none` turns a key off. The value must be a tmux keys action: a plain Herdr command would run without tmux keys knowing, so prefix mode would stay open.

| Action                                                            | What it does                                  |
| ----------------------------------------------------------------- | --------------------------------------------- |
| `split-window:right`, `split-window:down`                         | Split the pane                                |
| `select-pane:left` (`right`, `up`, `down`, `next`, `previous`)    | Go to another pane                            |
| `resize-pane:left` (`right`, `up`, `down`), with `:5` for 5 cells | Move the pane's border                        |
| `zoom-pane`                                                       | Zoom the pane in or out                       |
| `kill-pane`, `kill-window`                                        | Close the pane, the tab, after a y/n question |
| `new-window`, `next-window`, `previous-window`, `last-window`     | New tab, next, previous, last                 |
| `select-window:3`                                                 | Go to tab 3                                   |
| `choose-tree:windows`, `choose-tree:sessions`                     | Open Herdr's Go to… picker                    |
| `send-prefix`                                                     | Send the prefix to the program in the pane    |
| `none`                                                            | Do nothing                                    |

### Ready-made key sets

Paste a set into the `mod:tmux-keys` section once.

**pain-control style**, as the popular [tmux-pain-control](https://github.com/tmux-plugins/tmux-pain-control) plugin sets them: `|` and `-` split, h/j/k/l and Ctrl+h/j/k/l move, and H/J/K/L resize by 5.

```json
"mod:tmux-keys": {
  "|": "tmux-keys.split-window:right",
  "-": "tmux-keys.split-window:down",
  "h": "tmux-keys.select-pane:left",
  "j": "tmux-keys.select-pane:down",
  "k": "tmux-keys.select-pane:up",
  "l": "tmux-keys.select-pane:right",
  "ctrl-h": "tmux-keys.select-pane:left",
  "ctrl-j": "tmux-keys.select-pane:down",
  "ctrl-k": "tmux-keys.select-pane:up",
  "ctrl-l": "tmux-keys.select-pane:right",
  "shift-h": "tmux-keys.resize-pane:left:5",
  "shift-j": "tmux-keys.resize-pane:down:5",
  "shift-k": "tmux-keys.resize-pane:up:5",
  "shift-l": "tmux-keys.resize-pane:right:5"
}
```

pain-control's `\` and `_` (full-width splits) and `<` and `>` (move a window) have no Herdr command yet, so they aren't in the set.

## Real tmux inside Herdr

tmux keys takes its prefix everywhere in Herdr, so real tmux running in a pane, such as tmux on a server over ssh or with the [herdr-tmux](https://github.com/andrebras/herdr-tmux) mod, only gets it when you press the prefix twice. If you use tmux in a pane often, give tmux keys a different prefix from your tmux one. For example, keep Ctrl+B for tmux and use Ctrl+Space for tmux keys:

```json
"global": { "ctrl-space": "mod.open:tmux-keys" },
"mod:tmux-keys": { "ctrl-space": "tmux-keys.send-prefix" }
```

Each prefix then always goes to one place, whatever runs in the focused pane. tmux users do the same when they run tmux inside tmux. With one prefix for both, the prefix pressed twice sends it on to tmux, as tmux does for tmux inside tmux, but every tmux key then needs the extra press.

<details>
<summary><strong>How it works</strong></summary>

- **Prefix mode.** The prefix opens the mod as an invisible, window-sized popup. It takes the keyboard, shows the hint above the status bar, runs the next key's action and closes. A repeatable action keeps it open for 500 milliseconds, tmux's default `repeat-time`. Closing a pane or a tab keeps it open for a y/n question in the hint instead. Esc closes it, as it closes any Herdr popup, and so does anything else that takes the keyboard, such as another mod's popup.
- **Keys.** Herdr runs the `mod:tmux-keys` section of `keys.json` first, while the popup has the keyboard, and sends those actions to the mod. Any other key is looked up in tmux's default table.
- **Last tab.** Herdr doesn't tell mods which tab came before, so tmux keys remembers the tab at each prefix press, in the mod's storage.

</details>

<details>
<summary><strong>What it reads and runs</strong></summary>

- **Reads:** Herdr's panes, tabs, spaces, font size and key bindings (to find your prefix), at each key press.
- **Asks Herdr to:** split, focus, resize and zoom panes, make and select tabs, open its Go to… picker, and send the prefix to the focused terminal for `send-prefix`. It closes a pane or a tab only after you answer `y` to its question.
- **Stores:** the last two tabs, in the mod's storage. It runs no programs and makes no network requests.

</details>

## More

- [CHANGELOG.md](CHANGELOG.md): what changed in each version.
- [RECIPE.md](RECIPE.md): how the mod is built, and why.
- [CONTRIBUTING.md](CONTRIBUTING.md): set up, run the checks, send a change.
- [SECURITY.md](SECURITY.md): report a vulnerability privately.
- [Apache License 2.0](LICENSE).
