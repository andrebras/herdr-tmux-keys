// Prefix mode, as tmux runs it: after the prefix, one key. A repeatable action (the arrow
// moves and resizes) keeps the mode open for REPEAT_MS, so it can be pressed again without
// the prefix; any other key ends it. Knows nothing about Herdr, so node can test it.

import { parseAction, repeats } from "./actions.js";
import { DEFAULT_KEYS } from "./defaults.js";

/**
 * @typedef {import("./actions.js").Action} Action
 * Waiting for the key after the prefix, or for another repeatable key.
 * @typedef {"prefix" | "repeat"} Phase
 * What a press does: the action to run (null: none), whether the mode stays open for another
 * repeatable key, and `pass` when tmux would give the key to the program in the pane instead,
 * as it does for a key pressed after a repeat.
 * @typedef {{ action: Action | null, repeat: boolean, pass: boolean }} Outcome
 */

/** How long a repeatable key keeps prefix mode open, in milliseconds: tmux's repeat-time. */
export const REPEAT_MS = 500;

/**
 * The action tmux's default table gives a key press, or null for a key it doesn't bind.
 * @param {string | null} key the canonical tmux key, or null for a press tmux has no name for
 * @returns {Action | null}
 */
export function defaultAction(key) {
  const text = key !== null && Object.hasOwn(DEFAULT_KEYS, key) ? DEFAULT_KEYS[key] : null;
  const action = text === null ? null : parseAction(text);
  return action && "name" in action ? action : null;
}

/**
 * What an action does in prefix mode (null: the key isn't bound).
 * @param {Phase} phase
 * @param {Action | null} action
 * @returns {Outcome}
 */
export function press(phase, action) {
  const again = action !== null && repeats(action);
  if (phase === "repeat" && !again) return { action: null, repeat: false, pass: true };
  return { action, repeat: again, pass: false };
}
