# herdr-tmux-keys

tmux's prefix and keys for the [Herdr](https://herdr.dev) desktop app: press your tmux prefix, then a tmux key, and Herdr does the same thing.

Work in progress: the mod is being built in small pull requests.

## Try it

1. Copy `mods/tmux-keys` into `~/.config/herdr-app/mods/`.
2. Bind your prefix in `~/.config/herdr-app/keys.json`. Add these lines to the sections already there, or add the sections, but don't replace the file: that would drop your other shortcuts. This example uses tmux's Ctrl+B:

   ```json
   {
     "global": { "ctrl-b": "mod.open:tmux-keys" },
     "mod:tmux-keys": { "ctrl-b": "tmux-keys.send-prefix" }
   }
   ```

   The first line opens prefix mode. The second is for pressing the prefix twice, which in tmux sends it to the program in the pane. For now it shows a "not yet" notice; without it, the second press would just close prefix mode.

3. Press the prefix, then a tmux key: `%` or `"` to split, an arrow to move (press more arrows within half a second without the prefix), `z` to zoom, `c` for a new tab, `n` and `p` for the next and previous tab, `1` to `9` for a tab, `0` for the tenth, `w` or `s` for Herdr's Go to… picker of tabs and spaces. Esc cancels.

To change a key, add it to the `mod:tmux-keys` section with a tmux keys action, such as `"|": "tmux-keys.split-window:right"`. `"tmux-keys.none"` turns a key off.

### Ready-made key sets

Add a set to the `mod:tmux-keys` section of `keys.json` once. Updating the mod never changes `keys.json`, so your keys stay.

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

Resizing isn't built yet: until it is, H/J/K/L show a "not yet" notice. pain-control's `\` and `_` (full-width splits) and `<` and `>` (move a window) have no Herdr command yet, so they aren't in the set.

## Real tmux inside Herdr

tmux keys takes its leader key everywhere in Herdr, so real tmux running in a pane never gets it. If you run tmux inside Herdr, for example with the [herdr-tmux](https://github.com/andrebras/herdr-tmux) mod, give tmux keys a different leader from your tmux prefix. For example, keep Ctrl+B for tmux and use Ctrl+Space for tmux keys:

```json
"global": { "ctrl-space": "mod.open:tmux-keys" },
"mod:tmux-keys": { "ctrl-space": "tmux-keys.send-prefix" }
```

Each leader then always goes to one place, whatever runs in the focused pane. tmux users do the same when they run tmux inside tmux.
