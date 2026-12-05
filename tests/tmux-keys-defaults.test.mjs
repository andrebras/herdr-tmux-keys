import { test } from "node:test";
import assert from "node:assert/strict";
import { ACTIONS, parseAction, repeats } from "../mods/tmux-keys/actions.js";
import { DEFAULT_KEYS, UNSUPPORTED_KEYS } from "../mods/tmux-keys/defaults.js";
import { canonicalKey } from "../mods/tmux-keys/keys.js";

test("an action is a name and its arguments, joined by colons", () => {
  assert.deepEqual(parseAction("split-window:right"), { name: "split-window", args: ["right"] });
  assert.deepEqual(parseAction("resize-pane:up:5"), { name: "resize-pane", args: ["up", "5"] });
  assert.deepEqual(parseAction("resize-pane:up"), { name: "resize-pane", args: ["up"] });
  assert.deepEqual(parseAction("zoom-pane"), { name: "zoom-pane", args: [] });
});

test("a wrong action says what is wrong", () => {
  assert.match(parseAction("split").error, /isn't a tmux keys action/);
  assert.match(parseAction("toString").error, /isn't a tmux keys action/);
  assert.match(parseAction("split-window").error, /takes 1 argument/);
  assert.match(parseAction("split-window:left").error, /right, down/);
  assert.match(parseAction("resize-pane").error, /takes 1 to 2 argument/);
  assert.match(parseAction("resize-pane:up:0").error, /a number from 1/);
  assert.match(parseAction("zoom-pane:now").error, /takes 0 argument/);
});

test("arrows and resize repeat, as tmux's bind-key -r does; other keys don't", () => {
  assert.equal(repeats({ name: "select-pane", args: ["left"] }), true);
  assert.equal(repeats({ name: "resize-pane", args: ["up", "5"] }), true);
  assert.equal(repeats({ name: "select-pane", args: ["next"] }), false);
  assert.equal(repeats({ name: "split-window", args: ["down"] }), false);
});

test("every default key is a canonical tmux key with a valid action", () => {
  for (const [key, text] of Object.entries(DEFAULT_KEYS)) {
    assert.equal(canonicalKey(key), key, key);
    assert.ok(!("error" in parseAction(text)), `${key}: ${text}`);
  }
  for (const key of Object.keys(UNSUPPORTED_KEYS)) assert.equal(canonicalKey(key), key, key);
});

test("no key is both done and unsupported, and every action has a key, is none or is bound in keys.json", () => {
  for (const key of Object.keys(UNSUPPORTED_KEYS)) assert.ok(!(key in DEFAULT_KEYS), key);
  const used = new Set(Object.values(DEFAULT_KEYS).map((t) => t.split(":")[0]));
  for (const name of Object.keys(ACTIONS)) assert.ok(used.has(name) || name === "none" || name === "send-prefix", name);
});

test("numbers go to Herdr's tabs: 1 is the first, 0 the tenth", () => {
  assert.equal(DEFAULT_KEYS["1"], "select-window:1");
  assert.equal(DEFAULT_KEYS["9"], "select-window:9");
  assert.equal(DEFAULT_KEYS["0"], "select-window:10");
});

test("tmux's default keys that matter most do what tmux does", () => {
  assert.equal(DEFAULT_KEYS["%"], "split-window:right");
  assert.equal(DEFAULT_KEYS['"'], "split-window:down");
  // The prefix can be any key, so keys.json binds sending it, not this table.
  assert.equal(DEFAULT_KEYS["C-b"], undefined);
  assert.equal(DEFAULT_KEYS.x, "kill-pane");
  assert.equal(DEFAULT_KEYS["M-Left"], "resize-pane:left:5");
});
