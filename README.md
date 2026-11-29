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

3. Press the prefix, then a tmux key: `%` or `"` to split, an arrow to move (press more arrows within half a second without the prefix), `z` to zoom, `c` for a new tab, `n` and `p` for the next and previous tab, `1` to `9` for a tab, `0` for the tenth. Esc cancels.

To change a key, add it to the `mod:tmux-keys` section with a tmux keys action, such as `"|": "tmux-keys.split-window:right"`. `"tmux-keys.none"` turns a key off.
