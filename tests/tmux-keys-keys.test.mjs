import { test } from "node:test";
import assert from "node:assert/strict";
import { canonicalKey, eventKey, herdrKeys, prefixKeys, tmuxKey } from "../mods/tmux-keys/keys.js";

const NO = { shift: false, control: false, alt: false, platform: false };
const press = (key, mods = {}, key_char) => eventKey({ key, key_char, modifiers: { ...NO, ...mods } });

test("spells tmux keys as list-keys prints them", () => {
  const cases = {
    "C-b": "C-b",
    "C-B": "C-b",
    "^a": "C-a",
    "c-space": "C-Space",
    "M-left": "M-Left",
    "S-a": "A",
    "S-Tab": "BTab",
    "C-M-Up": "C-M-Up",
    "M-C-Up": "C-M-Up",
    PageUp: "PPage",
    pgdn: "NPage",
    Delete: "DC",
    f5: "F5",
    "%": "%",
    '"': '"',
    "M-%": "M-%",
  };
  for (const [input, want] of Object.entries(cases)) assert.equal(canonicalKey(input), want, input);
  assert.equal(canonicalKey("NotAKey"), null);
  assert.equal(canonicalKey("F13"), null);
});

test("spells tmux keys in keys.json's words", () => {
  assert.equal(herdrKeys("C-Space"), "ctrl-space");
  assert.equal(herdrKeys("C-b"), "ctrl-b");
  assert.equal(herdrKeys("M-Left"), "alt-left");
  assert.equal(herdrKeys("C-M-PPage"), "ctrl-alt-pageup");
  assert.equal(herdrKeys("A"), "shift-a");
  assert.equal(herdrKeys("BTab"), "shift-tab");
  assert.equal(herdrKeys("F2"), "f2");
});

test("names a key press as tmux would", () => {
  assert.equal(press("b", { control: true }), "C-b");
  assert.equal(press("space", { control: true }), "C-Space");
  assert.equal(press("left", { alt: true }), "M-Left");
  assert.equal(press("up", { control: true }), "C-Up");
  assert.equal(press("5", { shift: true }, "%"), "%");
  assert.equal(press("'", { shift: true }, '"'), '"');
  assert.equal(press("[", { shift: true }, "{"), "{");
  assert.equal(press("j", { shift: true }, "J"), "J");
  assert.equal(press("j", { shift: true }), "J");
  assert.equal(press("space", {}, " "), "Space");
  assert.equal(press("enter"), "Enter");
  assert.equal(press("tab", { shift: true }), "BTab");
  assert.equal(press("escape"), "Escape");
  assert.equal(press("5", { alt: true, shift: true }, "%"), "M-%");
  assert.equal(press("a", { alt: true, shift: true }), "M-A");
  assert.equal(press("s", { platform: true }), null);
});

test("reads a keys.json key as tmux's name for it", () => {
  assert.equal(tmuxKey("ctrl-b"), "C-b");
  assert.equal(tmuxKey("ctrl-B"), "C-b");
  assert.equal(tmuxKey("ctrl-space"), "C-Space");
  assert.equal(tmuxKey("alt-left"), "M-Left");
  assert.equal(tmuxKey("ctrl-alt-pageup"), "C-M-PPage");
  assert.equal(tmuxKey("shift-a"), "A");
  assert.equal(tmuxKey("ctrl-shift-tab"), "C-BTab");
  assert.equal(tmuxKey("ctrl--"), "C--");
  assert.equal(tmuxKey("f2"), "F2");
  for (const key of ["C-b", "C-Space", "M-Left", "A", "F2"]) assert.equal(tmuxKey(herdrKeys(key)), key, key);
});

test("a keys.json key tmux has no name for matches no key press", () => {
  assert.equal(tmuxKey("cmd-b"), null);
  assert.equal(tmuxKey("ctrl-b c"), null);
  assert.equal(tmuxKey("ctrl-"), null);
  assert.equal(tmuxKey("ctrl-notakey"), null);
});

test("a key press and its keys.json spelling name the same tmux key", () => {
  assert.equal(press("b", { control: true }), tmuxKey("ctrl-b"));
  assert.equal(press("space", { control: true }), tmuxKey("ctrl-space"));
  assert.equal(press("a", { control: true }), tmuxKey("ctrl-a"));
  assert.equal(press("tab", { control: true, shift: true }), tmuxKey("ctrl-shift-tab"));
});

test("the prefix is what keys.json's global section binds to open tmux keys", () => {
  const bindings = [
    { section: "global", keys: "ctrl-a", action: "mod.open:tmux-keys" },
    { section: "global", keys: "ctrl-p", action: "mod.open:picker" },
    { section: "mod:tmux-keys", keys: "ctrl-a", action: "tmux-keys.last-window" },
    { section: "terminal", keys: "ctrl-b", action: "mod.open:tmux-keys" },
  ];
  assert.deepEqual(prefixKeys(bindings), ["ctrl-a"]);
  assert.deepEqual(prefixKeys([]), []);
});
