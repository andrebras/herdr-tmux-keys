# Security policy

## Supported versions

Only the newest version gets security fixes: the latest release, and the latest commit on `main` until a release follows it. If you use an older copy, update first and check whether the problem is still there.

## Report a vulnerability

Please report security problems privately. Do not open a public issue, pull request or discussion about them, because that shows the problem to everyone before a fix exists.

1. Go to the [Security tab](https://github.com/andrebras/herdr-tmux-keys/security) of this repository.
2. Click **Report a vulnerability**. This opens a private report that only the maintainers can see.
3. Describe the problem, the steps to reproduce it, what an attacker could do with it, and the herdr-tmux-keys and Herdr versions you used.

Please do not talk about the problem in public until a fix is released.

## What is in scope

herdr-tmux-keys is a mod for the Herdr desktop app. Reports are welcome on anything that lets it do more than it should, for example:

- running a program, or a command from `.tmux.conf`, instead of only reading the file;
- reading files other than `.tmux.conf` and its own settings file, `tmux-keys.json`;
- closing a pane, a tab or a space without the confirmation tmux would ask for;
- sending keys to a program other than the one in the focused pane;
- harm caused by a crafted `.tmux.conf`, such as one that makes the mod hang or draw outside its help screen.

What herdr-tmux-keys does, by design:

- **Reads** `~/.tmux.conf` (or `~/.config/tmux/tmux.conf`) and `tmux-keys.json` in Herdr's folder. It never runs what they say: lines that need a shell or tmux, such as `if-shell`, `run-shell` and `source-file`, are listed in its help and skipped.
- **Asks Herdr** to run the pane, tab and space commands a tmux key stands for, and to send a key to the focused pane when you press the prefix twice.
- **Runs** no programs and makes no network requests.

Problems in Herdr itself, such as what Herdr lets mods run, belong to the Herdr project, and problems in tmux to the tmux project. Please report those there.
