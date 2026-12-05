# Recipe

How tmux keys is built, and why it is built that way. Read this to rebuild the mod or to extend it without undoing a decision by accident. The [README](README.md) explains how to use it; [CONTRIBUTING.md](CONTRIBUTING.md) explains how to send a change.

## What it is

tmux is a terminal multiplexer: it splits one terminal into panes and windows. Its keys work in two steps. You press a prefix key (Ctrl+B by default), then one more key, such as `%` to split. tmux keys gives the [Herdr](https://herdr.dev) desktop app that way of working. Herdr does the work with its own panes, tabs and spaces; tmux's windows are Herdr's tabs, and tmux's sessions are Herdr's spaces.

The mod copies tmux's behaviour. It does not read your `.tmux.conf`, tmux's settings file. Running real tmux and its settings inside Herdr is the job of a separate mod, [herdr-tmux](https://github.com/andrebras/herdr-tmux). Keeping the two apart keeps this mod small: it only has to know tmux's defaults, not tmux's whole configuration language.

## Files

All code is in `mods/tmux-keys/`. Only `main.js` talks to Herdr. The other modules import nothing from Herdr, so Node.js can test them (the tests are in `tests/`).

- `mod.json` tells Herdr how to show the mod: as a popup with no frame.
- `main.js` is the popup: it takes the keyboard, shows the hint and runs Herdr commands.
- `keys.js` turns a key press into tmux's name for it (`C-b`, `M-Left`, `%`), and back into Herdr's spelling (`ctrl-b`, `alt-left`). It also finds the prefix in Herdr's key bindings.
- `actions.js` lists the actions, named after the tmux commands they copy (`split-window`, `select-pane`), and reads an action's text, such as `resize-pane:left:5`.
- `defaults.js` is tmux's default prefix table, as actions, plus the keys Herdr can't do, each with the reason.
- `mode.js` is prefix mode: one key after the prefix, repeat, and the notice for a key Herdr can't do.
- `steps.js` turns an action into the Herdr commands to run, or into a notice saying why it can't.

## Keys

The default keys are tmux's own prefix table, copied into `defaults.js` from `tmux -f /dev/null list-keys -T prefix`. Starting from tmux's defaults means a tmux user has nothing new to learn.

Personal changes live in Herdr's own key file, `~/.config/herdr-app/keys.json`, in a `mod:tmux-keys` section. Each value there is a tmux keys action written as `tmux-keys.<action>`, for example `"|": "tmux-keys.split-window:right"`. This has two benefits. Updating the mod replaces its folder but never touches `keys.json`, so your keys survive. And the mod needs no settings file of its own.

A value must be a tmux keys action, not a plain Herdr command. Herdr would run a plain command itself, without the mod knowing a key was pressed, so prefix mode would stay open. `tmux-keys.none` turns a default key off.

Ready-made key sets, such as the popular pain-control keys, are in the README for you to paste, not in the code. That keeps one source of truth for keys (`keys.json`) and keeps the mod free of options.

## Prefix mode

A global binding in `keys.json` (`"ctrl-b": "mod.open:tmux-keys"`) opens the mod when the prefix is pressed. The mod opens as a popup that is invisible and the size of the window. `mod.json` asks for a popup with `frame: "none"` and a size of 1×1; `main.js` then draws a see-through root as large as the window and moves it to -8, -8, because Herdr insets every popup by 8 pixels. While the popup is open it has the keyboard, so the next key goes to the mod and not to the program in the pane. It shows a small `[prefix]` hint above the status bar, runs the key's action and closes.

Keys reach the mod two ways, in this order:

1. Herdr checks the `mod:tmux-keys` section of `keys.json` first. When a key is there, Herdr sends its action text to the mod, which reads it with `nextCommand()`.
2. Any other key reaches the popup's `on_key_down` handler. The prefix, if it gets here, sends itself to the pane (see "Sending the prefix"); every other key is looked up in tmux's default table.

So your own keys always win over tmux's defaults. Esc needs no code: it runs Herdr's `overlay.close`, which closes any popup, and that cancels prefix mode.

## Repeat

In tmux, some keys are bound with `bind-key -r`: after the prefix, you can press them again within a short time without pressing the prefix again. tmux keys does the same for resize and for moving between panes with the arrows. After such a key, prefix mode stays open for 500 milliseconds, tmux's default `repeat-time`, and the hint shows `[repeat]`. Any other key ends it.

## Last tab

tmux's `l` goes back to the last window. Herdr doesn't tell mods which tab was focused before the current one. So the mod remembers the focused tab at each prefix press, in `localStorage` (the mod's own storage in Herdr). The last tab is the one focused at an earlier press. Storage is needed because each prefix press opens a new copy of the popup, which starts with no memory.

## Choosing a tab or a space

tmux's `w` lists windows and `s` lists sessions. Both open Herdr's own Go to… picker (`mod.open:picker`), because it lists tabs and spaces together. Building a second picker would add code and look different from the rest of Herdr.

## Tab numbers

`1` to `9` go to tabs 1 to 9, and `0` goes to tab 10. In tmux with its defaults, `0` is the first window, since tmux counts from 0. Herdr counts tabs from 1, so the mod behaves like tmux with `base-index 1`, a setting many tmux users choose. A number with no tab does nothing, as in tmux, instead of letting Herdr show an error.

## Resize

tmux resizes a pane by cells (one character wide or one line tall); Herdr resizes by pixels. The mod estimates a cell's size from Herdr's font size: 0.6 times the size wide and 1.2 times the size tall, close to what monospace fonts use. Ctrl+arrow moves the border by 1 cell, and Alt+arrow by 5, as in tmux.

## Real tmux inside Herdr

The mod takes its prefix everywhere in Herdr, so real tmux running in a pane never gets the same prefix. The answer is to use a different prefix for tmux keys and for tmux, as tmux users do when they run tmux inside tmux. Passing the prefix through to the program would mean a key does different things depending on what runs in the pane; two prefixes make each key always go to one place. Herdr 0.1.18's `terminal.send_key` does let the mod send a key to the program, so tmux's `send-prefix` sends the prefix on (see the next section). That is an extra for the odd key, not the answer for real tmux.

## Sending the prefix

In tmux, pressing the prefix twice sends the prefix to the program in the pane, so the program can still get that key. tmux keys does the same with Herdr's `terminal.send_key`.

The prefix is whatever key `keys.json` binds to `mod.open:tmux-keys` in its `global` section. The mod reads it at each prefix press from Herdr's `keys()`, which lists every binding, so changing the prefix needs no change in the mod. When no such binding is listed, it sends tmux's own Ctrl+B. With more than one prefix bound, it sends the first one.

tmux binds only its own prefix, `C-b`, to `send-prefix`; with another prefix you add the binding yourself. tmux keys works the same way: a `mod:tmux-keys` line binds the prefix to `tmux-keys.send-prefix`, as the README shows. Herdr runs that section first, while prefix mode has the keyboard, so the second press always reaches the mod. `C-b` keeps tmux's default binding, so with another prefix, `C-b` after it sends the prefix.

Without such a line, the mod also treats the prefix as `send-prefix` when the second press reaches the popup, ahead of tmux's default table (a prefix such as Ctrl+O would otherwise show tmux's "rotate panes" notice). It may not reach the popup: Herdr's `global` binding for the prefix may run first, as Herdr's own Alt+arrow keys do on Linux, and `mod.open` on an open mod closes it. That has not been checked with real key presses yet, so the README asks for the line.

The key goes to the focused terminal by its id, never to Herdr's default target: while prefix mode is open, the popup has the keyboard (the same reason closing passes an id). A pane with no terminal, such as a mod's pane, gets nothing. A prefix with Cmd can't reach a program, since terminals have no Cmd key: Herdr accepts it and sends nothing.

## Closing panes and tabs

Herdr's `pane.close` and `tab.close`, run without an id, close whatever is focused, and while prefix mode is open that is the popup itself. So closing always passes the pane's or tab's id explicitly. As in tmux, `x` (close the pane) and `&` (close the tab) ask a y/n question first. This is being added in a separate pull request; until then, both show a "not yet" notice.

## Keys it can't do

A key that isn't built yet, or that Herdr can't do, shows a short notice with the reason, such as "Herdr has no preset layouts yet". tmux users expect every default key to do something; a key that silently does nothing looks like a bug. The reasons live next to the keys in `defaults.js`, so the README, the notices and a future help screen can all show the same text.
