# Changelog

All notable changes to tmux keys are listed in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- The prefix pressed twice sends the prefix to the program in the pane, as tmux's `send-prefix` does, whatever key the prefix is. The repo's new `keys.json` binds it, next to the prefix itself, and the install steps merge it into yours. As a keys.json action it is `tmux-keys.send-prefix`.

## [0.1.0] - 2026-11-30

### Added

- Prefix mode: a key bound in Herdr's `keys.json` opens it, a quiet `[prefix]` hint shows at the bottom of the window, and the next key runs its tmux action. Esc cancels.
- tmux's default prefix keys: `%` and `"` split, the arrows and `o` move between panes, Ctrl+arrow and Alt+arrow resize, `z` zooms, `c` `n` `p` and `l` make and move between tabs, `1`–`9` and `0` pick a tab, and `w` and `s` open Herdr's Go to… picker. The arrows and resizes repeat for 500 milliseconds, as in tmux.
- Any key can be changed or turned off in the `mod:tmux-keys` section of `keys.json`, with a tmux keys action such as `tmux-keys.split-window:right`.
- tmux keys Herdr can't do yet show a short notice with the reason, such as "tmux's Space key: Herdr has no preset layouts yet."
- `x` closes the pane and `&` closes the tab, after a y/n question in the hint, as in tmux: `y` closes, any other key cancels. The `tmux-keys.kill-pane` and `tmux-keys.kill-window` actions ask too.
- Prefix mode closes when something else takes the keyboard, such as another mod's popup, so the `[prefix]` hint never lingers behind it.

[Unreleased]: https://github.com/andrebras/herdr-tmux-keys/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/andrebras/herdr-tmux-keys/releases/tag/v0.1.0
