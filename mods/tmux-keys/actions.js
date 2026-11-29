// The actions a key can run in prefix mode, named after the tmux commands they copy. The same
// names go in keys.json to change a key: `"%": "tmux-keys.split-window:right"` in the
// `mod:tmux-keys` section. Herdr hands the mod everything after `tmux-keys.`, so an action is
// a name and its arguments, joined by ":". Knows nothing about Herdr's API, so node can test it.

/**
 * @typedef {{ name: string, args: string[] }} Action
 * An action's arguments: each is one of a list of words, or a whole number from 1.
 * @typedef {{ args: (string[] | "number")[], optional?: number, about: string }} Spec
 */

const DIRECTIONS = ["left", "right", "up", "down"];

/** Every action, with its arguments and what it does. */
/** @type {Record<string, Spec>} */
export const ACTIONS = {
  "split-window": { args: [["right", "down"]], about: "split the pane" },
  "select-pane": { args: [[...DIRECTIONS, "next", "previous", "last"]], about: "go to another pane" },
  "resize-pane": { args: [DIRECTIONS, "number"], optional: 1, about: "move the pane's border" },
  "zoom-pane": { args: [], about: "zoom the pane in or out" },
  "swap-pane": { args: [["previous", "next"]], about: "swap the pane with another" },
  "kill-pane": { args: [], about: "close the pane, after a y/n question" },
  "rename-pane": { args: [], about: "name the pane" },
  "new-window": { args: [], about: "open a new tab" },
  "next-window": { args: [], about: "go to the next tab" },
  "previous-window": { args: [], about: "go to the previous tab" },
  "last-window": { args: [], about: "go back to the tab you were in at an earlier prefix press" },
  "select-window": { args: ["number"], about: "go to a tab by its number" },
  "rename-window": { args: [], about: "name the tab" },
  "kill-window": { args: [], about: "close the tab, after a y/n question" },
  "next-session": { args: [], about: "go to the next space" },
  "previous-session": { args: [], about: "go to the previous space" },
  "rename-session": { args: [], about: "name the space" },
  "choose-tree": { args: [["windows", "sessions"]], about: "open Herdr's Go to… picker of tabs and spaces" },
  detach: { args: [], about: "hide Herdr's window" },
  "copy-mode": { args: [], about: "select and copy text with the keyboard" },
  "send-prefix": { args: [], about: "send the prefix to the program in the pane" },
  "list-keys": { args: [], about: "show every key" },
  none: { args: [], about: "do nothing (turns a default key off)" },
};

/**
 * An action from its text, `name` or `name:arg:arg`, or the reason it isn't one.
 * @param {string} text
 * @returns {Action | { error: string }}
 */
export function parseAction(text) {
  const [name, ...args] = text.split(":");
  const spec = Object.hasOwn(ACTIONS, name) ? ACTIONS[name] : null;
  if (!spec) return { error: `"${name}" isn't a tmux keys action` };
  const least = spec.args.length - (spec.optional ?? 0);
  if (args.length < least || args.length > spec.args.length) {
    return {
      error: `${name} takes ${spec.args.length === least ? least : `${least} to ${spec.args.length}`} argument(s)`,
    };
  }
  for (const [i, arg] of args.entries()) {
    const allowed = spec.args[i];
    const ok = allowed === "number" ? /^[1-9]\d*$/.test(arg) : allowed.includes(arg);
    if (!ok)
      return { error: `${name}: "${arg}" must be ${allowed === "number" ? "a number from 1" : allowed.join(", ")}` };
  }
  return { name, args };
}

/**
 * Whether an action keeps prefix mode open for another press, as tmux's `bind-key -r` does
 * for its default arrow and resize keys.
 * @param {Action} action
 * @returns {boolean}
 */
export function repeats(action) {
  if (action.name === "resize-pane") return true;
  return action.name === "select-pane" && DIRECTIONS.includes(action.args[0]);
}
