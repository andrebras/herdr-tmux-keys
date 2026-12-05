// Prefix mode, as tmux runs it: after the prefix, one key. A repeatable action (the arrow
// moves and resizes) keeps the mode open for REPEAT_MS, so it can be pressed again without
// the prefix; any other key ends it. An action that asks a y/n question first (closing a pane
// or a tab) keeps the mode open for the answer: y runs it, any other key cancels it. A tmux key
// Herdr can't do shows a notice with the reason. Knows nothing about Herdr, so node can test it.

import { parseAction, repeats } from "./actions.js";
import { DEFAULT_KEYS, UNSUPPORTED_KEYS } from "./defaults.js";
import { tmuxKey } from "./keys.js";

/**
 * @typedef {import("./actions.js").Action} Action
 * Waiting for the key after the prefix, for another repeatable key, or for the answer to a y/n
 * question.
 * @typedef {"prefix" | "repeat" | "confirm"} Phase
 * What a press does: the action to run (null: none), whether the mode stays open for another
 * repeatable key, `pass` when tmux would give the key to the program in the pane instead,
 * as it does for a key pressed after a repeat, and a notice to show, for a tmux key Herdr
 * can't do.
 * @typedef {{ action: Action | null, repeat: boolean, pass: boolean, notice?: string }} Outcome
 */

/** How long a repeatable key keeps prefix mode open, in milliseconds: tmux's repeat-time. */
export const REPEAT_MS = 500;

/**
 * The action tmux's default table gives a key press, or null for a key it doesn't bind. The
 * prefix pressed again sends the prefix to the program in the pane (send-prefix), whatever
 * key it is, ahead of tmux's table: tmux binds only its own prefix, C-b, to send-prefix.
 * @param {string | null} key the canonical tmux key, or null for a press tmux has no name for
 * @param {string[]} [prefixes] the prefix keys, in keys.json's spelling
 * @returns {Action | null}
 */
export function defaultAction(key, prefixes = []) {
  if (key !== null && prefixes.some((prefix) => tmuxKey(prefix) === key)) return { name: "send-prefix", args: [] };
  const text = key !== null && Object.hasOwn(DEFAULT_KEYS, key) ? DEFAULT_KEYS[key] : null;
  const action = text === null ? null : parseAction(text);
  return action && "name" in action ? action : null;
}

/**
 * The notice for a tmux default key Herdr can't do, with the reason, or null for any other key.
 * @param {string | null} key the canonical tmux key, or null for a press tmux has no name for
 * @returns {string | null}
 */
export function unsupportedNotice(key) {
  if (key === null || !Object.hasOwn(UNSUPPORTED_KEYS, key)) return null;
  return `tmux's ${key} key: ${UNSUPPORTED_KEYS[key]}.`;
}

/**
 * What an action does in prefix mode (null: the key isn't bound).
 * @param {Phase} phase
 * @param {Action | null} action
 * @param {string | null} [notice] what to show when there is no action: why Herdr can't do
 *   the key
 * @returns {Outcome}
 */
export function press(phase, action, notice = null) {
  // An action that comes while a y/n question waits (a key bound in keys.json) is a "no".
  if (phase === "confirm") return { action: null, repeat: false, pass: false };
  const again = action !== null && repeats(action);
  // After a repeat, tmux gives any other key to the pane rather than run its binding, so a key
  // Herdr can't do shows no notice there either.
  if (phase === "repeat" && !again) return { action: null, repeat: false, pass: true };
  if (action === null && notice) return { action, repeat: false, pass: false, notice };
  return { action, repeat: again, pass: false };
}

/**
 * Whether a key press answers yes to a y/n question: y, in either case, as tmux's
 * confirm-before takes it. Any other key is a no.
 * @param {string | null} key the canonical tmux key
 * @returns {boolean}
 */
export function confirms(key) {
  return key === "y" || key === "Y";
}
